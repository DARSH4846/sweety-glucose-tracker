const request = require('supertest');
const app = require('../src/app');
const { query, closePool } = require('../src/config/db');
const { initDb } = require('../src/db/init');
const { getReportDateRanges } = require('../src/services/reportService');
const { getTodayDateString } = require('../src/services/readingValidation');

async function registerAndGetAuth(name, email, password = 'Password123!') {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name, email, password });
  return { token: res.body.token, user: res.body.user };
}

function authHeader(token) {
  return { Authorization: `Bearer ${token}` };
}

function addDays(baseDateStr, deltaDays) {
  const [y, m, d] = baseDateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

beforeAll(async () => {
  await initDb();
});

beforeEach(async () => {
  await query('TRUNCATE TABLE readings, users RESTART IDENTITY CASCADE');
});

afterAll(async () => {
  await closePool();
});

describe('Auth & User Isolation', () => {
  test('registers with hashed password, logs in, and hides password_hash', async () => {
    const reg = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Asha', email: 'asha@example.com', password: 'Secret123' });

    expect(reg.status).toBe(201);
    expect(reg.body.token).toBeTruthy();
    expect(reg.body.user.password_hash).toBeUndefined();

    const dbUser = await query('SELECT password_hash FROM users WHERE email = $1', [
      'asha@example.com',
    ]);
    expect(dbUser.rows[0].password_hash).not.toBe('Secret123');
    expect(dbUser.rows[0].password_hash.startsWith('$2')).toBe(true);

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'asha@example.com', password: 'Secret123' });

    expect(login.status).toBe(200);
    expect(login.body.token).toBeTruthy();
  });

  test('isolates readings so users only see and edit their own data', async () => {
    const userA = await registerAndGetAuth('User A', 'a@example.com');
    const userB = await registerAndGetAuth('User B', 'b@example.com');
    const today = getTodayDateString();

    const created = await request(app)
      .post('/api/readings')
      .set(authHeader(userA.token))
      .send({ date: today, slot: 'Morning (fasting)', value: 105 });

    const listB = await request(app).get('/api/readings').set(authHeader(userB.token));
    expect(listB.status).toBe(200);
    expect(listB.body.readings).toHaveLength(0);

    const editB = await request(app)
      .put(`/api/readings/${created.body.reading.id}`)
      .set(authHeader(userB.token))
      .send({ date: today, slot: 'Morning (fasting)', value: 110 });
    expect(editB.status).toBe(404);
  });
});

describe('Readings Validation & CRUD', () => {
  test('enforces all 5 validation rules with clear messages', async () => {
    const { token } = await registerAndGetAuth('Tester', 'tester@example.com');
    const today = getTodayDateString();
    const tomorrow = addDays(today, 1);

    const missingVal = await request(app)
      .post('/api/readings')
      .set(authHeader(token))
      .send({ date: today, slot: 'Morning (fasting)', value: '' });
    expect(missingVal.status).toBe(400);
    expect(missingVal.body.error).toBe('Please enter a glucose value.');

    for (const badValue of [39, 601, 120.5]) {
      const res = await request(app)
        .post('/api/readings')
        .set(authHeader(token))
        .send({ date: today, slot: 'Morning (fasting)', value: badValue });
      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Value must be between 40 and 600 mg/dl.');
    }

    const futureRes = await request(app)
      .post('/api/readings')
      .set(authHeader(token))
      .send({ date: tomorrow, slot: 'Morning (fasting)', value: 110 });
    expect(futureRes.status).toBe(400);
    expect(futureRes.body.error).toBe('Date cannot be in the future.');

    await request(app)
      .post('/api/readings')
      .set(authHeader(token))
      .send({ date: today, slot: 'After lunch', value: 140 });

    const dupSlot = await request(app)
      .post('/api/readings')
      .set(authHeader(token))
      .send({ date: today, slot: 'After lunch', value: 150 });
    expect(dupSlot.status).toBe(409);
    expect(dupSlot.body.error).toBe('You already have an After lunch reading for this date.');

    for (const slot of ['Morning (fasting)', 'After breakfast', 'After dinner']) {
      const ok = await request(app)
        .post('/api/readings')
        .set(authHeader(token))
        .send({ date: today, slot, value: 120 });
      expect(ok.status).toBe(201);
    }

    const fifth = await request(app)
      .post('/api/readings')
      .set(authHeader(token))
      .send({ date: today, slot: 'After dinner', value: 130 });
    expect(fifth.status).toBe(400);
    expect(fifth.body.error).toBe('You can add only 4 readings per day.');
  });

  test('edits and deletes a reading cleanly', async () => {
    const { token } = await registerAndGetAuth('Editor', 'editor@example.com');
    const today = getTodayDateString();

    const created = await request(app)
      .post('/api/readings')
      .set(authHeader(token))
      .send({ date: today, slot: 'Morning (fasting)', value: 95 });
    const id = created.body.reading.id;

    const updated = await request(app)
      .put(`/api/readings/${id}`)
      .set(authHeader(token))
      .send({ date: today, slot: 'Morning (fasting)', value: 102 });
    expect(updated.status).toBe(200);
    expect(updated.body.reading.value).toBe(102);

    const deleted = await request(app)
      .delete(`/api/readings/${id}`)
      .set(authHeader(token));
    expect(deleted.status).toBe(200);
  });
});

describe('Reports Calculation & Boundaries', () => {
  test('computes Jan -> Dec previous-month range accurately', () => {
    expect(getReportDateRanges('2026-01-10')).toEqual({
      daily: { startDate: '2026-01-10', endDate: '2026-01-10' },
      monthToDate: { startDate: '2026-01-01', endDate: '2026-01-10' },
      previousMonth: { startDate: '2025-12-01', endDate: '2025-12-31' },
    });
  });

  test('returns daily, month-to-date, and previous-month stats rounded to 1 decimal', async () => {
    const { token } = await registerAndGetAuth('Reporter', 'report@example.com');

    // Use a fixed past month window (2026-10-15) relative to 2026-12-15
    const entries = [
      { date: '2026-09-10', slot: 'Morning (fasting)', value: 90 },
      { date: '2026-09-20', slot: 'After lunch', value: 151 },
      { date: '2026-10-05', slot: 'Morning (fasting)', value: 100 },
      { date: '2026-10-15', slot: 'Morning (fasting)', value: 110 },
      { date: '2026-10-15', slot: 'After lunch', value: 141 },
    ];

    for (const entry of entries) {
      await request(app).post('/api/readings').set(authHeader(token)).send(entry);
    }

    const res = await request(app)
      .get('/api/reports?date=2026-10-15')
      .set(authHeader(token));

    expect(res.status).toBe(200);
    expect(res.body.daily).toMatchObject({
      count: 2,
      highest: 141,
      lowest: 110,
      average: 125.5,
    });
    expect(res.body.daily.readings.map((r) => r.slot)).toEqual([
      'Morning (fasting)',
      'After lunch',
    ]);
    expect(res.body.monthToDate).toMatchObject({
      count: 3,
      highest: 141,
      lowest: 100,
      average: 117,
    });
    expect(res.body.previousMonth).toMatchObject({
      count: 2,
      highest: 151,
      lowest: 90,
      average: 120.5,
    });
  });
});

