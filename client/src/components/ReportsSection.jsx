import { formatRange, getGlucoseTone, getTodayDate } from '../utils/dateHelpers';

// Reusable card for Daily, Month-to-date, and Previous Month summaries
function ReportCard({ title, report, showSlotList = false }) {
  const rangeText = formatRange(report?.startDate, report?.endDate);
  const hasData = report && report.count > 0;

  return (
    <div className="card stack" style={{ gap: '0.75rem' }}>
      <div>
        <h3 style={{ fontSize: '1rem' }}>{title}</h3>
        <p className="muted">{rangeText}</p>
      </div>

      {!hasData ? (
        <div className="empty-state">No readings recorded for this period.</div>
      ) : (
        <>
          <div className="stats-grid">
            <div className="stat-box">
              <span className="stat-label">Highest</span>
              <strong className="stat-value">{report.highest} mg/dl</strong>
            </div>
            <div className="stat-box">
              <span className="stat-label">Lowest</span>
              <strong className="stat-value">{report.lowest} mg/dl</strong>
            </div>
            <div className="stat-box">
              <span className="stat-label">Average</span>
              <strong className="stat-value">{Number(report.average).toFixed(1)} mg/dl</strong>
            </div>
            <div className="stat-box">
              <span className="stat-label">Readings</span>
              <strong className="stat-value">{report.count}</strong>
            </div>
          </div>

          {showSlotList && report.readings?.length > 0 && (
            <ul className="slot-list">
              {report.readings.map((item) => {
                const tone = getGlucoseTone(item.value);
                return (
                  <li key={item.id} className="slot-item">
                    <span>{item.slot}</span>
                    <span>
                      <strong>{item.value}</strong> mg/dl{' '}
                      <span className={`badge ${tone.className}`}>{tone.label}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

export default function ReportsSection({ selectedDate, onDateChange, reports, loading }) {
  return (
    <section className="stack" style={{ gap: '0.9rem' }}>
      <div className="card section-head" style={{ marginBottom: 0 }}>
        <div>
          <h2 style={{ fontSize: '1.15rem' }}>Glucose Reports</h2>
          <p className="muted">Pick any date to view Daily, Month-to-date, and Last Month stats</p>
        </div>

        <label className="date-picker">
          <span className="muted">Report Date</span>
          <input
            type="date"
            value={selectedDate}
            max={getTodayDate()}
            onChange={(e) => e.target.value && onDateChange(e.target.value)}
          />
        </label>
      </div>

      {loading || !reports ? (
        <div className="card muted">Loading reports...</div>
      ) : (
        <div className="reports-grid">
          <ReportCard title="Daily Report" report={reports.daily} showSlotList />
          <ReportCard title="Month-to-Date" report={reports.monthToDate} />
          <ReportCard title="Previous Month" report={reports.previousMonth} />
        </div>
      )}
    </section>
  );
}

