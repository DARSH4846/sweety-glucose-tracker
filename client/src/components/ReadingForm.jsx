import { useEffect, useState } from 'react';
import { readingsApi } from '../api/client';
import { SLOTS, getTodayDate } from '../utils/dateHelpers';
import { CalendarIcon, UtensilsIcon } from './Icons';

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

function MeterPreview({ value }) {
  const display = String(value).trim() || '---';
  return (
    <div className="meter-preview" aria-hidden="true">
      <div className="meter-sparks">
        <span />
        <span />
        <span />
      </div>
      <div className="meter-body">
        <div className="meter-screen">
          <strong>{display}</strong>
          <span>mg/dl</span>
        </div>
        <div className="meter-strip" />
        <div className="meter-drop" />
      </div>
    </div>
  );
}

export default function ReadingForm({
  selectedDate,
  selectedSlot,
  editingReading,
  onCancelEdit,
  onSaved,
}) {
  const [date, setDate] = useState(selectedDate || getTodayDate());
  const [slot, setSlot] = useState(selectedSlot || SLOTS[0]);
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
      if (selectedSlot) setSlot(selectedSlot);
      setValue('');
      setError('');
    }
  }, [editingReading, selectedDate, selectedSlot]);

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
    <section className="card add-reading-card">
      <div style={{ flex: 1 }}>
        <h2 className="section-title">
          {editingReading ? 'Edit Reading' : 'Add Reading'}
        </h2>
        <p className="muted" style={{ marginBottom: '1rem' }}>
          Record your blood glucose level
        </p>

        {/* noValidate lets our inline error messages display instead of browser tooltips */}
        <form onSubmit={handleSubmit} className="stack" noValidate>
          <label className="field">
            <span>Date</span>
            <div className="input-icon-row">
              <span className="input-left-icon"><CalendarIcon size={18} /></span>
              <input
                type="date"
                value={date}
                max={getTodayDate()}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
          </label>

          <label className="field">
            <span>Slot</span>
            <div className="input-icon-row">
              <span className="input-left-icon"><UtensilsIcon size={18} /></span>
              <select value={slot} onChange={(e) => setSlot(e.target.value)}>
                {SLOTS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          </label>

          <label className="field">
            <span>Glucose Value (mg/dl)</span>
            <input
              type="text"
              inputMode="numeric"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="160"
            />
          </label>

          {error && (
            <p className="error-msg" role="alert">
              {error}
            </p>
          )}

          <div className="row-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingReading ? 'Save Changes' : 'Save Reading'}
            </button>
            {editingReading && (
              <button type="button" className="btn btn-ghost" onClick={onCancelEdit}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      <MeterPreview value={value} />
    </section>
  );
}
