// Shared reading helpers. The validation mirrors the server so users get
// instant feedback; the server still checks everything (and the per-day rules).

export const SLOTS = [
  { key: 'morning_fasting', label: 'Morning (fasting)' },
  { key: 'after_breakfast', label: 'After breakfast' },
  { key: 'after_lunch', label: 'After lunch' },
  { key: 'after_dinner', label: 'After dinner' },
];

export const MIN_VALUE = 40;
export const MAX_VALUE = 600;

/** Today's date in the browser as 'YYYY-MM-DD'. */
export function todayString(now = new Date()) {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Returns { field: message } for problems found; empty object when valid. */
export function validateReading({ date, slot, value }, today = todayString()) {
  const errors = {};
  const text = String(value ?? '').trim();

  if (text === '') {
    errors.value = 'Please enter a glucose value.';
  } else if (!/^-?\d+(\.\d+)?$/.test(text)) {
    errors.value = `Value must be between ${MIN_VALUE} and ${MAX_VALUE} mg/dl.`;
  } else if (!Number.isInteger(Number(text))) {
    errors.value = 'Value must be a whole number (no decimals).';
  } else if (Number(text) < MIN_VALUE || Number(text) > MAX_VALUE) {
    errors.value = `Value must be between ${MIN_VALUE} and ${MAX_VALUE} mg/dl.`;
  }

  if (!date) errors.date = 'Please choose a date.';
  else if (date > today) errors.date = 'Date cannot be in the future.';

  if (!SLOTS.some((s) => s.key === slot)) errors.slot = 'Please choose a time slot.';

  return errors;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** '2026-10-15' -> '15 Oct 2026' */
export function formatDate(dateString) {
  const [y, m, d] = dateString.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

/** Range label like '1 Oct – 15 Oct 2026' (single date when from === to). */
export function formatRange(from, to) {
  if (from === to) return formatDate(from);
  const [fy] = from.split('-');
  const [ty] = to.split('-');
  const fromLabel = fy === ty ? formatDate(from).replace(` ${fy}`, '') : formatDate(from);
  return `${fromLabel} – ${formatDate(to)}`;
}
