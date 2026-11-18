const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// POST /api/orders — buyer places order (multi-farmer cart checkout)
router.post('/', authenticate, requireRole('BUYER'), async (req, res) => {
  try {
    const { items, deliveryAddress, deliveryLat, deliveryLng, notes } = req.body;
    // items: [{ productId, quantity }]

    if (!items || !items.length) return res.status(400).json({ message: 'Cart is empty' });

    // Validate and compute totals
    let totalAmount = 0;
    const enrichedItems = [];

    for (const item of items) {
      const product = await prisma.product.findUnique({ where: { id: item.productId } });
      if (!product || product.status !== 'ACTIVE') {
        return res.status(400).json({ message: `Product ${item.productId} is not available` });
      }
      if (product.quantityAvailable < item.quantity) {
        return res.status(400).json({ message: `Insufficient stock for ${product.name}` });
      }
      const subtotal = product.price * item.quantity;
      totalAmount += subtotal;
      enrichedItems.push({ product, quantity: item.quantity, subtotal });
    }

    // Create order + items in transaction
    const order = await prisma.$transaction(async (tx) => {
      const newOrder = await tx.order.create({
        data: {
          buyerId: req.user.id,
          totalAmount,
          deliveryAddress,
          deliveryLat,
          deliveryLng,
          notes,
          status: 'PLACED'
        }
      });

      for (const { product, quantity } of enrichedItems) {
        await tx.orderItem.create({
          data: {
            orderId: newOrder.id,
            productId: product.id,
            farmerId: product.farmerId,
            quantity,
            priceAtOrder: product.price,
            status: 'PLACED'
          }
        });
        // Reduce stock
        await tx.product.update({
          where: { id: product.id },
          data: { quantityAvailable: { decrement: quantity } }
        });
      }

      return newOrder;
    });

    const fullOrder = await prisma.order.findUnique({
      where: { id: order.id },
      include: { items: { include: { product: true } } }
    });

    res.status(201).json(fullOrder);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Failed to place order', error: error.message });
  }
});

// GET /api/orders — buyer sees their orders; farmer sees orders with their items
router.get('/', authenticate, async (req, res) => {
  try {
    let orders;
    if (req.user.role === 'BUYER') {
      orders = await prisma.order.findMany({
        where: { buyerId: req.user.id },
        include: { items: { include: { product: { include: { farmer: { select: { id: true, name: true } } } } } } },
        orderBy: { createdAt: 'desc' }
      });
    } else if (req.user.role === 'FARMER') {
      const items = await prisma.orderItem.findMany({
        where: { farmerId: req.user.id },
        include: { order: { include: { buyer: { select: { id: true, name: true } } } }, product: true },
        orderBy: { createdAt: 'desc' }
      });
      return res.json(items);
    } else if (['ADMIN', 'FIELD_AGENT'].includes(req.user.role)) {
      orders = await prisma.order.findMany({
        include: { items: true, buyer: { select: { id: true, name: true, phone: true } } },
        orderBy: { createdAt: 'desc' },
        take: 100
      });
    }
    res.json(orders || []);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch orders' });
  }
});

// GET /api/orders/:id
router.get('/:id', authenticate, async (req, res) => {
  try {
    const order = await prisma.order.findUnique({
      where: { id: Number(req.params.id) },
      include: {
        items: { include: { product: { include: { farmer: { select: { id: true, name: true, isVerified: true } } } } } },
        buyer: { select: { id: true, name: true } },
        fieldAgent: { include: { user: { select: { name: true, phone: true } } } }
      }
    });
    if (!order) return res.status(404).json({ message: 'Order not found' });
    // Access control
    if (req.user.role === 'BUYER' && order.buyerId !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }
    res.json(order);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch order' });
  }
});

// PATCH /api/orders/:id/status — update order status (admin/field-agent)
router.patch('/:id/status', authenticate, requireRole('ADMIN', 'FIELD_AGENT'), async (req, res) => {
  try {
    const { status } = req.body;
    const order = await prisma.order.update({
      where: { id: Number(req.params.id) },
      data: { status }
    });
    res.json(order);
  } catch (error) {
    res.status(500).json({ message: 'Failed to update order status' });
  }
});

module.exports = router;
