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
    avatarUrl: row.avatar_url || null,
    createdAt: row.created_at,
  };
}

/**
 * POST /api/auth/register
 */
router.post('/register', async (req, res, next) => {
  try {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email =
      typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!name) throw new AppError(400, 'Name is required.');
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
       RETURNING id, name, email, avatar_url, created_at`,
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
      'SELECT id, name, email, password_hash, avatar_url, created_at FROM users WHERE email = $1',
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
 */
router.get('/me', authenticate, async (req, res, next) => {
  try {
    const result = await query(
      'SELECT id, name, email, avatar_url, created_at FROM users WHERE id = $1',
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

/**
 * PUT /api/auth/profile
 * Update the current user's name and/or profile photo.
 */
router.put('/profile', authenticate, async (req, res, next) => {
  try {
    const current = await query(
      'SELECT id, name, email, avatar_url, created_at FROM users WHERE id = $1',
      [req.user.id]
    );
    if (current.rowCount === 0) throw new AppError(404, 'User not found.');

    const existing = current.rows[0];
    const nextName =
      req.body?.name !== undefined ? String(req.body.name).trim() : existing.name;
    const nextEmail =
      req.body?.email !== undefined
        ? String(req.body.email).trim().toLowerCase()
        : existing.email;

    if (!nextName) {
      throw new AppError(400, 'Name cannot be empty.');
    }
    if (!nextEmail || !EMAIL_REGEX.test(nextEmail)) {
      throw new AppError(400, 'Please enter a valid email address.');
    }
    if (nextEmail !== existing.email) {
      const conflict = await query('SELECT id FROM users WHERE email = $1 AND id <> $2', [
        nextEmail,
        req.user.id,
      ]);
      if (conflict.rowCount > 0) {
        throw new AppError(409, 'An account with this email already exists.');
      }
    }

    let nextAvatar = existing.avatar_url;
    if (req.body?.avatarUrl !== undefined) {
      if (req.body.avatarUrl === null || req.body.avatarUrl === '') {
        nextAvatar = null;
      } else if (
        typeof req.body.avatarUrl === 'string' &&
        req.body.avatarUrl.startsWith('data:image/') &&
        req.body.avatarUrl.length <= 750000
      ) {
        nextAvatar = req.body.avatarUrl;
      } else {
        throw new AppError(400, 'Please upload a valid image under 500 KB.');
      }
    }

    const updated = await query(
      `UPDATE users
       SET name = $1, email = $2, avatar_url = $3
       WHERE id = $4
       RETURNING id, name, email, avatar_url, created_at`,
      [nextName, nextEmail, nextAvatar, req.user.id]
    );

    return res.status(200).json({ user: formatUser(updated.rows[0]) });
  } catch (err) {
    return next(err);
  }
});

/**
 * PUT /api/auth/password
 * Change password after verifying current password.
 */
router.put('/password', authenticate, async (req, res, next) => {
  try {
    const currentPassword =
      typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword =
      typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (!currentPassword || !newPassword) {
      throw new AppError(400, 'Current and new passwords are required.');
    }
    if (newPassword.length < 6) {
      throw new AppError(400, 'New password must be at least 6 characters.');
    }

    const result = await query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
    if (result.rowCount === 0) throw new AppError(404, 'User not found.');

    const valid = await bcrypt.compare(currentPassword, result.rows[0].password_hash);
    if (!valid) {
      throw new AppError(401, 'Current password is incorrect.');
    }

    const nextHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
    await query('UPDATE users SET password_hash = $1 WHERE id = $2', [nextHash, req.user.id]);

    return res.status(200).json({ message: 'Password updated successfully.' });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
