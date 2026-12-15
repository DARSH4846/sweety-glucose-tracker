import { formatDisplayDate, getGlucoseTone } from '../utils/dateHelpers';

export default function ReadingsList({
  readings,
  pagination,
  onEdit,
  onDelete,
  onPageChange,
}) {
  return (
    <section className="card">
      <div className="section-head">
        <div>
          <h2 style={{ fontSize: '1.1rem' }}>Reading History</h2>
          <p className="muted">
            {pagination.total} {pagination.total === 1 ? 'reading' : 'readings'} recorded
          </p>
        </div>
      </div>

      {readings.length === 0 ? (
        <div className="empty-state">
          No readings logged yet. Add your first blood glucose reading using the form.
        </div>
      ) : (
        <>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Time Slot</th>
                  <th>Glucose</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {readings.map((item) => {
                  const tone = getGlucoseTone(item.value);
                  return (
                    <tr key={item.id}>
                      <td>{formatDisplayDate(item.date)}</td>
                      <td>{item.slot}</td>
                      <td>
                        <strong>{item.value}</strong> mg/dl{' '}
                        <span className={`badge ${tone.className}`}>{tone.label}</span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div className="row-actions" style={{ justifyContent: 'flex-end' }}>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => onEdit(item)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => onDelete(item.id)}
                          >
                            Delete
                          </button>
                        </div>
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

