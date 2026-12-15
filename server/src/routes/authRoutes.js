const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { query } = require('../config/db');
const env = require('../config/env');
const { authenticate } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');

const router = express.Router();

const SALT_ROUNDS = 10;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function signToken(user) {
  return jwt.sign(
    { userId: user.id, email: user.email, name: user.name },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

function formatUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    createdAt: row.created_at,
  };
}

/**
 * POST /api/auth/register
 * Create a new patient account with a bcrypt-hashed password.
 */
router.post('/register', async (req, res, next) => {
  try {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email =
      typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!name) {
      throw new AppError(400, 'Name is required.');
    }
    if (!email || !EMAIL_REGEX.test(email)) {
      throw new AppError(400, 'Please enter a valid email address.');
    }
    if (!password || password.length < 6) {
      throw new AppError(400, 'Password must be at least 6 characters.');
    }

    const existing = await query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rowCount > 0) {
      throw new AppError(409, 'An account with this email already exists.');
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const result = await query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, name, email, created_at`,
      [name, email, passwordHash]
    );

    const user = formatUser(result.rows[0]);
    const token = signToken(user);

    return res.status(201).json({ token, user });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/auth/login
 * Authenticate an existing user and return a JWT token.
 */
router.post('/login', async (req, res, next) => {
  try {
    const email =
      typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || !password) {
      throw new AppError(400, 'Email and password are required.');
    }

    const result = await query(
      'SELECT id, name, email, password_hash, created_at FROM users WHERE email = $1',
      [email]
    );
    if (result.rowCount === 0) {
      throw new AppError(401, 'Invalid email or password.');
    }

    const row = result.rows[0];
    const isValid = await bcrypt.compare(password, row.password_hash);
    if (!isValid) {
      throw new AppError(401, 'Invalid email or password.');
    }

    const user = formatUser(row);
    const token = signToken(user);

    return res.status(200).json({ token, user });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/auth/me
 * Return the currently authenticated user's profile.
 */
router.get('/me', authenticate, async (req, res, next) => {
  try {
    const result = await query(
      'SELECT id, name, email, created_at FROM users WHERE id = $1',
      [req.user.id]
    );
    if (result.rowCount === 0) {
      throw new AppError(404, 'User not found.');
    }

    return res.status(200).json({ user: formatUser(result.rows[0]) });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

