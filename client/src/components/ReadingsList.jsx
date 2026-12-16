import { useEffect, useRef, useState } from 'react';
import { readingsApi } from '../api/client';
import { SLOTS, formatDisplayDate, getGlucoseTone, getTodayDate } from '../utils/dateHelpers';
import { exportCsv, exportExcel, exportPdf } from '../utils/exportReadings';
import { CalendarIcon, EditIcon, TrashIcon } from './Icons';
import { SlotIcon } from './SlotIcons';

export default function ReadingsList({
  patientName,
  readings,
  pagination,
  fromDate,
  toDate,
  slotFilter,
  onFilterChange,
  onEdit,
  onDelete,
  onPageChange,
  onAddNew,
}) {
  const [confirmId, setConfirmId] = useState(null);
  const [exporting, setExporting] = useState('');
  const [exportOpen, setExportOpen] = useState(false);
  const [exportError, setExportError] = useState('');
  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setExportOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const invalidRange = Boolean(fromDate && toDate && fromDate > toDate);

  async function handleExport(type) {
    setExportOpen(false);
    if (invalidRange) {
      return setExportError('From date cannot be after To date.');
    }

    setExportError('');
    setExporting(type);
    try {
      const data = await readingsApi.list({
        page: 1,
        limit: 500,
        from: fromDate || undefined,
        to: toDate || undefined,
        slot: slotFilter || undefined,
      });

      if (!data.readings.length) {
        return setExportError('No readings found in this date range to export.');
      }

      const opts = { patientName, fromDate, toDate };
      if (type === 'csv') exportCsv(data.readings, opts);
      if (type === 'excel') exportExcel(data.readings, opts);
      if (type === 'pdf') exportPdf(data.readings, opts);
    } catch (err) {
      setExportError(err.message);
    } finally {
      setExporting('');
    }
  }

  return (
    <section className="card stack" style={{ gap: '1rem' }}>
      <div className="section-head" style={{ marginBottom: 0 }}>
        <div>
          <h2 className="section-title">Readings</h2>
          <p className="muted">
            Your recorded glucose readings ({pagination.total})
          </p>
        </div>

        <div className="export-dropdown" ref={dropdownRef}>
          <button
            type="button"
            className="export-trigger"
            disabled={Boolean(exporting)}
            aria-expanded={exportOpen}
            onClick={() => setExportOpen((v) => !v)}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M12 4v11m0 0-4-4m4 4 4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span>{exporting ? 'Exporting...' : 'Export'}</span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>

          {exportOpen && (
            <div className="export-menu" role="menu">
              <button type="button" role="menuitem" onClick={() => handleExport('pdf')}>
                PDF
              </button>
              <button type="button" role="menuitem" onClick={() => handleExport('csv')}>
                CSV
              </button>
              <button type="button" role="menuitem" onClick={() => handleExport('excel')}>
                Excel
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Filter & Export Date Range Bar */}
      <div className="filter-bar">
        <label className="filter-group">
          <span className="muted">From</span>
          <div className="date-pill-input">
            <CalendarIcon size={15} />
            <input
              type="date"
              value={fromDate}
              max={getTodayDate()}
              onChange={(e) => {
                setExportError('');
                onFilterChange({ fromDate: e.target.value, toDate, slotFilter });
              }}
              aria-label="From date"
            />
          </div>
        </label>

        <label className="filter-group">
          <span className="muted">To</span>
          <div className="date-pill-input">
            <CalendarIcon size={15} />
            <input
              type="date"
              value={toDate}
              max={getTodayDate()}
              onChange={(e) => {
                setExportError('');
                onFilterChange({ fromDate, toDate: e.target.value, slotFilter });
              }}
              aria-label="To date"
            />
          </div>
        </label>

        <label className="filter-group">
          <span className="muted">Slot</span>
          <select
            className="filter-select"
            value={slotFilter}
            onChange={(e) =>
              onFilterChange({ fromDate, toDate, slotFilter: e.target.value })
            }
            aria-label="Filter by slot"
          >
            <option value="">All slots</option>
            {SLOTS.map((slot) => (
              <option key={slot} value={slot}>{slot}</option>
            ))}
          </select>
        </label>

        {(fromDate || toDate || slotFilter) && (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              setExportError('');
              onFilterChange({ fromDate: '', toDate: '', slotFilter: '' });
            }}
          >
            Reset
          </button>
        )}
      </div>

      {(invalidRange || exportError) && (
        <p className="error-msg" role="alert">
          {invalidRange ? 'From date cannot be after To date.' : exportError}
        </p>
      )}

      {readings.length === 0 ? (
        <div className="empty-state-box">
          <svg width="74" height="74" viewBox="0 0 64 64" fill="none" aria-hidden="true">
            <rect x="14" y="10" width="32" height="42" rx="6" fill="#EDE9FE" />
            <path d="M22 24H36M22 31H32" stroke="#8B5CF6" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="42" cy="40" r="10" fill="#FFFFFF" stroke="#6D28D9" strokeWidth="2.5" />
            <path d="M49 47L55 53" stroke="#6D28D9" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
          <h3>No readings found</h3>
          <p className="muted">
            {fromDate || toDate || slotFilter
              ? 'No readings match the selected date range or slot.'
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
                  <th>Date</th>
                  <th>Slot</th>
                  <th>Value (mg/dl)</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {readings.map((item) => {
                  const tone = getGlucoseTone(item.value);
                  const isConfirming = confirmId === item.id;
                  return (
                    <tr key={item.id}>
                      <td>{formatDisplayDate(item.date)}</td>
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
