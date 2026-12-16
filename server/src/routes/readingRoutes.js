const express = require('express');
const { query } = require('../config/db');
const { authenticate } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');
const {
  VALID_SLOTS,
  SLOT_ORDER_SQL,
  MAX_READINGS_PER_DAY,
  isValidDateString,
  formatDuplicateSlotMessage,
  validateReadingInput,
} = require('../services/readingValidation');

const router = express.Router();

router.use(authenticate);

function formatReading(row) {
  return {
    id: row.id,
    userId: row.user_id,
    date: row.reading_date,
    slot: row.slot,
    value: row.value,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Ensure the user has not exceeded 4 readings or duplicated a slot on `date`.
 * `excludeId` is supplied on updates so a reading doesn't conflict with itself.
 */
async function assertDayLimitsAvailable(userId, date, slot, excludeId = null) {
  const params = excludeId ? [userId, date, excludeId] : [userId, date];
  const excludeClause = excludeId ? ' AND id <> $3' : '';

  const dayRows = await query(
    `SELECT id, slot FROM readings WHERE user_id = $1 AND reading_date = $2${excludeClause}`,
    params
  );

  // Check max-4 limit before duplicate-slot so trying to add a 5th reading
  // on a full day reports the daily-limit message directly.
  if (dayRows.rowCount >= MAX_READINGS_PER_DAY) {
    throw new AppError(400, 'You can add only 4 readings per day.');
  }

  const slotExists = dayRows.rows.some((row) => row.slot === slot);
  if (slotExists) {
    throw new AppError(409, formatDuplicateSlotMessage(slot));
  }
}

/**
 * GET /api/readings
 * List the authenticated user's readings with optional ?date=, ?from=&to=, ?slot= and pagination.
 */
router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const rawLimit = parseInt(req.query.limit, 10) || 20;
    const limit = Math.min(500, Math.max(1, rawLimit));
    const offset = (page - 1) * limit;

    const conditions = ['user_id = $1'];
    const params = [req.user.id];

    if (req.query.date) {
      const dateFilter = String(req.query.date).trim();
      if (!isValidDateString(dateFilter)) {
        throw new AppError(400, 'Invalid date query parameter.');
      }
      params.push(dateFilter);
      conditions.push(`reading_date = $${params.length}`);
    }

    const fromDate = req.query.from ? String(req.query.from).trim() : '';
    const toDate = req.query.to ? String(req.query.to).trim() : '';

    if (fromDate && !isValidDateString(fromDate)) {
      throw new AppError(400, 'Invalid from date parameter.');
    }
    if (toDate && !isValidDateString(toDate)) {
      throw new AppError(400, 'Invalid to date parameter.');
    }
    if (fromDate && toDate && fromDate > toDate) {
      throw new AppError(400, 'From date cannot be after To date.');
    }

    if (fromDate) {
      params.push(fromDate);
      conditions.push(`reading_date >= $${params.length}`);
    }
    if (toDate) {
      params.push(toDate);
      conditions.push(`reading_date <= $${params.length}`);
    }

    if (req.query.slot) {
      const slotFilter = String(req.query.slot).trim();
      if (!VALID_SLOTS.includes(slotFilter)) {
        throw new AppError(400, 'Invalid slot filter.');
      }
      params.push(slotFilter);
      conditions.push(`slot = $${params.length}`);
    }

    const whereClause = conditions.join(' AND ');

    const countResult = await query(
      `SELECT COUNT(*)::int AS total FROM readings WHERE ${whereClause}`,
      params
    );
    const total = countResult.rows[0].total;

    const listParams = [...params, limit, offset];
    const rowsResult = await query(
      `SELECT id, user_id, reading_date, slot, value, created_at, updated_at
       FROM readings
       WHERE ${whereClause}
       ORDER BY reading_date DESC, ${SLOT_ORDER_SQL} ASC
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      listParams
    );

    return res.status(200).json({
      readings: rowsResult.rows.map(formatReading),
      pagination: {
        page,
        limit,
        total,
        totalPages: total === 0 ? 0 : Math.ceil(total / limit),
      },
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/readings
 * Create a new blood glucose reading for the authenticated user.
 */
router.post('/', async (req, res, next) => {
  try {
    const { date, slot, value } = validateReadingInput(req.body);
    await assertDayLimitsAvailable(req.user.id, date, slot);

    const result = await query(
      `INSERT INTO readings (user_id, reading_date, slot, value)
       VALUES ($1, $2, $3, $4)
       RETURNING id, user_id, reading_date, slot, value, created_at, updated_at`,
      [req.user.id, date, slot, value]
    );

    return res.status(201).json({ reading: formatReading(result.rows[0]) });
  } catch (err) {
    return next(err);
  }
});

/**
 * PUT /api/readings/:id
 * Update an existing reading owned by the authenticated user.
 */
router.put('/:id', async (req, res, next) => {
  try {
    const readingId = Number(req.params.id);
    if (!Number.isInteger(readingId) || readingId <= 0) {
      throw new AppError(400, 'Invalid reading ID.');
    }

    const existing = await query(
      'SELECT id FROM readings WHERE id = $1 AND user_id = $2',
      [readingId, req.user.id]
    );
    if (existing.rowCount === 0) {
      throw new AppError(404, 'Reading not found.');
    }

    const { date, slot, value } = validateReadingInput(req.body);
    await assertDayLimitsAvailable(req.user.id, date, slot, readingId);

    const result = await query(
      `UPDATE readings
       SET reading_date = $1, slot = $2, value = $3, updated_at = NOW()
       WHERE id = $4 AND user_id = $5
       RETURNING id, user_id, reading_date, slot, value, created_at, updated_at`,
      [date, slot, value, readingId, req.user.id]
    );

    return res.status(200).json({ reading: formatReading(result.rows[0]) });
  } catch (err) {
    return next(err);
  }
});

/**
 * DELETE /api/readings/:id
 * Delete a reading owned by the authenticated user.
 */
router.delete('/:id', async (req, res, next) => {
  try {
    const readingId = Number(req.params.id);
    if (!Number.isInteger(readingId) || readingId <= 0) {
      throw new AppError(400, 'Invalid reading ID.');
    }

    const result = await query(
      'DELETE FROM readings WHERE id = $1 AND user_id = $2 RETURNING id',
      [readingId, req.user.id]
    );
    if (result.rowCount === 0) {
      throw new AppError(404, 'Reading not found.');
    }

    return res.status(200).json({ message: 'Reading deleted.' });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

