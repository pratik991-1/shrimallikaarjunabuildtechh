import { Router } from 'express';
import prisma from '../../lib/prisma.js';
import { authenticate, isStaff } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import {
  formatAdminOrder,
  formatCustomerOrder,
  parseOrderStatus,
} from '../utils/formatters.js';
import {
  buildOrderItemsFromRequest,
  fulfillOrderPayment,
  generateOrderNumber,
  restoreOrderStock,
} from '../utils/orderHelpers.js';

const router = Router();

const orderInclude = {
  items: true,
  user: { select: { id: true, name: true, email: true } },
};

router.get(
  '/',
  authenticate,
  asyncHandler(async (req, res) => {
    const isStaff = ['SUPER_ADMIN', 'ADMIN', 'MANAGER'].includes(req.user.role);
    const isAdminView = req.query.view === 'admin' && isStaff;

    const orders = await prisma.order.findMany({
      where: isAdminView ? {} : { userId: req.user.id },
      include: orderInclude,
      orderBy: { createdAt: 'desc' },
    });

    if (isAdminView) {
      return res.json(orders.map(formatAdminOrder));
    }

    res.json(orders.map(formatCustomerOrder));
  })
);

router.get(
  '/:id',
  authenticate,
  asyncHandler(async (req, res) => {
    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: orderInclude,
    });

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const isOwner = order.userId === req.user.id;
    const isAdmin = ['SUPER_ADMIN', 'ADMIN', 'MANAGER'].includes(req.user.role);

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: 'Insufficient permissions' });
    }

    res.json(formatCustomerOrder(order));
  })
);

router.post(
  '/',
  authenticate,
  asyncHandler(async (req, res) => {
    const { items } = req.body;
    const { orderItems, total } = await buildOrderItemsFromRequest(items);

    const order = await prisma.$transaction(async (tx) => {
      const created = await tx.order.create({
        data: {
          orderNumber: generateOrderNumber(),
          userId: req.user.id,
          total,
          status: 'PENDING',
          paymentStatus: 'PENDING',
          items: { create: orderItems },
        },
      });

      await fulfillOrderPayment(tx, created, orderItems);
      return tx.order.findUnique({
        where: { id: created.id },
        include: orderInclude,
      });
    });

    res.status(201).json(formatCustomerOrder(order));
  })
);

router.put(
  '/:id',
  authenticate,
  isStaff,
  asyncHandler(async (req, res) => {
    const status = parseOrderStatus(req.body.status);
    if (!status) {
      return res.status(400).json({ message: 'Valid status is required' });
    }

    const order = await prisma.order.update({
      where: { id: req.params.id },
      data: { status },
      include: orderInclude,
    });

    res.json(req.query.view === 'admin' ? formatAdminOrder(order) : formatCustomerOrder(order));
  })
);

router.put(
  '/:id/cancel',
  authenticate,
  asyncHandler(async (req, res) => {
    const existing = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: { items: true },
    });

    if (!existing) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const isOwner = existing.userId === req.user.id;
    const isAdmin = ['SUPER_ADMIN', 'ADMIN', 'MANAGER'].includes(req.user.role);

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: 'Insufficient permissions' });
    }

    if (['DELIVERED', 'CANCELLED'].includes(existing.status)) {
      return res.status(400).json({ message: 'Order cannot be cancelled' });
    }

    const order = await prisma.$transaction(async (tx) => {
      await restoreOrderStock(tx, existing.id);
      return tx.order.update({
        where: { id: req.params.id },
        data: { status: 'CANCELLED' },
        include: orderInclude,
      });
    });

    res.json(formatCustomerOrder(order));
  })
);

export default router;
