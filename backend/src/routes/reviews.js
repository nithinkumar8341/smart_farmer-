const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// POST /api/reviews — buyer submits review after delivery
router.post('/', authenticate, requireRole('BUYER'), async (req, res) => {
  try {
    const { farmerId, orderId, freshness, quality, packaging, timeliness, comment } = req.body;

    // Validate order belongs to buyer and is delivered
    const order = await prisma.order.findUnique({ where: { id: Number(orderId) } });
    if (!order || order.buyerId !== req.user.id) {
      return res.status(403).json({ message: 'Invalid order' });
    }
    if (order.status !== 'DELIVERED') {
      return res.status(400).json({ message: 'Can only review delivered orders' });
    }

    // Prevent duplicate reviews
    const existing = await prisma.review.findFirst({
      where: { reviewerId: req.user.id, farmerId: Number(farmerId), orderId: Number(orderId) }
    });
    if (existing) return res.status(400).json({ message: 'Already reviewed this farmer for this order' });

    const review = await prisma.review.create({
      data: {
        reviewerId: req.user.id,
        farmerId: Number(farmerId),
        orderId: Number(orderId),
        freshness: Number(freshness),
        quality: Number(quality),
        packaging: Number(packaging),
        timeliness: Number(timeliness),
        comment
      }
    });

    res.status(201).json(review);
  } catch (error) {
    res.status(500).json({ message: 'Failed to submit review' });
  }
});

// GET /api/reviews/farmer/:farmerId
router.get('/farmer/:farmerId', async (req, res) => {
  try {
    const reviews = await prisma.review.findMany({
      where: { farmerId: Number(req.params.farmerId) },
      include: { reviewer: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'desc' }
    });

    const avg = reviews.length ? {
      freshness: reviews.reduce((s, r) => s + r.freshness, 0) / reviews.length,
      quality: reviews.reduce((s, r) => s + r.quality, 0) / reviews.length,
      packaging: reviews.reduce((s, r) => s + r.packaging, 0) / reviews.length,
      timeliness: reviews.reduce((s, r) => s + r.timeliness, 0) / reviews.length,
      overall: reviews.reduce((s, r) => s + (r.freshness + r.quality + r.packaging + r.timeliness) / 4, 0) / reviews.length
    } : null;

    res.json({ reviews, averages: avg, count: reviews.length });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch reviews' });
  }
});

module.exports = router;
