const { SLOT_KEYS } = require('../utils/slots');
const { isValidDateString } = require('../utils/dates');

const MIN_VALUE = 40;
const MAX_VALUE = 600;
const MAX_READINGS_PER_DAY = 4;

const MESSAGES = {
  valueRequired: 'Please enter a glucose value.',
  valueRange: `Value must be between ${MIN_VALUE} and ${MAX_VALUE} mg/dl.`,
  valueWhole: 'Value must be a whole number (no decimals).',
  dateRequired: 'Please choose a date.',
  dateInvalid: 'Please enter a valid date (YYYY-MM-DD).',
  dateFuture: 'Date cannot be in the future.',
  slotInvalid: 'Please choose a time slot.',
  maxPerDay: `You can add only ${MAX_READINGS_PER_DAY} readings per day.`,
  duplicateSlot: (label) =>
    `You already have ${/^[aeiou]/i.test(label) ? 'an' : 'a'} ${label} reading for this date.`,
};

/**
 * Checks the shape of a reading (no database needed).
 * Returns { errors, reading } where errors maps field -> message
 * and reading is the cleaned-up input (value converted to a number).
 */
function validateReadingInput(input, today) {
  const errors = {};
  const { date, slot } = input || {};
  let { value } = input || {};

  // --- value ---
  if (value === undefined || value === null || String(value).trim() === '') {
    errors.value = MESSAGES.valueRequired;
  } else {
    const number = Number(value);
    if (Number.isNaN(number) || typeof value === 'boolean') {
      errors.value = MESSAGES.valueRange;
    } else if (!Number.isInteger(number)) {
      errors.value = MESSAGES.valueWhole;
    } else if (number < MIN_VALUE || number > MAX_VALUE) {
      errors.value = MESSAGES.valueRange;
    } else {
      value = number;
    }
  }

  // --- date ---
  if (!date) {
    errors.date = MESSAGES.dateRequired;
  } else if (!isValidDateString(date)) {
    errors.date = MESSAGES.dateInvalid;
  } else if (date > today) {
    // 'YYYY-MM-DD' strings sort the same way as the dates they represent.
    errors.date = MESSAGES.dateFuture;
  }

  // --- slot ---
  if (!SLOT_KEYS.includes(slot)) {
    errors.slot = MESSAGES.slotInvalid;
  }

  return { errors, reading: { date, slot, value } };
}

module.exports = {
  validateReadingInput,
  MESSAGES,
  MIN_VALUE,
  MAX_VALUE,
  MAX_READINGS_PER_DAY,
};
