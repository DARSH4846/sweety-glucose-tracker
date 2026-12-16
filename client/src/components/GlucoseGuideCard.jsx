const GUIDE_RANGES = [
  { label: 'Low', range: '< 70 mg/dl', badge: 'badge-low', note: 'Monitor & recheck' },
  { label: 'Normal', range: '70 – 140 mg/dl', badge: 'badge-normal', note: 'Target range' },
  { label: 'High', range: '> 140 mg/dl', badge: 'badge-high', note: 'Above target' },
];

export default function GlucoseGuideCard({ monthReadings = [] }) {
  const total = monthReadings.length;
  const lowCount = monthReadings.filter((r) => r.value < 70).length;
  const normalCount = monthReadings.filter((r) => r.value >= 70 && r.value <= 140).length;
  const highCount = monthReadings.filter((r) => r.value > 140).length;

  const inRangePct = total ? Math.round((normalCount / total) * 100) : 0;
  const lowPct = total ? Math.round((lowCount / total) * 100) : 0;
  const highPct = total ? Math.max(0, 100 - inRangePct - lowPct) : 0;

  return (
    <section className="card guide-card">
      <div className="guide-photo-wrap">
        <img
          src="/images/care-guide.jpg"
          alt="Daily blood glucose care"
          className="guide-photo"
        />
        <div className="guide-photo-overlay">
          <span className="pill-gold">TIME IN RANGE</span>
          <h3>{total ? `${inRangePct}% in target` : 'Start logging'}</h3>
          <p>{total ? `${normalCount} of ${total} month readings` : '70–140 mg/dl target'}</p>
        </div>
      </div>

      <div className="guide-body stack" style={{ gap: '0.75rem' }}>
        <div>
          <h3 style={{ fontSize: '1rem' }}>What do my readings mean?</h3>
          <p className="muted" style={{ fontSize: '0.82rem' }}>
            Quick reference guide (general patient tracking ranges)
          </p>
        </div>

        {total > 0 && (
          <div className="range-bar" title={`Normal ${inRangePct}% • Low ${lowPct}% • High ${highPct}%`}>
            <div style={{ width: `${lowPct}%`, background: '#F59E0B' }} />
            <div style={{ width: `${inRangePct}%`, background: '#16A34A' }} />
            <div style={{ width: `${highPct}%`, background: '#EF4444' }} />
          </div>
        )}

        <div className="guide-rows">
          {GUIDE_RANGES.map((item) => (
            <div key={item.label} className="guide-row">
              <div>
                <strong>{item.label}</strong>
                <div className="muted" style={{ fontSize: '0.78rem' }}>{item.note}</div>
              </div>
              <span className={`badge ${item.badge}`}>{item.range}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
