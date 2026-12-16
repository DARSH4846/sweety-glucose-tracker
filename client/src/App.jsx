import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import AuthForm from './components/AuthForm';
import Sidebar from './components/Sidebar';
import { BellIcon } from './components/Icons';
import Dashboard from './pages/Dashboard';

const HEADER_META = {
  dashboard: { title: 'Dashboard', sub: 'Your glucose summary at a glance' },
  add: { title: 'Add Reading', sub: 'Record your blood glucose level' },
  readings: { title: 'Readings', sub: 'Your recorded glucose readings' },
  reports: { title: 'Reports', sub: 'Daily, Month-to-Date, and Previous Month insights' },
  profile: { title: 'My Profile', sub: 'Manage your account details' },
};

function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'U';
}

function AppShell() {
  const { user, loading, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');

  if (loading) {
    return (
      <div className="auth-shell muted">
        Loading your account...
      </div>
    );
  }

  if (!user) {
    return <AuthForm />;
  }

  const meta = HEADER_META[activeTab];

  return (
    <div className="app-layout">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onLogout={logout}
      />

      <div className="app-main">
        <header className="main-topbar">
          <div>
            <h1 className="page-title">{meta.title}</h1>
            <p className="muted" style={{ fontSize: '0.84rem' }}>{meta.sub}</p>
          </div>

          <div className="row-actions" style={{ gap: '0.75rem' }}>
            <button
              type="button"
              className="bell-btn"
              title="Log today's glucose readings"
              aria-label="Quick add reading"
              onClick={() => setActiveTab('add')}
            >
              <BellIcon size={20} />
              <span className="bell-dot" />
            </button>

            <button
              type="button"
              className="user-header-chip"
              onClick={() => setActiveTab('profile')}
            >
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt={user.name} className="avatar-sm-img" />
              ) : (
                <span className="avatar-sm">{getInitials(user.name)}</span>
              )}
              <strong>{user.name}</strong>
            </button>
          </div>
        </header>

        <main className="container">
          <Dashboard user={user} activeTab={activeTab} onNavigate={setActiveTab} />
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}
