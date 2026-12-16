import { useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatDisplayDate } from '../utils/dateHelpers';

const RANGE_OPTIONS = [
  { id: '7d', label: '7 Days' },
  { id: 'month', label: 'This Month' },
  { id: 'prev', label: 'Last Month' },
];

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="chart-tooltip">
      <div className="tooltip-title">{item.fullDate}</div>
      <div className="tooltip-row">
        <span>Avg:</span>
        <strong>{item.value} mg/dl</strong>
      </div>
    </div>
  );
}

// Group readings into chronological daily averages for smooth trend visualization
function buildDailyAverages(readings = []) {
  const byDate = new Map();
  for (const r of readings) {
    const list = byDate.get(r.date) || [];
    list.push(r.value);
    byDate.set(r.date, list);
  }
  return Array.from(byDate.entries()).map(([date, values]) => {
    const avg = Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10;
    return {
      label: formatDisplayDate(date).slice(0, 6),
      fullDate: formatDisplayDate(date),
      value: avg,
    };
  });
}

export default function GlucoseCharts({ reports }) {
  const [range, setRange] = useState('month');
  if (!reports) return null;

  const source =
    range === 'prev'
      ? reports.previousMonth?.readings || []
      : reports.monthToDate?.readings || [];

  const dailySeries = buildDailyAverages(source);
  const chartData = range === '7d' ? dailySeries.slice(-7) : dailySeries;

  return (
    <section className="card chart-card">
      <div className="section-head" style={{ marginBottom: 0 }}>
        <div>
          <h3 style={{ fontSize: '1.08rem' }}>Glucose Trend</h3>
          <p className="muted">Daily average trend (mg/dl)</p>
        </div>

        <div className="pill-tabs" style={{ marginBottom: 0 }}>
          {RANGE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={range === opt.id ? 'pill-tab active' : 'pill-tab'}
              onClick={() => setRange(opt.id)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {chartData.length === 0 ? (
        <div className="empty-state">No readings available for this period yet.</div>
      ) : (
        <div className="chart-box" style={{ height: 245 }}>
          <ResponsiveContainer width="100%" height={245}>
            <AreaChart data={chartData} margin={{ top: 14, right: 14, left: -16, bottom: 0 }}>
              <defs>
                <linearGradient id="purpleTrend" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EEF2F6" />
              <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <YAxis domain={[40, 'auto']} tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone"
                dataKey="value"
                stroke="#6D28D9"
                strokeWidth={2.5}
                fill="url(#purpleTrend)"
                dot={{ r: 4, fill: '#6D28D9', stroke: '#fff', strokeWidth: 2 }}
                activeDot={{ r: 6 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
