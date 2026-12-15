const bcrypt = require('bcrypt');
const { query, closePool } = require('../config/db');
const { initDb } = require('./init');
const { getTodayDateString } = require('../services/readingValidation');

const DEMO_USER = {
  name: 'Demo Patient',
  email: 'demo@sweety.app',
  password: 'DemoPassword123!',
};

function formatDate(year, month, day) {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/**
 * Build realistic sample readings spanning today, the current month,
 * and the previous calendar month so all three reports have data immediately.
 */
function buildSampleReadings() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const todayDay = now.getDate();

  const prevYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;
  const prevMonthLastDay = new Date(Date.UTC(prevYear, prevMonth, 0)).getUTCDate();

  const readings = [];

  // Previous calendar month samples (for Monthly report)
  const prevDays = [
    { day: 3, items: [['Morning (fasting)', 98], ['After breakfast', 138], ['After dinner', 129]] },
    { day: 8, items: [['Morning (fasting)', 106], ['After lunch', 148], ['After dinner', 136]] },
    { day: 14, items: [['Morning (fasting)', 94], ['After breakfast', 131], ['After lunch', 141], ['After dinner', 125]] },
    { day: 21, items: [['Morning (fasting)', 112], ['After breakfast', 156], ['After dinner', 144]] },
    { day: Math.min(27, prevMonthLastDay), items: [['Morning (fasting)', 101], ['After lunch', 134]] },
  ];

  for (const entry of prevDays) {
    const date = formatDate(prevYear, prevMonth, entry.day);
    for (const [slot, value] of entry.items) {
      readings.push({ date, slot, value });
    }
  }

  // Current month samples up to yesterday (for Month-to-date report)
  if (todayDay > 1) {
    const mtdOffsets = [
      { day: 1, items: [['Morning (fasting)', 99], ['After breakfast', 140], ['After lunch', 132], ['After dinner', 128]] },
      { day: Math.max(1, todayDay - 3), items: [['Morning (fasting)', 108], ['After breakfast', 149], ['After dinner', 139]] },
      { day: Math.max(1, todayDay - 1), items: [['Morning (fasting)', 96], ['After breakfast', 133], ['After lunch', 145], ['After dinner', 130]] },
    ];

    const seenKeys = new Set();
    for (const entry of mtdOffsets) {
      if (entry.day >= todayDay) continue;
      const date = formatDate(year, month, entry.day);
      for (const [slot, value] of entry.items) {
        const key = `${date}:${slot}`;
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          readings.push({ date, slot, value });
        }
      }
    }
  }

  // Today's readings (3 of 4 slots filled so user can test adding the 4th slot)
  const todayStr = getTodayDateString(now);
  readings.push(
    { date: todayStr, slot: 'Morning (fasting)', value: 104 },
    { date: todayStr, slot: 'After breakfast', value: 142 },
    { date: todayStr, slot: 'After lunch', value: 135 }
  );

  return readings;
}

/**
 * Idempotently create the demo user and populate sample readings.
 */
async function seed() {
  await initDb();

  const passwordHash = await bcrypt.hash(DEMO_USER.password, 10);

  const userResult = await query(
    `INSERT INTO users (name, email, password_hash)
     VALUES ($1, $2, $3)
     ON CONFLICT (email)
     DO UPDATE SET name = EXCLUDED.name, password_hash = EXCLUDED.password_hash
     RETURNING id`,
    [DEMO_USER.name, DEMO_USER.email, passwordHash]
  );

  const userId = userResult.rows[0].id;

  // Replace previous demo readings so re-running the seed script stays clean
  await query('DELETE FROM readings WHERE user_id = $1', [userId]);

  const samples = buildSampleReadings();
  for (const item of samples) {
    await query(
      `INSERT INTO readings (user_id, reading_date, slot, value)
       VALUES ($1, $2, $3, $4)`,
      [userId, item.date, item.slot, item.value]
    );
  }

  console.log(`Seeded demo user (${DEMO_USER.email} / ${DEMO_USER.password}) with ${samples.length} readings.`);
}

if (require.main === module) {
  seed()
    .catch((err) => {
      console.error('Seed failed:', err.message);
      process.exitCode = 1;
    })
    .finally(() => closePool());
}

module.exports = { seed, DEMO_USER };

