import { useState } from 'react';
import { ApiError } from '../api/client';
import { MAX_VALUE, MIN_VALUE, SLOTS, todayString, validateReading } from '../utils/readings';

function emptyValues(today) {
  return { date: today, slot: SLOTS[0].key, value: '' };
}

/**
 * Add or edit a reading.
 * - `reading`: the reading being edited, or null to add a new one.
 * - `onSubmit(values)`: must return a promise; an ApiError's messages are shown in the form.
 */
export default function ReadingForm({ reading = null, onSubmit, onCancel, today = todayString() }) {
  const isEdit = Boolean(reading);
  const [values, setValues] = useState(() =>
    reading ? { date: reading.date, slot: reading.slot, value: String(reading.value) } : emptyValues(today)
  );
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
    setFormError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const found = validateReading(values, today);
    setErrors(found);
    setFormError('');
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      await onSubmit({ date: values.date, slot: values.slot, value: Number(values.value) });
      if (!isEdit) setValues((prev) => ({ ...prev, value: '' }));
    } catch (err) {
      if (err instanceof ApiError) {
        // Rules like "one reading per slot" are only known to the server.
        setFormError(err.message);
      } else {
        setFormError('Something went wrong. Please try again.');
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="card reading-form" onSubmit={handleSubmit} noValidate aria-label={isEdit ? 'Edit reading' : 'Add reading'}>
      <h2>{isEdit ? 'Edit reading' : 'Add a reading'}</h2>

      {formError && (
        <p className="alert alert-error" role="alert">
          {formError}
        </p>
      )}

      <div className="form-row">
        <div className="field">
          <label htmlFor="reading-date">Date</label>
          <input
            id="reading-date"
            name="date"
            type="date"
            max={today}
            value={values.date}
            onChange={handleChange}
            aria-invalid={Boolean(errors.date)}
            aria-describedby={errors.date ? 'reading-date-error' : undefined}
          />
          {errors.date && (
            <span className="field-error" id="reading-date-error" role="alert">
              {errors.date}
            </span>
          )}
        </div>

        <div className="field">
          <label htmlFor="reading-slot">Time slot</label>
          <select
            id="reading-slot"
            name="slot"
            value={values.slot}
            onChange={handleChange}
            aria-invalid={Boolean(errors.slot)}
          >
            {SLOTS.map((slot) => (
              <option key={slot.key} value={slot.key}>
                {slot.label}
              </option>
            ))}
          </select>
          {errors.slot && (
            <span className="field-error" role="alert">
              {errors.slot}
            </span>
          )}
        </div>

        <div className="field">
          <label htmlFor="reading-value">Glucose (mg/dl)</label>
          <input
            id="reading-value"
            name="value"
            type="number"
            inputMode="numeric"
            step="1"
            min={MIN_VALUE}
            max={MAX_VALUE}
            placeholder="e.g. 110"
            value={values.value}
            onChange={handleChange}
            aria-invalid={Boolean(errors.value)}
            aria-describedby={errors.value ? 'reading-value-error' : undefined}
          />
          {errors.value && (
            <span className="field-error" id="reading-value-error" role="alert">
              {errors.value}
            </span>
          )}
        </div>
      </div>

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Add reading'}
        </button>
        {isEdit && (
          <button type="button" className="btn" onClick={onCancel} disabled={saving}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
