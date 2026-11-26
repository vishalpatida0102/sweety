const db = require('../db');
const config = require('../config');
const AppError = require('../utils/AppError');
const { todayIn } = require('../utils/dates');
const { slotLabel, SLOT_ORDER_SQL } = require('../utils/slots');
const {
  validateReadingInput,
  MESSAGES,
  MAX_READINGS_PER_DAY,
} = require('./readingValidation');

const UNIQUE_VIOLATION = '23505';

const COLUMNS = `id, reading_date AS date, slot, value, created_at AS "createdAt", updated_at AS "updatedAt"`;

function withLabel(row) {
  return { ...row, slotLabel: slotLabel(row.slot) };
}

/** Throws a 400 AppError if the input is not a valid reading. */
function validateOrThrow(input) {
  const { errors, reading } = validateReadingInput(input, todayIn(config.timeZone));
  if (Object.keys(errors).length > 0) {
    throw new AppError(400, Object.values(errors)[0], errors);
  }
  return reading;
}

/**
 * Rules that need the database: max 4 per day and one per slot per day.
 * `excludeId` is the reading being edited, so it does not count against itself.
 */
async function checkDayRules(userId, { date, slot }, excludeId = null) {
  const { rows } = await db.query(
    `SELECT id, slot FROM readings
      WHERE user_id = $1 AND reading_date = $2 AND ($3::int IS NULL OR id <> $3)`,
    [userId, date, excludeId]
  );

  // Checked first: when the day is full, "only 4 per day" is the more useful message.
  if (rows.length >= MAX_READINGS_PER_DAY) {
    throw new AppError(409, MESSAGES.maxPerDay, { date: MESSAGES.maxPerDay });
  }
  if (rows.some((r) => r.slot === slot)) {
    const message = MESSAGES.duplicateSlot(slotLabel(slot));
    throw new AppError(409, message, { slot: message });
  }
}

/** Turns a unique-constraint race (two requests at once) into the friendly message. */
function handleUniqueViolation(err, slot) {
  if (err.code === UNIQUE_VIOLATION) {
    const message = MESSAGES.duplicateSlot(slotLabel(slot));
    throw new AppError(409, message, { slot: message });
  }
  throw err;
}

async function createReading(userId, input) {
  const reading = validateOrThrow(input);
  await checkDayRules(userId, reading);
  try {
    const { rows } = await db.query(
      `INSERT INTO readings (user_id, reading_date, slot, value)
       VALUES ($1, $2, $3, $4) RETURNING ${COLUMNS}`,
      [userId, reading.date, reading.slot, reading.value]
    );
    return withLabel(rows[0]);
  } catch (err) {
    return handleUniqueViolation(err, reading.slot);
  }
}

async function getReading(userId, id) {
  const { rows } = await db.query(
    `SELECT ${COLUMNS} FROM readings WHERE id = $1 AND user_id = $2`,
    [id, userId]
  );
  if (rows.length === 0) throw new AppError(404, 'Reading not found.');
  return withLabel(rows[0]);
}

async function updateReading(userId, id, input) {
  await getReading(userId, id); // 404 if it is not this user's reading
  const reading = validateOrThrow(input);
  await checkDayRules(userId, reading, id);
  try {
    const { rows } = await db.query(
      `UPDATE readings
          SET reading_date = $1, slot = $2, value = $3, updated_at = NOW()
        WHERE id = $4 AND user_id = $5
      RETURNING ${COLUMNS}`,
      [reading.date, reading.slot, reading.value, id, userId]
    );
    return withLabel(rows[0]);
  } catch (err) {
    return handleUniqueViolation(err, reading.slot);
  }
}

async function deleteReading(userId, id) {
  const { rowCount } = await db.query('DELETE FROM readings WHERE id = $1 AND user_id = $2', [
    id,
    userId,
  ]);
  if (rowCount === 0) throw new AppError(404, 'Reading not found.');
}

/** Newest first, optionally filtered by date range, paginated. */
async function listReadings(userId, { from, to, page, limit }) {
  const where = `user_id = $1 AND ($2::date IS NULL OR reading_date >= $2)
                 AND ($3::date IS NULL OR reading_date <= $3)`;
  const params = [userId, from || null, to || null];

  const countResult = await db.query(`SELECT COUNT(*)::int AS total FROM readings WHERE ${where}`, params);
  const { total } = countResult.rows[0];

  const { rows } = await db.query(
    `SELECT ${COLUMNS} FROM readings WHERE ${where}
      ORDER BY reading_date DESC,
               ${SLOT_ORDER_SQL} DESC
      LIMIT $4 OFFSET $5`,
    [...params, limit, (page - 1) * limit]
  );

  return {
    data: rows.map(withLabel),
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

module.exports = { createReading, getReading, updateReading, deleteReading, listReadings };
