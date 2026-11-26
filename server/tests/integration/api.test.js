// End-to-end API tests against a real PostgreSQL test database (TEST_DATABASE_URL).
const request = require('supertest');
const app = require('../../src/app');
const { pool } = require('../../src/db');
const migrate = require('../../scripts/migrate');
const config = require('../../src/config');
const { todayIn } = require('../../src/utils/dates');

const api = request(app);
const today = todayIn(config.timeZone);

function addDays(dateString, days) {
  const date = new Date(`${dateString}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

async function registerUser(email, extra = {}) {
  const res = await api
    .post('/api/auth/register')
    .send({ name: 'Test User', email, password: 'password123', ...extra });
  return { token: res.body.token, user: res.body.user };
}

function authed(method, url, token) {
  return api[method](url).set('Authorization', `Bearer ${token}`);
}

beforeAll(async () => {
  await migrate();
});

beforeEach(async () => {
  await pool.query('TRUNCATE readings, users RESTART IDENTITY CASCADE');
});

afterAll(async () => {
  await pool.end();
});

describe('auth', () => {
  test('registers, stores a bcrypt hash (not the password) and logs in', async () => {
    const reg = await api
      .post('/api/auth/register')
      .send({ name: 'Asha', email: 'Asha@Example.com', password: 'password123' });
    expect(reg.status).toBe(201);
    expect(reg.body.user).toMatchObject({ name: 'Asha', email: 'asha@example.com', role: 'patient' });
    expect(reg.body.token).toBeDefined();

    const { rows } = await pool.query('SELECT password_hash FROM users');
    expect(rows[0].password_hash).not.toBe('password123');
    expect(rows[0].password_hash).toMatch(/^\$2[aby]\$/);

    const login = await api
      .post('/api/auth/login')
      .send({ email: 'asha@example.com', password: 'password123' });
    expect(login.status).toBe(200);
    expect(login.body.user).not.toHaveProperty('password_hash');
  });

  test('rejects a wrong password and a duplicate email', async () => {
    await registerUser('a@example.com');
    const login = await api.post('/api/auth/login').send({ email: 'a@example.com', password: 'nope-nope' });
    expect(login.status).toBe(401);
    expect(login.body.message).toBe('Invalid email or password.');

    const dup = await api
      .post('/api/auth/register')
      .send({ name: 'X', email: 'a@example.com', password: 'password123' });
    expect(dup.status).toBe(409);
  });

  test('reading routes need a token', async () => {
    const res = await api.get('/api/readings');
    expect(res.status).toBe(401);
  });
});

describe('readings', () => {
  let token;
  beforeEach(async () => {
    ({ token } = await registerUser('p@example.com'));
  });

  test('creates, lists, updates and deletes a reading', async () => {
    const created = await authed('post', '/api/readings', token).send({
      date: today,
      slot: 'after_lunch',
      value: 150,
    });
    expect(created.status).toBe(201);
    expect(created.body.reading).toMatchObject({ date: today, slot: 'after_lunch', value: 150, slotLabel: 'After lunch' });
    const { id } = created.body.reading;

    const list = await authed('get', '/api/readings', token);
    expect(list.body.data).toHaveLength(1);
    expect(list.body.pagination).toMatchObject({ page: 1, total: 1 });

    const updated = await authed('put', `/api/readings/${id}`, token).send({
      date: today,
      slot: 'after_lunch',
      value: 175,
    });
    expect(updated.status).toBe(200);
    expect(updated.body.reading.value).toBe(175);

    const deleted = await authed('delete', `/api/readings/${id}`, token);
    expect(deleted.status).toBe(204);
  });

  test('shows the brief\'s validation messages', async () => {
    const post = (body) => authed('post', '/api/readings', token).send(body);

    expect((await post({ date: today, slot: 'after_lunch' })).body.message).toBe(
      'Please enter a glucose value.'
    );
    expect((await post({ date: today, slot: 'after_lunch', value: 700 })).body.message).toBe(
      'Value must be between 40 and 600 mg/dl.'
    );
    expect((await post({ date: addDays(today, 1), slot: 'after_lunch', value: 100 })).body.message).toBe(
      'Date cannot be in the future.'
    );
  });

  test('only one reading per slot per day', async () => {
    const body = { date: today, slot: 'after_lunch', value: 100 };
    await authed('post', '/api/readings', token).send(body);
    const res = await authed('post', '/api/readings', token).send(body);
    expect(res.status).toBe(409);
    expect(res.body.message).toBe('You already have an After lunch reading for this date.');
  });

  test('maximum 4 readings per day', async () => {
    for (const slot of ['morning_fasting', 'after_breakfast', 'after_lunch', 'after_dinner']) {
      await authed('post', '/api/readings', token).send({ date: today, slot, value: 100 });
    }
    const res = await authed('post', '/api/readings', token).send({ date: today, slot: 'after_lunch', value: 100 });
    expect(res.status).toBe(409);
    expect(res.body.message).toBe('You can add only 4 readings per day.');
  });

  test('editing a reading does not clash with itself but cannot take another slot', async () => {
    const a = await authed('post', '/api/readings', token).send({ date: today, slot: 'after_lunch', value: 100 });
    await authed('post', '/api/readings', token).send({ date: today, slot: 'after_dinner', value: 100 });

    const same = await authed('put', `/api/readings/${a.body.reading.id}`, token).send({ date: today, slot: 'after_lunch', value: 110 });
    expect(same.status).toBe(200);

    const clash = await authed('put', `/api/readings/${a.body.reading.id}`, token).send({ date: today, slot: 'after_dinner', value: 110 });
    expect(clash.status).toBe(409);
    expect(clash.body.message).toBe('You already have an After dinner reading for this date.');
  });

  test('a user cannot see or change another user\'s readings', async () => {
    const mine = await authed('post', '/api/readings', token).send({ date: today, slot: 'after_lunch', value: 100 });
    const other = await registerUser('other@example.com');

    expect((await authed('get', '/api/readings', other.token)).body.data).toHaveLength(0);
    expect((await authed('get', `/api/readings/${mine.body.reading.id}`, other.token)).status).toBe(404);
    expect((await authed('delete', `/api/readings/${mine.body.reading.id}`, other.token)).status).toBe(404);
  });

  test('paginates the list', async () => {
    for (let i = 0; i < 5; i += 1) {
      await authed('post', '/api/readings', token).send({ date: addDays(today, -i), slot: 'after_lunch', value: 100 + i });
    }
    const res = await authed('get', '/api/readings?page=2&limit=2', token);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.pagination).toEqual({ page: 2, limit: 2, total: 5, totalPages: 3 });
  });
});

describe('reports', () => {
  test('calculates daily, month-to-date and previous-month stats', async () => {
    const { token } = await registerUser('r@example.com');
    const { rows } = await pool.query('SELECT id FROM users');
    const userId = rows[0].id;
    // Insert directly so we can use fixed past dates.
    const insert = (date, slot, value) =>
      pool.query('INSERT INTO readings (user_id, reading_date, slot, value) VALUES ($1,$2,$3,$4)', [userId, date, slot, value]);

    await insert('2026-09-30', 'after_lunch', 200); // previous month
    await insert('2026-09-01', 'after_lunch', 100); // previous month
    await insert('2026-10-01', 'after_lunch', 90); // month to date
    await insert('2026-10-15', 'morning_fasting', 101); // selected day
    await insert('2026-10-15', 'after_dinner', 150); // selected day
    await insert('2026-10-16', 'after_dinner', 300); // after selected day - excluded

    const res = await authed('get', '/api/reports?date=2026-10-15', token);
    expect(res.status).toBe(200);
    expect(res.body.daily).toMatchObject({ count: 2, highest: 150, lowest: 101, average: 125.5 });
    expect(res.body.daily.readings.map((r) => r.slotLabel)).toEqual(['Morning (fasting)', 'After dinner']);
    expect(res.body.monthToDate).toMatchObject({ from: '2026-10-01', to: '2026-10-15', count: 3, average: 113.7 });
    expect(res.body.monthly).toMatchObject({ from: '2026-09-01', to: '2026-09-30', count: 2, highest: 200, lowest: 100, average: 150 });
  });

  test('returns nulls (empty state) when there are no readings', async () => {
    const { token } = await registerUser('empty@example.com');
    const res = await authed('get', '/api/reports?date=2026-10-15', token);
    expect(res.body.daily).toMatchObject({ count: 0, highest: null, lowest: null, average: null, readings: [] });
  });
});

describe('doctor role', () => {
  test('a doctor sees reports only for assigned patients', async () => {
    const doctor = await registerUser('doc@example.com', { role: 'doctor' });
    const patient = await registerUser('pat@example.com');
    const stranger = await registerUser('stranger@example.com');

    const link = await authed('put', '/api/auth/me/doctor', patient.token).send({ doctorEmail: 'doc@example.com' });
    expect(link.status).toBe(200);

    const patients = await authed('get', '/api/doctor/patients', doctor.token);
    expect(patients.body.patients.map((p) => p.email)).toEqual(['pat@example.com']);

    expect((await authed('get', `/api/doctor/patients/${patient.user.id}/reports`, doctor.token)).status).toBe(200);
    expect((await authed('get', `/api/doctor/patients/${stranger.user.id}/reports`, doctor.token)).status).toBe(404);
    // A patient cannot use doctor routes.
    expect((await authed('get', '/api/doctor/patients', patient.token)).status).toBe(403);
  });
});
