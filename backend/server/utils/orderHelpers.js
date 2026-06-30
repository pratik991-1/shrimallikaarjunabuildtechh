import prisma from '../../lib/prisma.js';

export function generateOrderNumber() {
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `KRM-${Date.now().toString(36).toUpperCase()}-${suffix}`;
}

export function rupeesToPaise(amount) {
  return Math.round(Number(amount) * 100);
}

export async function buildOrderItemsFromRequest(items) {
  if (!Array.isArray(items) || items.length === 0) {
    const error = new Error('Order items are required');
    error.status = 400;
    throw error;
  }

  const productIds = items.map((item) => item.id || item.productId);
  const products = await prisma.product.findMany({
    where: { id: { in: productIds } },
    select: { id: true, title: true, price: true, stock: true },
  });

  const productMap = Object.fromEntries(products.map((product) => [product.id, product]));

  const orderItems = items.map((item) => {
    const productId = item.id || item.productId;
    const product = productMap[productId];

    if (!product) {
      const error = new Error(`Product "${productId}" not found`);
      error.status = 400;
      throw error;
    }

    const quantity = Number(item.quantity);
    if (!Number.isFinite(quantity) || quantity < 1) {
      const error = new Error(`Invalid quantity for "${product.title}"`);
      error.status = 400;
      throw error;
    }

    if (product.stock < quantity) {
      const error = new Error(`Insufficient stock for "${product.title}"`);
      error.status = 400;
      throw error;
    }

    return {
      productId: product.id,
      title: product.title,
      quantity,
      price: product.price,
    };
  });

  const total = orderItems.reduce(
    (sum, item) => sum + Number(item.price) * item.quantity,
    0
  );

  return { orderItems, total };
}

export async function fulfillOrderPayment(tx, order, orderItems, razorpayPaymentId = null) {
  await Promise.all(
    orderItems.map((item) =>
      tx.product.update({
        where: { id: item.productId },
        data: { stock: { decrement: item.quantity } },
      })
    )
  );

  return tx.order.update({
    where: { id: order.id },
    data: {
      status: 'PROCESSING',
      paymentStatus: 'PAID',
      paidAt: new Date(),
      ...(razorpayPaymentId ? { razorpayPaymentId } : {}),
    },
    select: {
      id: true,
      orderNumber: true,
      total: true,
      status: true,
      paymentStatus: true,
      paidAt: true,
    },
  });
}

export async function restoreOrderStock(tx, orderId) {
  const order = await tx.order.findUnique({
    where: { id: orderId },
    include: { items: true },
  });

  if (!order) return;

  const shouldRestore = order.paymentStatus === 'PAID'
    || ['PROCESSING', 'DISPATCHED', 'SHIPPED'].includes(order.status);

  if (!shouldRestore) return;

  for (const item of order.items) {
    if (!item.productId) continue;
    await tx.product.update({
      where: { id: item.productId },
      data: { stock: { increment: item.quantity } },
    });
  }
}
