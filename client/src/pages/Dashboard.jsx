import { useCallback, useEffect, useState } from 'react';
import { readingsApi, reportsApi } from '../api/client';
import ReadingForm from '../components/ReadingForm';
import ReadingsList from '../components/ReadingsList';
import ReportsSection from '../components/ReportsSection';
import { getTodayDate } from '../utils/dateHelpers';

export default function Dashboard() {
  const [selectedDate, setSelectedDate] = useState(getTodayDate());
  const [readings, setReadings] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 0 });
  const [reports, setReports] = useState(null);
  const [editingReading, setEditingReading] = useState(null);
  const [loadingReadings, setLoadingReadings] = useState(true);
  const [loadingReports, setLoadingReports] = useState(true);
  const [error, setError] = useState('');

  const loadReadings = useCallback(async (page = 1) => {
    setError('');
    try {
      const data = await readingsApi.list({ page, limit: 10 });
      setReadings(data.readings);
      setPagination(data.pagination);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingReadings(false);
    }
  }, []);

  const loadReports = useCallback(async (date) => {
    setLoadingReports(true);
    try {
      const data = await reportsApi.getByDate(date);
      setReports(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingReports(false);
    }
  }, []);

  useEffect(() => {
    loadReadings(1);
  }, [loadReadings]);

  useEffect(() => {
    loadReports(selectedDate);
  }, [selectedDate, loadReports]);

  async function handleSaved(savedDate) {
    setEditingReading(null);
    setSelectedDate(savedDate);
    await Promise.all([loadReadings(1), loadReports(savedDate)]);
  }

  async function handleDelete(id) {
    try {
      await readingsApi.remove(id);
      if (editingReading?.id === id) setEditingReading(null);
      await Promise.all([loadReadings(pagination.page), loadReports(selectedDate)]);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="stack" style={{ gap: '1.25rem' }}>
      {error && (
        <p className="error-msg" role="alert">
          {error}
        </p>
      )}

      <ReportsSection
        selectedDate={selectedDate}
        onDateChange={setSelectedDate}
        reports={reports}
        loading={loadingReports}
      />

      {loadingReadings ? (
        <div className="card muted">Loading readings...</div>
      ) : (
        <div className="grid-2">
          <ReadingForm
            selectedDate={selectedDate}
            editingReading={editingReading}
            onCancelEdit={() => setEditingReading(null)}
            onSaved={handleSaved}
          />
          <ReadingsList
            readings={readings}
            pagination={pagination}
            onEdit={setEditingReading}
            onDelete={handleDelete}
            onPageChange={loadReadings}
          />
        </div>
      )}
    </div>
  );
}
