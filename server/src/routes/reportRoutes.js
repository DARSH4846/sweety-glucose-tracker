const express = require('express');
const { authenticate } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');
const { getTodayDateString, isValidDateString } = require('../services/readingValidation');
const { getReportsForDate } = require('../services/reportService');

const router = express.Router();

router.use(authenticate);

/**
 * GET /api/reports?date=YYYY-MM-DD
 * Return Daily, Month-to-date, and Previous Month summary reports for the user.
 */
router.get('/', async (req, res, next) => {
  try {
    const selectedDate = req.query.date
      ? String(req.query.date).trim()
      : getTodayDateString();

    if (!isValidDateString(selectedDate)) {
      throw new AppError(400, 'Please provide a valid date in YYYY-MM-DD format.');
    }

    const report = await getReportsForDate(req.user.id, selectedDate);
    return res.status(200).json(report);
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

