const { validateReadingInput, MESSAGES } = require('../../src/services/readingValidation');

const TODAY = '2026-10-15';
const valid = { date: '2026-10-15', slot: 'after_lunch', value: 120 };

function errorsFor(overrides) {
  return validateReadingInput({ ...valid, ...overrides }, TODAY).errors;
}

describe('validateReadingInput', () => {
  test('accepts a valid reading and converts the value to a number', () => {
    const { errors, reading } = validateReadingInput({ ...valid, value: '120' }, TODAY);
    expect(errors).toEqual({});
    expect(reading.value).toBe(120);
  });

  test.each([undefined, null, '', '   '])('value %p is required', (value) => {
    expect(errorsFor({ value }).value).toBe('Please enter a glucose value.');
  });

  test.each([39, 601, -5, 'abc'])('value %p is out of range', (value) => {
    expect(errorsFor({ value }).value).toBe('Value must be between 40 and 600 mg/dl.');
  });

  test.each([40, 600])('boundary value %p is allowed', (value) => {
    expect(errorsFor({ value })).toEqual({});
  });

  test('value must be a whole number', () => {
    expect(errorsFor({ value: 120.5 }).value).toBe(MESSAGES.valueWhole);
  });

  test('date cannot be in the future', () => {
    expect(errorsFor({ date: '2026-10-16' }).date).toBe('Date cannot be in the future.');
  });

  test('today and past dates are allowed', () => {
    expect(errorsFor({ date: TODAY })).toEqual({});
    expect(errorsFor({ date: '2025-01-01' })).toEqual({});
  });

  test.each(['2026-02-30', '15-10-2026', 'yesterday'])('rejects invalid date %p', (date) => {
    expect(errorsFor({ date }).date).toBe(MESSAGES.dateInvalid);
  });

  test('slot must be one of the four slots', () => {
    expect(errorsFor({ slot: 'midnight_snack' }).slot).toBe(MESSAGES.slotInvalid);
  });

  test('duplicate-slot message uses the slot label with the right article', () => {
    expect(MESSAGES.duplicateSlot('After lunch')).toBe(
      'You already have an After lunch reading for this date.'
    );
    expect(MESSAGES.duplicateSlot('Morning (fasting)')).toBe(
      'You already have a Morning (fasting) reading for this date.'
    );
  });
});
