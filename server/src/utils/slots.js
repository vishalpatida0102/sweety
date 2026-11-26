// The four daily time slots. The key is stored in the database,
// the label is what users see (and what error messages use).
const SLOTS = [
  { key: 'morning_fasting', label: 'Morning (fasting)' },
  { key: 'after_breakfast', label: 'After breakfast' },
  { key: 'after_lunch', label: 'After lunch' },
  { key: 'after_dinner', label: 'After dinner' },
];

const SLOT_KEYS = SLOTS.map((s) => s.key);

function slotLabel(key) {
  const slot = SLOTS.find((s) => s.key === key);
  return slot ? slot.label : key;
}

module.exports = { SLOTS, SLOT_KEYS, slotLabel };

// SQL expression that sorts readings in slot order (morning first).
const SLOT_ORDER_SQL = `array_position(ARRAY['${SLOT_KEYS.join("','")}'], slot::text)`;

module.exports.SLOT_ORDER_SQL = SLOT_ORDER_SQL;
