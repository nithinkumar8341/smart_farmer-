const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticate, requireRole, optionalAuth } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// GET /api/products — public, with filters
router.get('/', optionalAuth, async (req, res) => {
  try {
    const { category, district, minPrice, maxPrice, verified, search, page = 1, limit = 20 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const where = {
      status: 'ACTIVE',
      ...(category && { category }),
      ...(district && { district }),
      ...(minPrice && { price: { gte: Number(minPrice) } }),
      ...(maxPrice && { price: { ...((minPrice && { gte: Number(minPrice) }) || {}), lte: Number(maxPrice) } }),
      ...(search && { name: { contains: search } }),
      ...(verified === 'true' && { farmer: { isVerified: true } })
    };

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: {
          farmer: { select: { id: true, name: true, isVerified: true, district: true, profilePhoto: true } }
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: Number(limit)
      }),
      prisma.product.count({ where })
    ]);

    res.json({ products, total, page: Number(page), pages: Math.ceil(total / Number(limit)) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Failed to fetch products' });
  }
});

// GET /api/products/my — farmer's own listings
router.get('/my', authenticate, requireRole('FARMER'), async (req, res) => {
  try {
    const products = await prisma.product.findMany({
      where: { farmerId: req.user.id },
      orderBy: { createdAt: 'desc' }
    });
    res.json(products);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch your listings' });
  }
});

// GET /api/products/:id
router.get('/:id', async (req, res) => {
  try {
    const product = await prisma.product.findUnique({
      where: { id: Number(req.params.id) },
      include: {
        farmer: {
          select: { id: true, name: true, isVerified: true, district: true, state: true, profilePhoto: true }
        }
      }
    });
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json(product);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch product' });
  }
});

// POST /api/products — farmer only
router.post('/', authenticate, requireRole('FARMER'), async (req, res) => {
  try {
    const { name, category, description, price, unit, quantityAvailable, imageUrls, voiceNoteUrl, district, state } = req.body;

    // TODO: AI photo quality check — stub
    // const aiResult = await checkPhotoQuality(imageUrls);
    // if (aiResult.flagged) { status = 'FLAGGED'; aiQualityNote = aiResult.reason; }
    const aiQualityNote = null;

    // Look up market price suggestion
    const marketPrice = district && name ? await prisma.marketPrice.findFirst({
      where: { district, crop: { contains: name } }
    }) : null;

    const product = await prisma.product.create({
      data: {
        farmerId: req.user.id,
        name,
        category,
        description,
        price: Number(price),
        unit: unit || 'kg',
        quantityAvailable: Number(quantityAvailable || 0),
        imageUrls: JSON.stringify(imageUrls || []),
        voiceNoteUrl,
        status: 'PENDING_REVIEW',
        aiQualityNote,
        suggestedPriceMin: marketPrice ? marketPrice.minPrice / 100 : null,
        suggestedPriceMax: marketPrice ? marketPrice.maxPrice / 100 : null,
        district: district || req.user.district,
        state: state || req.user.state
      }
    });

    res.status(201).json(product);
  } catch (error) {
    console.error(error);
    res.status(400).json({ message: 'Failed to create listing', error: error.message });
  }
});

// PATCH /api/products/:id
router.patch('/:id', authenticate, requireRole('FARMER', 'ADMIN'), async (req, res) => {
  try {
    const product = await prisma.product.findUnique({ where: { id: Number(req.params.id) } });
    if (!product) return res.status(404).json({ message: 'Product not found' });
    if (req.user.role === 'FARMER' && product.farmerId !== req.user.id) {
      return res.status(403).json({ message: 'Not your listing' });
    }
    const updated = await prisma.product.update({
      where: { id: Number(req.params.id) },
      data: req.body
    });
    res.json(updated);
  } catch (error) {
    res.status(400).json({ message: 'Failed to update product' });
  }
});

// DELETE /api/products/:id
router.delete('/:id', authenticate, requireRole('FARMER', 'ADMIN'), async (req, res) => {
  try {
    const product = await prisma.product.findUnique({ where: { id: Number(req.params.id) } });
    if (!product) return res.status(404).json({ message: 'Product not found' });
    if (req.user.role === 'FARMER' && product.farmerId !== req.user.id) {
      return res.status(403).json({ message: 'Not your listing' });
    }
    await prisma.product.update({
      where: { id: Number(req.params.id) },
      data: { status: 'ARCHIVED' }
    });
    res.json({ message: 'Listing archived' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete listing' });
  }
});

module.exports = router;
