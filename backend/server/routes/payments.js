import { Router } from 'express';
import prisma from '../../lib/prisma.js';
import { authenticate } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import {
  createRazorpayOrder,
  getRazorpayKeyId,
  isRazorpayConfigured,
  verifyPaymentSignature,
  verifyWebhookSignature,
} from '../services/razorpay.js';
import {
  buildOrderItemsFromRequest,
  fulfillOrderPayment,
  generateOrderNumber,
  rupeesToPaise,
} from '../utils/orderHelpers.js';
import { formatCustomerOrder } from '../utils/formatters.js';

const router = Router();

const orderInclude = {
  items: true,
  user: { select: { id: true, name: true, email: true } },
};

const TX_OPTIONS = { timeout: 15000 };

async function clearUserCart(userId, tx = prisma) {
  const cart = await tx.cart.findUnique({ where: { userId } });
  if (!cart) return;
  await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
}

export const createRazorpayOrderHandler = asyncHandler(async (req, res) => {
  if (!isRazorpayConfigured()) {
    return res.status(503).json({
      message: 'Payment gateway is not configured yet. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to backend .env',
      configured: false,
    });
  }

  const { items } = req.body;
  const { orderItems, total } = await buildOrderItemsFromRequest(items);
  const amountPaise = rupeesToPaise(total);

  if (amountPaise < 100) {
    return res.status(400).json({ message: 'Order total must be at least ₹1 (100 paise)' });
  }

  const orderNumber = generateOrderNumber();

  const pendingOrder = await prisma.order.create({
    data: {
      orderNumber,
      userId: req.user.id,
      total,
      status: 'PENDING',
      paymentStatus: 'PENDING',
      items: { create: orderItems },
    },
    select: { id: true, orderNumber: true, total: true },
  });

  let razorpayOrder;
  try {
    razorpayOrder = await createRazorpayOrder({
      amountPaise,
      receipt: pendingOrder.orderNumber,
      notes: {
        orderId: pendingOrder.id,
        orderNumber: pendingOrder.orderNumber,
      },
    });
  } catch (err) {
    await prisma.order.update({
      where: { id: pendingOrder.id },
      data: { paymentStatus: 'FAILED', status: 'CANCELLED' },
    }).catch(() => {});

    const message = err?.message || 'Failed to create Razorpay order';
    const isAuthFailure = /authentication failed/i.test(message);
    const status = isAuthFailure ? 502 : (err?.status || 500);
    const clientMessage = isAuthFailure
      ? 'Payment gateway authentication failed. Razorpay KEY_ID and KEY_SECRET do not match — update them in the server environment.'
      : message;
    return res.status(status).json({ message: clientMessage, configured: true, razorpayError: isAuthFailure });
  }

  await prisma.order.update({
    where: { id: pendingOrder.id },
    data: { razorpayOrderId: razorpayOrder.id },
  });

  res.status(201).json({
    success: true,
    configured: true,
    orderId: pendingOrder.id,
    orderNumber: pendingOrder.orderNumber,
    order_id: razorpayOrder.id,
    razorpayOrderId: razorpayOrder.id,
    amount: amountPaise,
    currency: 'INR',
    keyId: getRazorpayKeyId(),
    total: Number(pendingOrder.total),
  });
});

export const verifyRazorpayPaymentHandler = asyncHandler(async (req, res) => {
  const {
    orderId,
    razorpay_order_id: razorpayOrderId,
    razorpay_payment_id: razorpayPaymentId,
    razorpay_signature: razorpaySignature,
  } = req.body;

  if (!orderId || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    return res.status(400).json({ message: 'Missing payment verification fields' });
  }

  if (!verifyPaymentSignature({ razorpayOrderId, razorpayPaymentId, razorpaySignature })) {
    return res.status(400).json({ success: false, message: 'Invalid payment signature' });
  }

  const existing = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true },
  });

  if (!existing) {
    return res.status(404).json({ message: 'Order not found' });
  }

  if (existing.userId !== req.user.id) {
    return res.status(403).json({ message: 'Insufficient permissions' });
  }

  if (existing.paymentStatus === 'PAID') {
    const paidOrder = await prisma.order.findUnique({
      where: { id: orderId },
      include: orderInclude,
    });
    return res.json({ success: true, order: formatCustomerOrder(paidOrder) });
  }

  if (existing.razorpayOrderId !== razorpayOrderId) {
    return res.status(400).json({ success: false, message: 'Razorpay order mismatch' });
  }

  const orderItems = existing.items.map((item) => ({
    productId: item.productId,
    title: item.title,
    quantity: item.quantity,
    price: item.price,
  }));

  await prisma.$transaction(async (tx) => {
    await fulfillOrderPayment(tx, existing, orderItems, razorpayPaymentId);
    await clearUserCart(req.user.id, tx);
  }, TX_OPTIONS);

  const order = await prisma.order.findUnique({
    where: { id: existing.id },
    include: orderInclude,
  });

  res.json({ success: true, order: formatCustomerOrder(order) });
});

router.post('/razorpay/create-order', authenticate, createRazorpayOrderHandler);
router.post('/razorpay/verify', authenticate, verifyRazorpayPaymentHandler);

router.post(
  '/razorpay/webhook',
  asyncHandler(async (req, res) => {
    const signature = req.headers['x-razorpay-signature'];
    const rawBody = req.rawBody || Buffer.from(JSON.stringify(req.body));

    if (!verifyWebhookSignature(rawBody, signature)) {
      return res.status(400).json({ message: 'Invalid webhook signature' });
    }

    const event = JSON.parse(rawBody.toString());
    const eventType = event.event;

    if (eventType === 'payment.captured') {
      const payment = event.payload?.payment?.entity;
      const razorpayOrderId = payment?.order_id;
      const razorpayPaymentId = payment?.id;

      if (razorpayOrderId && razorpayPaymentId) {
        const order = await prisma.order.findUnique({
          where: { razorpayOrderId },
          include: { items: true },
        });

        if (order && order.paymentStatus !== 'PAID') {
          const orderItems = order.items.map((item) => ({
            productId: item.productId,
            title: item.title,
            quantity: item.quantity,
            price: item.price,
          }));

          await prisma.$transaction(async (tx) => {
            await fulfillOrderPayment(tx, order, orderItems);
            await tx.order.update({
              where: { id: order.id },
              data: { razorpayPaymentId },
            });
            await clearUserCart(order.userId, tx);
          }, TX_OPTIONS);
        }
      }
    }

    if (eventType === 'payment.failed') {
      const payment = event.payload?.payment?.entity;
      const razorpayOrderId = payment?.order_id;

      if (razorpayOrderId) {
        await prisma.order.updateMany({
          where: {
            razorpayOrderId,
            paymentStatus: 'PENDING',
          },
          data: { paymentStatus: 'FAILED' },
        });
      }
    }

    res.json({ received: true });
  })
);

router.get(
  '/status',
  (_req, res) => {
    res.json({
      razorpayConfigured: isRazorpayConfigured(),
      keyId: isRazorpayConfigured() ? getRazorpayKeyId() : null,
    });
  }
);

export default router;
