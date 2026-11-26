const db = require('../db');
const { reportRanges } = require('../utils/dates');
const { slotLabel, SLOT_ORDER_SQL } = require('../utils/slots');

/** Highest, lowest, average (1 decimal) and count for a user in a date range. */
async function getStats(userId, { from, to }) {
  const { rows } = await db.query(
    `SELECT MAX(value)                    AS highest,
            MIN(value)                    AS lowest,
            ROUND(AVG(value)::numeric, 1) AS average,
            COUNT(*)::int                 AS count
       FROM readings
      WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3`,
    [userId, from, to]
  );
  const row = rows[0];
  return {
    from,
    to,
    count: row.count,
    // With no readings MAX/MIN/AVG are NULL - keep them null so the UI shows an empty state.
    highest: row.highest,
    lowest: row.lowest,
    average: row.average === null ? null : Number(row.average),
  };
}

async function getReadingsInRange(userId, { from, to }) {
  const { rows } = await db.query(
    `SELECT id, reading_date AS date, slot, value
       FROM readings
      WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3
      ORDER BY reading_date, ${SLOT_ORDER_SQL}`,
    [userId, from, to]
  );
  return rows.map((r) => ({ ...r, slotLabel: slotLabel(r.slot) }));
}

/**
 * All three reports for the selected date.
 * The daily report lists its readings; month-to-date also lists them (used for the chart).
 */
async function getReports(userId, selectedDate) {
  const ranges = reportRanges(selectedDate);

  const [daily, dailyReadings, monthToDate, monthReadings, monthly] = await Promise.all([
    getStats(userId, ranges.daily),
    getReadingsInRange(userId, ranges.daily),
    getStats(userId, ranges.monthToDate),
    getReadingsInRange(userId, ranges.monthToDate),
    getStats(userId, ranges.monthly),
  ]);

  return {
    selectedDate,
    daily: { ...daily, readings: dailyReadings },
    monthToDate: { ...monthToDate, readings: monthReadings },
    monthly,
  };
}

module.exports = { getReports, getStats };
