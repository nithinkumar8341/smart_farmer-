const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// POST /api/disputes
router.post('/', authenticate, async (req, res) => {
  try {
    const { orderId, reason, evidence } = req.body;
    const order = await prisma.order.findUnique({ where: { id: Number(orderId) } });
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (order.buyerId !== req.user.id) return res.status(403).json({ message: 'Not your order' });

    const dispute = await prisma.dispute.create({
      data: { orderId: Number(orderId), raisedById: req.user.id, reason, evidence, status: 'OPEN' }
    });

    await prisma.order.update({ where: { id: Number(orderId) }, data: { status: 'DISPUTED' } });

    res.status(201).json(dispute);
  } catch (error) {
    res.status(500).json({ message: 'Failed to raise dispute' });
  }
});

// GET /api/disputes — admin sees all, user sees their own
router.get('/', authenticate, async (req, res) => {
  try {
    const where = req.user.role === 'ADMIN' ? {} : { raisedById: req.user.id };
    const disputes = await prisma.dispute.findMany({
      where,
      include: {
        order: true,
        raisedBy: { select: { id: true, name: true, phone: true } }
      },
      orderBy: { createdAt: 'desc' }
    });
    res.json(disputes);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch disputes' });
  }
});

// PATCH /api/disputes/:id — admin resolves
router.patch('/:id', authenticate, requireRole('ADMIN'), async (req, res) => {
  try {
    const { status, resolution, assignedAdminId } = req.body;
    const dispute = await prisma.dispute.update({
      where: { id: Number(req.params.id) },
      data: { status, resolution, assignedAdminId: assignedAdminId || req.user.id }
    });
    res.json(dispute);
  } catch (error) {
    res.status(500).json({ message: 'Failed to update dispute' });
  }
});

module.exports = router;
