// Rough colour hint only (not medical advice): below 70 low, above 180 high.
export function glucoseLevel(value) {
  if (value < 70) return 'low';
  if (value > 180) return 'high';
  return 'normal';
}
