import { Router } from 'express';
import prisma from '../../lib/prisma.js';
import { authenticate, isAdmin } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { formatAdminOrder } from '../utils/formatters.js';
import { isRazorpayConfigured, getRazorpayKeyId } from '../services/razorpay.js';

const router = Router();

function toAmount(value) {
  return value == null ? 0 : Number(value);
}

function startOfToday() {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date;
}

function startOfMonth() {
  const date = new Date();
  date.setDate(1);
  date.setHours(0, 0, 0, 0);
  return date;
}

async function paymentSummary(paymentStatus) {
  const result = await prisma.order.aggregate({
    where: { paymentStatus },
    _sum: { total: true },
    _count: true,
  });

  return {
    count: result._count,
    amount: toAmount(result._sum.total),
  };
}

router.get(
  '/stats',
  authenticate,
  isAdmin,
  asyncHandler(async (_req, res) => {
    const todayStart = startOfToday();
    const monthStart = startOfMonth();

    const [
      products,
      categories,
      orders,
      users,
      paidSummary,
      pendingSummary,
      failedSummary,
      refundedSummary,
      todayPaid,
      monthPaid,
      recentOrderRows,
      pendingFulfillment,
      processingOrders,
      shippedOrders,
      deliveredOrders,
      cancelledOrders,
    ] = await Promise.all([
      prisma.product.count(),
      prisma.category.count({ where: { status: 'ACTIVE' } }),
      prisma.order.count(),
      prisma.user.count({ where: { role: 'CUSTOMER' } }),
      paymentSummary('PAID'),
      paymentSummary('PENDING'),
      paymentSummary('FAILED'),
      paymentSummary('REFUNDED'),
      prisma.order.aggregate({
        where: { paymentStatus: 'PAID', paidAt: { gte: todayStart } },
        _sum: { total: true },
        _count: true,
      }),
      prisma.order.aggregate({
        where: { paymentStatus: 'PAID', paidAt: { gte: monthStart } },
        _sum: { total: true },
        _count: true,
      }),
      prisma.order.findMany({
        take: 8,
        orderBy: { createdAt: 'desc' },
        include: { user: true },
      }),
      prisma.order.count({ where: { status: 'PENDING' } }),
      prisma.order.count({ where: { status: 'PROCESSING' } }),
      prisma.order.count({ where: { status: 'SHIPPED' } }),
      prisma.order.count({ where: { status: 'DELIVERED' } }),
      prisma.order.count({ where: { status: 'CANCELLED' } }),
    ]);

    const keyId = getRazorpayKeyId();
    const razorpayMode = keyId.startsWith('rzp_live_')
      ? 'live'
      : keyId.startsWith('rzp_test_')
        ? 'test'
        : null;

    res.json({
      products,
      categories,
      orders,
      users,
      revenue: {
        total: paidSummary.amount,
        today: toAmount(todayPaid._sum.total),
        thisMonth: toAmount(monthPaid._sum.total),
      },
      payments: {
        paid: paidSummary,
        pending: pendingSummary,
        failed: failedSummary,
        refunded: refundedSummary,
      },
      ordersByStatus: {
        pending: pendingFulfillment,
        processing: processingOrders,
        shipped: shippedOrders,
        delivered: deliveredOrders,
        cancelled: cancelledOrders,
      },
      razorpay: {
        configured: isRazorpayConfigured(),
        mode: razorpayMode,
      },
      recentOrders: recentOrderRows.map(formatAdminOrder),
      lastUpdated: new Date().toISOString(),
    });
  })
);

export default router;
