const { reportRanges, isValidDateString, todayIn } = require('../../src/utils/dates');

describe('reportRanges', () => {
  test('matches the example in the brief (15 Oct 2026)', () => {
    expect(reportRanges('2026-10-15')).toEqual({
      daily: { from: '2026-10-15', to: '2026-10-15' },
      monthToDate: { from: '2026-10-01', to: '2026-10-15' },
      monthly: { from: '2026-09-01', to: '2026-09-30' },
    });
  });

  test('previous month of January is December of the year before', () => {
    expect(reportRanges('2026-01-10').monthly).toEqual({ from: '2025-12-01', to: '2025-12-31' });
  });

  test('handles February in leap and non-leap years', () => {
    expect(reportRanges('2024-03-05').monthly.to).toBe('2024-02-29');
    expect(reportRanges('2026-03-05').monthly.to).toBe('2026-02-28');
  });
});

describe('isValidDateString', () => {
  test('accepts real dates only', () => {
    expect(isValidDateString('2024-02-29')).toBe(true);
    expect(isValidDateString('2026-02-29')).toBe(false);
    expect(isValidDateString('2026-13-01')).toBe(false);
    expect(isValidDateString(20261015)).toBe(false);
  });
});

describe('todayIn', () => {
  test('uses the given time zone', () => {
    // 20:00 UTC on 15 Oct is already 16 Oct in India (UTC+5:30).
    const now = new Date('2026-10-15T20:00:00Z');
    expect(todayIn('UTC', now)).toBe('2026-10-15');
    expect(todayIn('Asia/Kolkata', now)).toBe('2026-10-16');
  });
});
