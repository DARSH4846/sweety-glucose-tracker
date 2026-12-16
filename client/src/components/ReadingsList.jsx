import { useState } from 'react';
import { SLOTS, formatDisplayDate, getGlucoseTone, getTodayDate } from '../utils/dateHelpers';
import { CalendarIcon, EditIcon, TrashIcon } from './Icons';
import { SlotIcon } from './SlotIcons';

function downloadCsv(rows) {
  const header = 'Date,Slot,Value (mg/dl),Status\n';
  const body = rows
    .map((r) => `${r.date},"${r.slot}",${r.value},${getGlucoseTone(r.value).label}`)
    .join('\n');
  const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `sweety-readings-${getTodayDate()}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export default function ReadingsList({
  readings,
  pagination,
  filterDate,
  onFilterDateChange,
  onEdit,
  onDelete,
  onPageChange,
  onAddNew,
}) {
  const [slotFilter, setSlotFilter] = useState('');
  const [confirmId, setConfirmId] = useState(null);

  const visibleReadings = slotFilter
    ? readings.filter((r) => r.slot === slotFilter)
    : readings;

  return (
    <section className="card">
      <div className="section-head">
        <div>
          <h2 className="section-title">Readings</h2>
          <p className="muted">
            Your recorded glucose readings ({pagination.total})
          </p>
        </div>

        <div className="row-actions" style={{ flexWrap: 'wrap' }}>
          <div className="date-pill-input">
            <CalendarIcon size={16} />
            <input
              type="date"
              value={filterDate}
              max={getTodayDate()}
              onChange={(e) => onFilterDateChange(e.target.value)}
              aria-label="Filter by date"
            />
          </div>

          <select
            className="filter-select"
            value={slotFilter}
            onChange={(e) => setSlotFilter(e.target.value)}
            aria-label="Filter by slot"
          >
            <option value="">All slots</option>
            {SLOTS.map((slot) => (
              <option key={slot} value={slot}>{slot}</option>
            ))}
          </select>

          {(filterDate || slotFilter) && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                onFilterDateChange('');
                setSlotFilter('');
              }}
            >
              Reset
            </button>
          )}

          {visibleReadings.length > 0 && (
            <button
              type="button"
              className="btn-outline-purple"
              onClick={() => downloadCsv(visibleReadings)}
            >
              Export CSV
            </button>
          )}
        </div>
      </div>

      {visibleReadings.length === 0 ? (
        <div className="empty-state-box">
          <svg width="74" height="74" viewBox="0 0 64 64" fill="none" aria-hidden="true">
            <rect x="14" y="10" width="32" height="42" rx="6" fill="#EDE9FE" />
            <path d="M22 24H36M22 31H32" stroke="#8B5CF6" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="42" cy="40" r="10" fill="#FFFFFF" stroke="#6D28D9" strokeWidth="2.5" />
            <path d="M49 47L55 53" stroke="#6D28D9" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
          <h3>No readings found</h3>
          <p className="muted">
            {filterDate || slotFilter
              ? 'No readings match the selected filters.'
              : "You haven't added any readings yet."}
          </p>
          {onAddNew && (
            <button type="button" className="btn btn-primary btn-sm" onClick={onAddNew}>
              Add Reading
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  {!filterDate && <th>Date</th>}
                  <th>Slot</th>
                  <th>Value (mg/dl)</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visibleReadings.map((item) => {
                  const tone = getGlucoseTone(item.value);
                  const isConfirming = confirmId === item.id;
                  return (
                    <tr key={item.id}>
                      {!filterDate && <td>{formatDisplayDate(item.date)}</td>}
                      <td>
                        <span className="slot-cell">
                          <SlotIcon slot={item.slot} size={18} />
                          <strong>{item.slot}</strong>
                        </span>
                      </td>
                      <td>
                        <strong>{item.value}</strong> mg/dl{' '}
                        <span className={`badge ${tone.className}`}>{tone.label}</span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        {isConfirming ? (
                          <div className="row-actions" style={{ justifyContent: 'flex-end' }}>
                            <span className="muted" style={{ fontSize: '0.8rem' }}>Delete?</span>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => {
                                setConfirmId(null);
                                onDelete(item.id);
                              }}
                            >
                              Yes
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => setConfirmId(null)}
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <div className="row-actions" style={{ justifyContent: 'flex-end' }}>
                            <button
                              type="button"
                              className="icon-action-btn"
                              title="Edit reading"
                              aria-label="Edit reading"
                              onClick={() => onEdit(item)}
                            >
                              <EditIcon size={17} />
                            </button>
                            <button
                              type="button"
                              className="icon-action-btn danger"
                              title="Delete reading"
                              aria-label="Delete reading"
                              onClick={() => setConfirmId(item.id)}
                            >
                              <TrashIcon size={17} />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {pagination.totalPages > 1 && (
            <div className="pagination">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={pagination.page <= 1}
                onClick={() => onPageChange(pagination.page - 1)}
              >
                Previous
              </button>
              <span className="muted">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => onPageChange(pagination.page + 1)}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
