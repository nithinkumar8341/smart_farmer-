const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// GET /api/market-prices?crop=Tomato&district=Chennai
router.get('/', async (req, res) => {
  try {
    const { crop, district, state } = req.query;
    const prices = await prisma.marketPrice.findMany({
      where: {
        ...(crop && { crop: { contains: crop } }),
        ...(district && { district: { contains: district } }),
        ...(state && { state })
      },
      orderBy: { date: 'desc' },
      take: 50
    });
    res.json(prices);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch market prices' });
  }
});

// GET /api/market-prices/suggest?crop=Tomato&district=Chennai
router.get('/suggest', async (req, res) => {
  try {
    const { crop, district } = req.query;
    const price = await prisma.marketPrice.findFirst({
      where: { crop: { contains: crop }, district: { contains: district } },
      orderBy: { date: 'desc' }
    });
    if (!price) return res.json({ message: 'No market data available for this crop/district', data: null });
    // Convert from per-quintal to per-kg
    res.json({
      crop: price.crop,
      district: price.district,
      date: price.date,
      perKg: {
        min: +(price.minPrice / 100).toFixed(2),
        max: +(price.maxPrice / 100).toFixed(2),
        modal: +(price.modalPrice / 100).toFixed(2)
      },
      perQuintal: { min: price.minPrice, max: price.maxPrice, modal: price.modalPrice },
      source: price.source
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to get price suggestion' });
  }
});

module.exports = router;
