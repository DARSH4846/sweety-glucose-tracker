import { useEffect, useState } from 'react';
import { readingsApi } from '../api/client';
import { SLOTS, getTodayDate } from '../utils/dateHelpers';

function validateForm({ date, slot, value }) {
  if (!date) return 'Please select a date.';
  if (date > getTodayDate()) return 'Date cannot be in the future.';
  if (!SLOTS.includes(slot)) return 'Please select a time slot.';

  const trimmed = String(value).trim();
  if (!trimmed) return 'Please enter a glucose value.';

  const num = Number(trimmed);
  if (!/^-?\d+$/.test(trimmed) || num < 40 || num > 600) {
    return 'Value must be between 40 and 600 mg/dl.';
  }

  return '';
}

export default function ReadingForm({ selectedDate, editingReading, onCancelEdit, onSaved }) {
  const [date, setDate] = useState(selectedDate || getTodayDate());
  const [slot, setSlot] = useState(SLOTS[0]);
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (editingReading) {
      setDate(editingReading.date);
      setSlot(editingReading.slot);
      setValue(String(editingReading.value));
      setError('');
    } else {
      setDate(selectedDate || getTodayDate());
      setValue('');
      setError('');
    }
  }, [editingReading, selectedDate]);

  async function handleSubmit(e) {
    e.preventDefault();
    const clientError = validateForm({ date, slot, value });
    if (clientError) {
      setError(clientError);
      return;
    }

    setError('');
    setSaving(true);

    try {
      const payload = { date, slot, value: Number(String(value).trim()) };
      if (editingReading) {
        await readingsApi.update(editingReading.id, payload);
      } else {
        await readingsApi.create(payload);
        setValue('');
      }
      onSaved(date);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="card">
      <h2 style={{ marginBottom: '0.85rem', fontSize: '1.1rem' }}>
        {editingReading ? 'Edit Reading' : 'Log Glucose Reading'}
      </h2>

      {/* noValidate lets our inline error messages display instead of browser tooltips */}
      <form onSubmit={handleSubmit} className="stack" noValidate>
        <label className="field">
          <span>Date</span>
          <input
            type="date"
            value={date}
            max={getTodayDate()}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>

        <label className="field">
          <span>Time Slot</span>
          <select value={slot} onChange={(e) => setSlot(e.target.value)}>
            {SLOTS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Glucose (mg/dl)</span>
          <input
            type="text"
            inputMode="numeric"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="e.g. 115"
          />
        </label>

        {error && (
          <p className="error-msg" role="alert">
            {error}
          </p>
        )}

        <div className="row-actions">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : editingReading ? 'Save Changes' : 'Add Reading'}
          </button>
          {editingReading && (
            <button type="button" className="btn btn-ghost" onClick={onCancelEdit}>
              Cancel
            </button>
          )}
        </div>
      </form>
    </section>
  );
}

