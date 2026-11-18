const express = require('express');
const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');
const { authenticate, JWT_SECRET } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// POST /api/auth/send-otp
router.post('/send-otp', async (req, res) => {
  try {
    const { phone } = req.body;
    if (!phone || phone.replace(/[\s\-\+]/g, '').length < 10) {
      return res.status(400).json({ message: 'Valid phone number required (at least 10 digits)' });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Invalidate old OTPs for this phone
    await prisma.oTPSession.updateMany({
      where: { phone, used: false },
      data: { used: true }
    });

    await prisma.oTPSession.create({
      data: { phone, otp, expiresAt }
    });

    // TODO: Send real SMS via Twilio/MSG91
    // await sendSMS(phone, `Your SmartFarmer OTP is: ${otp}`)

    console.log(`[DEV] OTP for ${phone}: ${otp}`);

    res.json({
      message: 'OTP sent successfully',
      // Returned in dev mode so you can test without real SMS
      ...(process.env.NODE_ENV !== 'production' && { otp })
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Failed to send OTP' });
  }
});

// POST /api/auth/verify-otp
// This endpoint handles BOTH login (existing user) and registration (new user).
// Flow:
//   1. Frontend sends { phone, otp }            → if new user: 400 "Name required"
//   2. Frontend shows name form
//   3. Frontend sends { phone, otp, name, role } → creates account & logs in
router.post('/verify-otp', async (req, res) => {
  try {
    const { phone, otp, name, role, language } = req.body;
    if (!phone || !otp) {
      return res.status(400).json({ message: 'Phone and OTP required' });
    }

    // Find valid OTP session — do NOT mark as used yet
    const session = await prisma.oTPSession.findFirst({
      where: {
        phone,
        otp,
        used: false,
        expiresAt: { gt: new Date() }
      },
      orderBy: { createdAt: 'desc' }
    });

    if (!session) {
      return res.status(401).json({ message: 'Invalid or expired OTP. Please request a new one.' });
    }

    // Check if user already exists
    let user = await prisma.user.findUnique({ where: { phone } });
    const isNewUser = !user;

    if (!user) {
      // NEW USER: need a name before we can create the account
      if (!name || !name.trim()) {
        // Don't consume the OTP yet — user still needs to provide name
        return res.status(400).json({ message: 'Name required for new registration' });
      }

      // Now consume the OTP and create the account
      await prisma.oTPSession.update({
        where: { id: session.id },
        data: { used: true }
      });

      user = await prisma.user.create({
        data: {
          phone,
          name: name.trim(),
          role: role || 'BUYER',
          language: language || 'en'
        }
      });
    } else {
      // EXISTING USER: consume OTP now and log in
      await prisma.oTPSession.update({
        where: { id: session.id },
        data: { used: true }
      });
    }

    const token = jwt.sign(
      { id: user.id, phone: user.phone, role: user.role, name: user.name },
      JWT_SECRET,
      { expiresIn: '30d' }
    );

    res.json({ token, user, isNewUser });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Authentication failed: ' + error.message });
  }
});

// GET /api/auth/me
router.get('/me', authenticate, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true, phone: true, name: true, role: true,
        language: true, latitude: true, longitude: true,
        district: true, state: true, isVerified: true,
        profilePhoto: true, createdAt: true
      }
    });
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch user' });
  }
});

// PATCH /api/auth/me — update profile
router.patch('/me', authenticate, async (req, res) => {
  try {
    const { name, language, latitude, longitude, district, state } = req.body;
    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        ...(name && { name }),
        ...(language && { language }),
        ...(latitude != null && { latitude }),
        ...(longitude != null && { longitude }),
        ...(district && { district }),
        ...(state && { state }),
      }
    });
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: 'Failed to update profile' });
  }
});

module.exports = router;
