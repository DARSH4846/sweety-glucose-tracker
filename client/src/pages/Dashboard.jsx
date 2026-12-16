import { useCallback, useEffect, useState } from 'react';
import { readingsApi, reportsApi } from '../api/client';
import ReadingForm from '../components/ReadingForm';
import ReadingsList from '../components/ReadingsList';
import ReportsSection from '../components/ReportsSection';
import GlucoseCharts from '../components/GlucoseCharts';
import DailyCheckpoints from '../components/DailyCheckpoints';
import GlucoseGuideCard from '../components/GlucoseGuideCard';
import ProfileView from '../components/ProfileView';
import {
  ArrowDownIcon,
  ArrowUpRightIcon,
  DropletFillIcon,
  SigmaIcon,
} from '../components/Icons';
import { SLOTS, getTodayDate } from '../utils/dateHelpers';

export default function Dashboard({ user, activeTab, onNavigate }) {
  const [selectedDate, setSelectedDate] = useState(getTodayDate());
  const [filters, setFilters] = useState({ fromDate: '', toDate: '', slotFilter: '' });
  const [selectedSlot, setSelectedSlot] = useState(SLOTS[0]);
  const [readings, setReadings] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 0 });
  const [reports, setReports] = useState(null);
  const [editingReading, setEditingReading] = useState(null);
  const [loadingReadings, setLoadingReadings] = useState(true);
  const [loadingReports, setLoadingReports] = useState(true);
  const [error, setError] = useState('');

  const loadReadings = useCallback(async (page = 1, activeFilters = filters) => {
    const { fromDate, toDate, slotFilter } = activeFilters;
    if (fromDate && toDate && fromDate > toDate) return;

    setError('');
    try {
      const data = await readingsApi.list({
        page,
        limit: 10,
        from: fromDate || undefined,
        to: toDate || undefined,
        slot: slotFilter || undefined,
      });
      setReadings(data.readings);
      setPagination(data.pagination);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingReadings(false);
    }
  }, [filters]);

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
    loadReadings(1, filters);
  }, [filters, loadReadings]);

  useEffect(() => {
    loadReports(selectedDate);
  }, [selectedDate, loadReports]);

  async function handleSaved(savedDate) {
    setEditingReading(null);
    setSelectedDate(savedDate);
    await Promise.all([loadReadings(1, filters), loadReports(savedDate)]);
    if (activeTab === 'add') {
      onNavigate('dashboard');
    }
  }

  async function handleDelete(id) {
    try {
      await readingsApi.remove(id);
      if (editingReading?.id === id) setEditingReading(null);
      await Promise.all([loadReadings(pagination.page, filters), loadReports(selectedDate)]);
    } catch (err) {
      setError(err.message);
    }
  }

  function handleEdit(item) {
    setEditingReading(item);
    onNavigate('add');
  }

  function handlePickSlot(slot) {
    setEditingReading(null);
    setSelectedSlot(slot);
    onNavigate('add');
  }

  const daily = reports?.daily;

  return (
    <div className="stack" style={{ gap: '1.25rem' }}>
      {error && (
        <p className="error-msg" role="alert">
          {error}
        </p>
      )}

      {activeTab === 'dashboard' && (
        <>
          <section className="kpi-grid">
            <div className="kpi-card kpi-purple">
              <span className="kpi-icon purple"><DropletFillIcon size={20} /></span>
              <strong className="kpi-val">{daily ? daily.count : 0}</strong>
              <span className="kpi-label">Today&apos;s Readings</span>
            </div>
            <div className="kpi-card kpi-green">
              <span className="kpi-icon green"><ArrowUpRightIcon size={20} /></span>
              <strong className="kpi-val kpi-val-green">
                {daily?.highest != null ? (
                  <>
                    {daily.highest} <small>mg/dl</small>
                  </>
                ) : '—'}
              </strong>
              <span className="kpi-label">Highest (Today)</span>
            </div>
            <div className="kpi-card kpi-blue">
              <span className="kpi-icon blue"><ArrowDownIcon size={20} /></span>
              <strong className="kpi-val kpi-val-blue">
                {daily?.lowest != null ? (
                  <>
                    {daily.lowest} <small>mg/dl</small>
                  </>
                ) : '—'}
              </strong>
              <span className="kpi-label">Lowest (Today)</span>
            </div>
            <div className="kpi-card kpi-amber">
              <span className="kpi-icon amber"><SigmaIcon size={20} /></span>
              <strong className="kpi-val kpi-val-amber">
                {daily?.average != null ? (
                  <>
                    {Number(daily.average).toFixed(1)} <small>mg/dl</small>
                  </>
                ) : '—'}
              </strong>
              <span className="kpi-label">Average (Today)</span>
            </div>
          </section>

          <GlucoseCharts reports={reports} />

          <div className="charts-grid">
            <DailyCheckpoints
              selectedDate={selectedDate}
              dailyReport={daily}
              onPickSlot={handlePickSlot}
            />
            <GlucoseGuideCard monthReadings={reports?.monthToDate?.readings || []} />
          </div>
        </>
      )}

      {activeTab === 'add' && (
        <div className="grid-2-equal">
          <ReadingForm
            selectedDate={selectedDate}
            selectedSlot={selectedSlot}
            editingReading={editingReading}
            onCancelEdit={() => setEditingReading(null)}
            onSaved={handleSaved}
          />
          <DailyCheckpoints
            selectedDate={selectedDate}
            dailyReport={daily}
            onPickSlot={handlePickSlot}
          />
        </div>
      )}

      {activeTab === 'readings' && (
        loadingReadings ? (
          <div className="card muted">Loading readings...</div>
        ) : (
          <ReadingsList
            patientName={user.name}
            readings={readings}
            pagination={pagination}
            fromDate={filters.fromDate}
            toDate={filters.toDate}
            slotFilter={filters.slotFilter}
            onFilterChange={setFilters}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onPageChange={(p) => loadReadings(p, filters)}
            onAddNew={() => {
              setEditingReading(null);
              onNavigate('add');
            }}
          />
        )
      )}

      {activeTab === 'reports' && (
        <ReportsSection
          selectedDate={selectedDate}
          onDateChange={setSelectedDate}
          reports={reports}
          loading={loadingReports}
          onAddNew={() => {
            setEditingReading(null);
            onNavigate('add');
          }}
        />
      )}

      {activeTab === 'profile' && (
        <ProfileView user={user} totalReadings={pagination.total} reports={reports} />
      )}
    </div>
  );
}
