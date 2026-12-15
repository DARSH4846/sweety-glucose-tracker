const { query } = require('../config/db');
const { SLOT_ORDER_SQL } = require('./readingValidation');

function pad2(num) {
  return String(num).padStart(2, '0');
}

/**
 * Compute exact YYYY-MM-DD date boundaries for Daily, Month-to-date,
 * and Previous Month reports from a validated 'YYYY-MM-DD' string.
 */
function getReportDateRanges(selectedDate) {
  const [year, month] = selectedDate.split('-').map(Number);

  const monthToDateStart = `${year}-${pad2(month)}-01`;

  const prevYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;
  // Day 0 of the following month (1-based `prevMonth`) yields the last day of `prevMonth`.
  const prevMonthLastDay = new Date(Date.UTC(prevYear, prevMonth, 0)).getUTCDate();

  const previousMonthStart = `${prevYear}-${pad2(prevMonth)}-01`;
  const previousMonthEnd = `${prevYear}-${pad2(prevMonth)}-${pad2(prevMonthLastDay)}`;

  return {
    daily: { startDate: selectedDate, endDate: selectedDate },
    monthToDate: { startDate: monthToDateStart, endDate: selectedDate },
    previousMonth: { startDate: previousMonthStart, endDate: previousMonthEnd },
  };
}

/**
 * Fetch summary statistics and chronological readings for a user within [startDate, endDate].
 */
async function fetchPeriodStats(userId, startDate, endDate) {
  const summaryResult = await query(
    `SELECT
       COUNT(*)::int AS count,
       MAX(value)::int AS highest,
       MIN(value)::int AS lowest,
       ROUND(AVG(value), 1)::float AS average
     FROM readings
     WHERE user_id = $1
       AND reading_date >= $2
       AND reading_date <= $3`,
    [userId, startDate, endDate]
  );

  const readingsResult = await query(
    `SELECT id, reading_date, slot, value
     FROM readings
     WHERE user_id = $1
       AND reading_date >= $2
       AND reading_date <= $3
     ORDER BY reading_date ASC, ${SLOT_ORDER_SQL} ASC`,
    [userId, startDate, endDate]
  );

  const summary = summaryResult.rows[0];

  return {
    startDate,
    endDate,
    count: summary.count,
    highest: summary.count > 0 ? summary.highest : null,
    lowest: summary.count > 0 ? summary.lowest : null,
    average: summary.count > 0 ? summary.average : null,
    readings: readingsResult.rows.map((row) => ({
      id: row.id,
      date: row.reading_date,
      slot: row.slot,
      value: row.value,
    })),
  };
}

/**
 * Build the complete report payload for a selected date.
 */
async function getReportsForDate(userId, selectedDate) {
  const ranges = getReportDateRanges(selectedDate);

  const [daily, monthToDate, previousMonth] = await Promise.all([
    fetchPeriodStats(userId, ranges.daily.startDate, ranges.daily.endDate),
    fetchPeriodStats(userId, ranges.monthToDate.startDate, ranges.monthToDate.endDate),
    fetchPeriodStats(userId, ranges.previousMonth.startDate, ranges.previousMonth.endDate),
  ]);

  return {
    selectedDate,
    daily,
    monthToDate,
    previousMonth,
  };
}

module.exports = {
  getReportDateRanges,
  fetchPeriodStats,
  getReportsForDate,
};

