// Creates a demo patient (with ~2 months of readings) and a demo doctor.
// Run with: npm run db:seed   (safe to re-run: it recreates the demo accounts)
const bcrypt = require('bcrypt');
const { pool } = require('../src/db');
const config = require('../src/config');
const migrate = require('./migrate');
const { SLOT_KEYS } = require('../src/utils/slots');
const { todayIn } = require('../src/utils/dates');

const DEMO_PATIENT = { name: 'Demo Patient', email: 'demo@sweety.app', password: 'Demo@1234' };
const DEMO_DOCTOR = { name: 'Dr. Demo', email: 'doctor@sweety.app', password: 'Doctor@1234' };

// Typical ranges per slot so the sample data looks realistic.
const RANGES = {
  morning_fasting: [80, 140],
  after_breakfast: [120, 220],
  after_lunch: [130, 240],
  after_dinner: [120, 230],
};

// Small deterministic random generator so every seed run gives the same data.
function makeRandom(seed) {
  let state = seed;
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
}

function addDays(dateString, days) {
  const date = new Date(`${dateString}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

async function createUser(client, user, role, doctorId = null) {
  const hash = await bcrypt.hash(user.password, 10);
  const { rows } = await client.query(
    `INSERT INTO users (name, email, password_hash, role, doctor_id)
     VALUES ($1, $2, $3, $4, $5) RETURNING id`,
    [user.name, user.email, hash, role, doctorId]
  );
  return rows[0].id;
}

async function seed() {
  await migrate();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // Readings are removed too (ON DELETE CASCADE).
    await client.query('DELETE FROM users WHERE email = ANY($1)', [
      [DEMO_PATIENT.email, DEMO_DOCTOR.email],
    ]);

    const doctorId = await createUser(client, DEMO_DOCTOR, 'doctor');
    const patientId = await createUser(client, DEMO_PATIENT, 'patient', doctorId);

    // Readings from the 1st of last month up to today.
    const today = todayIn(config.timeZone);
    const [year, month] = today.split('-').map(Number);
    const start = new Date(Date.UTC(year, month - 2, 1)).toISOString().slice(0, 10);

    const random = makeRandom(42);
    let count = 0;
    for (let date = start; date <= today; date = addDays(date, 1)) {
      for (const slot of SLOT_KEYS) {
        if (random() < 0.15) continue; // skip some slots, like a real patient would
        const [min, max] = RANGES[slot];
        const value = Math.round(min + random() * (max - min));
        await client.query(
          'INSERT INTO readings (user_id, reading_date, slot, value) VALUES ($1, $2, $3, $4)',
          [patientId, date, slot, value]
        );
        count += 1;
      }
    }

    await client.query('COMMIT');
    console.log(`Seeded ${count} readings from ${start} to ${today}.`);
    console.log(`Patient login: ${DEMO_PATIENT.email} / ${DEMO_PATIENT.password}`);
    console.log(`Doctor login:  ${DEMO_DOCTOR.email} / ${DEMO_DOCTOR.password}`);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

seed()
  .catch((err) => {
    console.error('Seeding failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
