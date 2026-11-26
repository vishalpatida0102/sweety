// Date helpers that work only with 'YYYY-MM-DD' strings.
// All arithmetic is done in UTC so the server's own time zone never matters.

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** true for a real calendar date like '2026-02-28' (rejects '2026-02-30'). */
function isValidDateString(value) {
  if (typeof value !== 'string' || !DATE_PATTERN.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

/** Today's date as 'YYYY-MM-DD' in the given IANA time zone. */
function todayIn(timeZone, now = new Date()) {
  // 'en-CA' formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

function toDateString(date) {
  return date.toISOString().slice(0, 10);
}

/**
 * The three report ranges for a selected date.
 * e.g. '2026-10-15' ->
 *   daily:        2026-10-15 .. 2026-10-15
 *   monthToDate:  2026-10-01 .. 2026-10-15
 *   monthly:      2026-09-01 .. 2026-09-30  (whole previous month)
 */
function reportRanges(selectedDate) {
  const [year, month] = selectedDate.split('-').map(Number); // month is 1-12

  const firstOfMonth = new Date(Date.UTC(year, month - 1, 1));
  const firstOfPrevMonth = new Date(Date.UTC(year, month - 2, 1)); // handles January -> December
  const lastOfPrevMonth = new Date(Date.UTC(year, month - 1, 0)); // day 0 = last day of previous month

  return {
    daily: { from: selectedDate, to: selectedDate },
    monthToDate: { from: toDateString(firstOfMonth), to: selectedDate },
    monthly: { from: toDateString(firstOfPrevMonth), to: toDateString(lastOfPrevMonth) },
  };
}

module.exports = { isValidDateString, todayIn, reportRanges };
