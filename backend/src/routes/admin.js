const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// GET /api/admin/stats
router.get('/stats', authenticate, requireRole('ADMIN'), async (req, res) => {
  try {
    const [farmers, buyers, products, orders, disputes, pendingVerifications] = await Promise.all([
      prisma.user.count({ where: { role: 'FARMER' } }),
      prisma.user.count({ where: { role: 'BUYER' } }),
      prisma.product.count({ where: { status: 'ACTIVE' } }),
      prisma.order.count(),
      prisma.dispute.count({ where: { status: 'OPEN' } }),
      prisma.user.count({ where: { role: 'FARMER', isVerified: false } })
    ]);
    res.json({ farmers, buyers, products, orders, openDisputes: disputes, pendingVerifications });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch stats' });
  }
});

// GET /api/admin/farmers — list all farmers with verification status
router.get('/farmers', authenticate, requireRole('ADMIN'), async (req, res) => {
  try {
    const farmers = await prisma.user.findMany({
      where: { role: 'FARMER' },
      select: {
        id: true, name: true, phone: true, district: true, state: true,
        isVerified: true, createdAt: true,
        _count: { select: { products: true } }
      },
      orderBy: { createdAt: 'desc' }
    });
    res.json(farmers);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch farmers' });
  }
});

// PATCH /api/admin/farmers/:id/verify
router.patch('/farmers/:id/verify', authenticate, requireRole('ADMIN'), async (req, res) => {
  try {
    const farmer = await prisma.user.update({
      where: { id: Number(req.params.id) },
      data: { isVerified: true, verifiedById: req.user.id }
    });
    // Activate their pending products
    await prisma.product.updateMany({
      where: { farmerId: farmer.id, status: 'PENDING_REVIEW' },
      data: { status: 'ACTIVE' }
    });
    res.json({ message: 'Farmer verified', farmer });
  } catch (error) {
    res.status(500).json({ message: 'Failed to verify farmer' });
  }
});

// GET /api/admin/products/flagged
router.get('/products/flagged', authenticate, requireRole('ADMIN'), async (req, res) => {
  try {
    const products = await prisma.product.findMany({
      where: { status: { in: ['FLAGGED', 'PENDING_REVIEW'] } },
      include: { farmer: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'asc' }
    });
    res.json(products);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch flagged products' });
  }
});

// PATCH /api/admin/products/:id/approve
router.patch('/products/:id/approve', authenticate, requireRole('ADMIN'), async (req, res) => {
  try {
    const product = await prisma.product.update({
      where: { id: Number(req.params.id) },
      data: { status: 'ACTIVE' }
    });
    res.json(product);
  } catch (error) {
    res.status(500).json({ message: 'Failed to approve product' });
  }
});

module.exports = router;
