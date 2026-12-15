export const SLOTS = [
  'Morning (fasting)',
  'After breakfast',
  'After lunch',
  'After dinner',
];

const MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

/**
 * Return today's calendar date as 'YYYY-MM-DD' in the user's local timezone.
 */
export function getTodayDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Format 'YYYY-MM-DD' as '15 Oct 2026'.
 */
export function formatDisplayDate(dateStr) {
  if (!dateStr) return '';
  const [year, month, day] = dateStr.split('-').map(Number);
  return `${day} ${MONTHS_SHORT[month - 1]} ${year}`;
}

/**
 * Format a date range compactly, e.g. '1 Oct – 15 Oct 2026'.
 */
export function formatRange(startStr, endStr) {
  if (!startStr || !endStr) return '';
  if (startStr === endStr) return formatDisplayDate(startStr);

  const [sy, sm, sd] = startStr.split('-').map(Number);
  const [ey, em, ed] = endStr.split('-').map(Number);

  if (sy === ey) {
    return `${sd} ${MONTHS_SHORT[sm - 1]} – ${ed} ${MONTHS_SHORT[em - 1]} ${ey}`;
  }
  return `${formatDisplayDate(startStr)} – ${formatDisplayDate(endStr)}`;
}

/**
 * Return a simple glucose level badge for quick visual scanning.
 */
export function getGlucoseTone(value) {
  if (value < 70) return { label: 'Low', className: 'badge-low' };
  if (value <= 140) return { label: 'Normal', className: 'badge-normal' };
  return { label: 'High', className: 'badge-high' };
}

