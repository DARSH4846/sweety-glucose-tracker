import { AuthProvider, useAuth } from './context/AuthContext';
import AuthForm from './components/AuthForm';

function AppShell() {
  const { user, loading, logout } = useAuth();

  if (loading) {
    return <div className="auth-shell muted">Loading your account...</div>;
  }

  if (!user) {
    return <AuthForm />;
  }

  return (
    <>
      <header className="topbar">
        <div className="brand">
          <span className="brand-dot" />
          <strong>Sweety</strong>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <span className="muted">Hi, {user.name}</span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={logout}>
            Log out
          </button>
        </div>
      </header>
      <main className="container">
        <div className="card">
          <h2>Welcome, {user.name}</h2>
          <p className="muted">Dashboard readings and reports are coming in the next step.</p>
        </div>
      </main>
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}

