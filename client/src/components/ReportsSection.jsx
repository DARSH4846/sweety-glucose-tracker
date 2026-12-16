import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SLOTS, formatDisplayDate, formatRange, getTodayDate } from '../utils/dateHelpers';
import { ArrowDownIcon, ArrowUpIcon, CalendarIcon, ListIcon, SigmaIcon } from './Icons';
import { SlotIcon } from './SlotIcons';

const REPORT_TABS = [
  { id: 'daily', label: 'Daily' },
  { id: 'monthToDate', label: 'Month-to-Date' },
  { id: 'previousMonth', label: 'Previous Month' },
];

const SHORT_SLOT = {
  'Morning (fasting)': 'Morning',
  'After breakfast': 'Breakfast',
  'After lunch': 'Lunch',
  'After dinner': 'Dinner',
};

// Aggregate multiple readings on the same date into a single daily average bar
function groupDailyAverages(readings = []) {
  const byDate = new Map();
  for (const r of readings) {
    const list = byDate.get(r.date) || [];
    list.push(r.value);
    byDate.set(r.date, list);
  }
  return Array.from(byDate.entries()).map(([date, values]) => ({
    name: formatDisplayDate(date).slice(0, 6),
    value: Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10,
  }));
}

export default function ReportsSection({ selectedDate, onDateChange, reports, loading, onAddNew }) {
  const [activeReport, setActiveReport] = useState('daily');
  const current = reports?.[activeReport];
  const hasData = current && current.count > 0;

  const chartData =
    activeReport === 'daily'
      ? SLOTS.map((slot) => {
          const found = (current?.readings || []).find((r) => r.slot === slot);
          return { name: SHORT_SLOT[slot], value: found ? found.value : 0 };
        })
      : groupDailyAverages(current?.readings || []);

  return (
    <section className="card stack" style={{ gap: '1.15rem' }}>
      <div className="section-head" style={{ marginBottom: 0 }}>
        <div>
          <h2 className="section-title">Reports</h2>
          <p className="muted">
            Glucose insights for {formatRange(current?.startDate, current?.endDate) || formatDisplayDate(selectedDate)}
          </p>
        </div>

        <div className="date-pill-input">
          <CalendarIcon size={16} />
          <input
            type="date"
            value={selectedDate}
            max={getTodayDate()}
            onChange={(e) => e.target.value && onDateChange(e.target.value)}
            aria-label="Report date"
          />
        </div>
      </div>

      <div className="pill-tabs">
        {REPORT_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={activeReport === tab.id ? 'pill-tab active' : 'pill-tab'}
            onClick={() => setActiveReport(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading || !reports ? (
        <div className="muted" style={{ padding: '1rem 0' }}>Loading reports...</div>
      ) : !hasData ? (
        <div className="empty-state-box">
          <svg width="70" height="70" viewBox="0 0 64 64" fill="none" aria-hidden="true">
            <rect x="14" y="10" width="32" height="42" rx="6" fill="#EDE9FE" />
            <path d="M22 24H36M22 31H32" stroke="#8B5CF6" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="42" cy="40" r="10" fill="#FFFFFF" stroke="#6D28D9" strokeWidth="2.5" />
            <path d="M49 47L55 53" stroke="#6D28D9" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
          <h3>No readings found</h3>
          <p className="muted">
            You haven&apos;t added any readings for {formatRange(current.startDate, current.endDate)}.
          </p>
          {onAddNew && (
            <button type="button" className="btn btn-primary btn-sm" onClick={onAddNew}>
              Add Reading
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="kpi-grid">
            <div className="kpi-card-row kpi-green">
              <span className="kpi-icon green"><ArrowUpIcon size={20} /></span>
              <div>
                <span className="kpi-label">Highest</span>
                <strong className="kpi-val-sm">{current.highest} mg/dl</strong>
              </div>
            </div>
            <div className="kpi-card-row kpi-blue">
              <span className="kpi-icon blue"><ArrowDownIcon size={20} /></span>
              <div>
                <span className="kpi-label">Lowest</span>
                <strong className="kpi-val-sm">{current.lowest} mg/dl</strong>
              </div>
            </div>
            <div className="kpi-card-row kpi-purple">
              <span className="kpi-icon purple"><SigmaIcon size={20} /></span>
              <div>
                <span className="kpi-label">Average</span>
                <strong className="kpi-val-sm">{Number(current.average).toFixed(1)} mg/dl</strong>
              </div>
            </div>
            <div className="kpi-card-row kpi-indigo">
              <span className="kpi-icon purple"><ListIcon size={20} /></span>
              <div>
                <span className="kpi-label">Count</span>
                <strong className="kpi-val-sm">{current.count}</strong>
              </div>
            </div>
          </div>

          <div className="charts-grid">
            <div className="sub-panel">
              <h3 className="sub-title">
                {activeReport === 'daily'
                  ? `Daily Readings (${formatDisplayDate(selectedDate)})`
                  : `Readings (${formatRange(current.startDate, current.endDate)})`}
              </h3>
              <div className="table-wrap" style={{ maxHeight: 235, overflowY: 'auto' }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      {activeReport !== 'daily' && <th>Date</th>}
                      <th>Slot</th>
                      <th style={{ textAlign: 'right' }}>Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    {current.readings.map((item) => (
                      <tr key={item.id}>
                        {activeReport !== 'daily' && <td>{formatDisplayDate(item.date)}</td>}
                        <td>
                          <span className="slot-cell">
                            <SlotIcon slot={item.slot} size={17} />
                            <strong>{item.slot}</strong>
                          </span>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <strong>{item.value} mg/dl</strong>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="sub-panel">
              <h3 className="sub-title">
                {activeReport === 'daily' ? 'Daily Glucose Chart' : 'Daily Average Bar Chart'}
              </h3>
              <div className="chart-box">
                <ResponsiveContainer width="100%" height={210}>
                  <BarChart data={chartData} margin={{ top: 20, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EEF2F6" />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#4B5563', fontWeight: 500 }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 'auto']} tick={{ fontSize: 12, fill: '#6B7280' }} axisLine={false} tickLine={false} />
                    <Tooltip formatter={(val) => [`${val} mg/dl`, 'Glucose']} />
                    <Bar dataKey="value" fill="#8B5CF6" radius={[8, 8, 0, 0]} maxBarSize={46}>
                      <LabelList dataKey="value" position="top" formatter={(v) => (v > 0 ? v : '')} fill="#111827" fontWeight={700} fontSize={12} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
