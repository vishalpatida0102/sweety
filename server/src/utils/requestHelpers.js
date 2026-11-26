const AppError = require('./AppError');
const { isValidDateString, todayIn } = require('./dates');
const config = require('../config');

/** Parses a positive integer route param like :id, or throws 404. */
function parseId(raw, what = 'Item') {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) throw new AppError(404, `${what} not found.`);
  return id;
}

/** ?date=YYYY-MM-DD, defaulting to today. */
function parseReportDate(raw) {
  const date = raw || todayIn(config.timeZone);
  if (!isValidDateString(date)) {
    throw new AppError(400, 'Please enter a valid date (YYYY-MM-DD).', { date: 'Invalid date.' });
  }
  return date;
}

/** ?page=&limit= with sensible defaults and limits. */
function parsePagination(query) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
  return { page, limit };
}

/** Optional ?from=&to= filters. */
function parseDateFilter(query) {
  for (const key of ['from', 'to']) {
    if (query[key] && !isValidDateString(query[key])) {
      throw new AppError(400, `"${key}" must be a valid date (YYYY-MM-DD).`);
    }
  }
  return { from: query.from, to: query.to };
}

module.exports = { parseId, parseReportDate, parsePagination, parseDateFilter };
