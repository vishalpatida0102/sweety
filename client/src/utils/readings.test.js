import { describe, expect, test } from 'vitest';
import { formatDate, formatRange } from './readings';

describe('date formatting', () => {
  test('formats a single date', () => {
    expect(formatDate('2026-10-15')).toBe('15 Oct 2026');
  });

  test('formats ranges like the brief', () => {
    expect(formatRange('2026-10-15', '2026-10-15')).toBe('15 Oct 2026');
    expect(formatRange('2026-10-01', '2026-10-15')).toBe('1 Oct – 15 Oct 2026');
    expect(formatRange('2025-12-01', '2026-01-05')).toBe('1 Dec 2025 – 5 Jan 2026');
  });
});
