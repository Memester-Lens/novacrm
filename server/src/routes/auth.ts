import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { loginSchema, registerSchema } from '@novacrm/shared';
import { db } from '../db/connection.js';
import { users } from '../db/schema.js';
import { authMiddleware, generateToken } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { successResponse, errorResponse } from '../utils/response.js';

const router = Router();

// POST /api/auth/login
router.post('/login', validate(loginSchema), async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = db.select().from(users).where(eq(users.email, email)).get();

    if (!user) {
      res.status(401).json(errorResponse('Invalid email or password', 'INVALID_CREDENTIALS'));
      return;
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      res.status(401).json(errorResponse('Invalid email or password', 'INVALID_CREDENTIALS'));
      return;
    }

    const token = generateToken({ id: user.id, email: user.email });

    res.json(successResponse({
      token,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        avatarUrl: user.avatarUrl,
      },
    }));
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json(errorResponse('Login failed', 'SERVER_ERROR'));
  }
});

// POST /api/auth/register
router.post('/register', validate(registerSchema), async (req, res) => {
  try {
    const { email, password, firstName, lastName } = req.body;

    const existing = db.select().from(users).where(eq(users.email, email)).get();
    if (existing) {
      res.status(400).json(errorResponse('Email already registered', 'EMAIL_EXISTS'));
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = db.insert(users).values({
      email,
      passwordHash,
      firstName,
      lastName,
    }).returning().get();

    const token = generateToken({ id: user.id, email: user.email });

    res.status(201).json(successResponse({
      token,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        avatarUrl: user.avatarUrl,
      },
    }));
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json(errorResponse('Registration failed', 'SERVER_ERROR'));
  }
});

// GET /api/auth/me
router.get('/me', authMiddleware, (req, res) => {
  try {
    const user = db.select().from(users).where(eq(users.id, req.user!.id)).get();

    if (!user) {
      res.status(404).json(errorResponse('User not found', 'NOT_FOUND'));
      return;
    }

    res.json(successResponse({
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      avatarUrl: user.avatarUrl,
    }));
  } catch (err) {
    console.error('Me error:', err);
    res.status(500).json(errorResponse('Failed to get user', 'SERVER_ERROR'));
  }
});

export { router as authRouter };
