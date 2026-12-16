import { SLOTS, formatDisplayDate, getGlucoseTone } from '../utils/dateHelpers';
import { SlotIcon } from './SlotIcons';

export default function DailyCheckpoints({ selectedDate, dailyReport, onPickSlot }) {
  const readingsBySlot = new Map(
    (dailyReport?.readings || []).map((item) => [item.slot, item])
  );
  const completed = readingsBySlot.size;
  const pct = Math.round((completed / SLOTS.length) * 100);

  return (
    <section className="card stack" style={{ gap: '0.9rem' }}>
      <div className="section-head" style={{ marginBottom: 0 }}>
        <div>
          <h3 style={{ fontSize: '1.05rem' }}>Daily Checkpoints</h3>
          <p className="muted">{formatDisplayDate(selectedDate)}</p>
        </div>
        <span className="pill-blue">{completed} of 4 done</span>
      </div>

      <div className="progress-track" aria-label={`${completed} of 4 slots logged`}>
        <div className="progress-fill" style={{ width: `${pct}%` }} />
      </div>

      <div className="checkpoint-list">
        {SLOTS.map((slot) => {
          const entry = readingsBySlot.get(slot);
          const tone = entry ? getGlucoseTone(entry.value) : null;

          return (
            <div key={slot} className={entry ? 'checkpoint-item done' : 'checkpoint-item'}>
              <div className="checkpoint-left">
                <span className={entry ? 'check-circle filled' : 'check-circle'}>
                  {entry ? '✓' : ''}
                </span>
                <span className="slot-icon-box">
                  <SlotIcon slot={slot} size={17} />
                </span>
                <div>
                  <div className="preview-title">{slot}</div>
                  <div className="muted" style={{ fontSize: '0.78rem' }}>
                    {entry ? 'Logged' : 'Pending'}
                  </div>
                </div>
              </div>

              {entry ? (
                <div>
                  <strong>{entry.value}</strong> <span className="muted">mg/dl</span>
                  <span className={`badge ${tone.className}`}>{tone.label}</span>
                </div>
              ) : (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => onPickSlot(slot)}
                >
                  + Log
                </button>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

