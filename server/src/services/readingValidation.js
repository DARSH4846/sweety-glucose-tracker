const { AppError } = require('../middleware/errorHandler');

const VALID_SLOTS = [
  'Morning (fasting)',
  'After breakfast',
  'After lunch',
  'After dinner',
];

const SLOT_ORDER_SQL = `CASE slot
  WHEN 'Morning (fasting)' THEN 1
  WHEN 'After breakfast' THEN 2
  WHEN 'After lunch' THEN 3
  WHEN 'After dinner' THEN 4
  ELSE 5
END`;

const MIN_GLUCOSE = 40;
const MAX_GLUCOSE = 600;
const MAX_READINGS_PER_DAY = 4;

/**
 * Return today's calendar date as 'YYYY-MM-DD' in the server's local timezone.
 */
function getTodayDateString(now = new Date()) {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Validate that a string is a real YYYY-MM-DD calendar date (e.g. rejects Feb 30).
 */
function isValidDateString(dateStr) {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return false;
  }

  const [year, month, day] = dateStr.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));

  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

/**
 * Build the duplicate-slot message with natural grammar ("a Morning..." vs "an After...").
 */
function formatDuplicateSlotMessage(slot) {
  const article = /^[aeiou]/i.test(slot) ? 'an' : 'a';
  return `You already have ${article} ${slot} reading for this date.`;
}

/**
 * Validate and normalize incoming reading payload (`date`, `slot`, `value`).
 * Throws AppError(400) with user-facing messages matching the assignment spec.
 */
function validateReadingInput(body) {
  const date = typeof body?.date === 'string' ? body.date.trim() : '';
  const slot = typeof body?.slot === 'string' ? body.slot.trim() : '';
  const rawValue = body?.value;

  if (!date || !isValidDateString(date)) {
    throw new AppError(400, 'Please enter a valid date.');
  }

  if (date > getTodayDateString()) {
    throw new AppError(400, 'Date cannot be in the future.');
  }

  if (!VALID_SLOTS.includes(slot)) {
    throw new AppError(
      400,
      'Please select a valid time slot (Morning (fasting), After breakfast, After lunch, or After dinner).'
    );
  }

  if (
    rawValue === undefined ||
    rawValue === null ||
    (typeof rawValue === 'string' && rawValue.trim() === '')
  ) {
    throw new AppError(400, 'Please enter a glucose value.');
  }

  const isWholeNumber =
    typeof rawValue === 'number'
      ? Number.isInteger(rawValue)
      : typeof rawValue === 'string' && /^-?\d+$/.test(rawValue.trim());

  const numericValue = Number(rawValue);

  if (!isWholeNumber || numericValue < MIN_GLUCOSE || numericValue > MAX_GLUCOSE) {
    throw new AppError(400, 'Value must be between 40 and 600 mg/dl.');
  }

  return {
    date,
    slot,
    value: numericValue,
  };
}

module.exports = {
  VALID_SLOTS,
  SLOT_ORDER_SQL,
  MIN_GLUCOSE,
  MAX_GLUCOSE,
  MAX_READINGS_PER_DAY,
  getTodayDateString,
  isValidDateString,
  formatDuplicateSlotMessage,
  validateReadingInput,
};

