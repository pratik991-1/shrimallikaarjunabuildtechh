import { Router } from 'express';
import crypto from 'crypto';
import prisma from '../../lib/prisma.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { verifyFirebaseIdToken } from '../services/firebaseAdmin.js';
import {
  signAccessToken,
  createRefreshTokenValue,
  getRefreshTokenExpiry,
} from '../utils/jwt.js';
import { formatAuthUser } from '../utils/formatters.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticate } from '../middleware/auth.js';
import { APP_DOMAIN, APP_NAME } from '../constants/brand.js';

const router = Router();

function resolveLoginEmail({ email, username }) {
  if (email) return email.trim().toLowerCase();
  if (username) return username.includes('@') ? username.trim().toLowerCase() : `${username.trim()}@${APP_DOMAIN}`;
  return null;
}

function extractPhoneFromEmail(email) {
  const match = email?.match(/^(\d{10})@(?:karam\.in|mallikaarjunabuildtech\.com)$/);
  return match ? match[1] : null;
}

async function findUserForLogin({ email, username }) {
  if (email) {
    return prisma.user.findUnique({ where: { email: email.trim().toLowerCase() } });
  }

  if (username === 'admin') {
    return prisma.user.findFirst({
      where: {
        OR: [
          { email: `admin@${APP_DOMAIN}` },
          { email: 'admin@karam.in' },
        ],
      },
    });
  }

  const loginEmail = resolveLoginEmail({ username });
  if (!loginEmail) return null;

  let user = await prisma.user.findUnique({ where: { email: loginEmail } });
  if (!user) {
    const phone = extractPhoneFromEmail(loginEmail);
    if (phone) {
      user = await prisma.user.findUnique({ where: { phone } });
    }
  }

  return user;
}

async function issueTokens(user) {
  const token = signAccessToken(user);
  const refreshToken = createRefreshTokenValue();

  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      token: refreshToken,
      expiresAt: getRefreshTokenExpiry(),
    },
  });

  return { token, refreshToken, user: formatAuthUser(user) };
}

function normalizeIndianPhone(phone) {
  if (!phone) return null;
  const digits = String(phone).replace(/\D/g, '');
  if (digits.length === 10) return digits;
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  return null;
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const { name, email, password, phone } = req.body;

    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (!isValidEmail(normalizedEmail)) {
      return res.status(400).json({ message: 'Please enter a valid email address' });
    }

    const reservedAdminEmails = new Set([
      `admin@${APP_DOMAIN}`,
      'admin@karam.in',
      'admin@mallikaarjunabuildtech.com',
    ]);
    if (reservedAdminEmails.has(normalizedEmail) || normalizedEmail.startsWith('admin@')) {
      return res.status(403).json({ message: 'Admin accounts cannot be created through registration' });
    }

    if (req.body.role && req.body.role !== 'CUSTOMER') {
      return res.status(403).json({ message: 'Only customer accounts can be registered' });
    }

    if (String(password).length < 4) {
      return res.status(400).json({ message: 'Password must be at least 4 characters' });
    }

    const normalizedPhone = normalizeIndianPhone(phone);
    if (phone && !normalizedPhone) {
      return res.status(400).json({ message: 'Please enter a valid 10-digit phone number' });
    }

    const existing = await prisma.user.findFirst({
      where: {
        OR: [
          { email: normalizedEmail },
          ...(normalizedPhone ? [{ phone: normalizedPhone }] : []),
        ],
      },
    });

    if (existing) {
      const message = existing.email === normalizedEmail
        ? 'An account with this email already exists. Please log in.'
        : 'An account with this phone number already exists.';
      return res.status(409).json({ message });
    }

    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        phone: normalizedPhone,
        passwordHash: hashPassword(password),
        role: 'CUSTOMER',
      },
    });

    res.status(201).json(await issueTokens(user));
  })
);

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { email, username, password } = req.body;

    const loginEmail = email?.trim().toLowerCase();
    const loginUsername = username?.trim();

    if (!loginEmail && !loginUsername) {
      return res.status(400).json({ message: 'Email or username is required' });
    }

    if (!password) {
      return res.status(400).json({ message: 'Password is required' });
    }

    const user = await findUserForLogin({
      email: loginEmail || undefined,
      username: loginUsername || undefined,
    });

    if (!user || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (user.status === 'BANNED') {
      return res.status(403).json({ message: 'Account is suspended' });
    }

    res.json(await issueTokens(user));
  })
);

router.post(
  '/firebase',
  asyncHandler(async (req, res) => {
    const { idToken } = req.body;

    if (!idToken) {
      return res.status(400).json({ message: 'Firebase ID token is required' });
    }

    const decoded = await verifyFirebaseIdToken(idToken);
    const phone = normalizeIndianPhone(decoded.phone_number);

    if (!phone) {
      return res.status(400).json({ message: 'Verified phone number is missing or invalid' });
    }

    const email = `${phone}@${APP_DOMAIN}`;
    let user = await prisma.user.findFirst({
      where: {
        OR: [{ phone }, { email }],
      },
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          name: `${APP_NAME} Member ${phone.slice(-4)}`,
          email,
          phone,
          passwordHash: hashPassword(crypto.randomBytes(24).toString('hex')),
          role: 'CUSTOMER',
        },
      });
    } else if (!user.phone) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: { phone },
      });
    }

    if (user.status === 'BANNED') {
      return res.status(403).json({ message: 'Account is suspended' });
    }

    res.json(await issueTokens(user));
  })
);

router.post(
  '/refresh',
  asyncHandler(async (req, res) => {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({ message: 'Refresh token is required' });
    }

    const stored = await prisma.refreshToken.findUnique({
      where: { token: refreshToken },
      include: { user: true },
    });

    if (!stored || stored.expiresAt < new Date()) {
      return res.status(401).json({ message: 'Invalid or expired refresh token' });
    }

    await prisma.refreshToken.delete({ where: { id: stored.id } });
    res.json(await issueTokens(stored.user));
  })
);

router.put(
  '/password',
  authenticate,
  asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current password and new password are required' });
    }

    if (String(newPassword).length < 4) {
      return res.status(400).json({ message: 'New password must be at least 4 characters' });
    }

    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (!verifyPassword(currentPassword, user.passwordHash)) {
      return res.status(401).json({ message: 'Current password is incorrect' });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: hashPassword(newPassword) },
    });

    res.json({ success: true, message: 'Password updated successfully' });
  })
);

router.post(
  '/logout',
  asyncHandler(async (req, res) => {
    const refreshToken = req.body?.refreshToken;

    if (refreshToken) {
      await prisma.refreshToken.deleteMany({ where: { token: refreshToken } });
    }

    res.json({ success: true });
  })
);

export default router;
