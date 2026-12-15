import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function AuthForm() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isRegister = mode === 'register';

  function switchMode(nextMode) {
    setMode(nextMode);
    setError('');
  }

  function fillDemo() {
    setMode('login');
    setEmail('demo@sweety.app');
    setPassword('DemoPassword123!');
    setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (isRegister && !name.trim()) {
      return setError('Please enter your name.');
    }
    if (!email.trim()) {
      return setError('Please enter your email.');
    }
    if (password.length < 6) {
      return setError('Password must be at least 6 characters.');
    }

    setSubmitting(true);
    try {
      if (isRegister) {
        await register({ name: name.trim(), email: email.trim(), password });
      } else {
        await login({ email: email.trim(), password });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-shell">
      <div className="card auth-card">
        <div className="brand">
          <span className="brand-dot" />
          <h1>Sweety</h1>
        </div>
        <p className="muted">Daily Blood Glucose Tracker</p>

        <div className="tabs">
          <button
            type="button"
            className={!isRegister ? 'tab active' : 'tab'}
            onClick={() => switchMode('login')}
          >
            Log in
          </button>
          <button
            type="button"
            className={isRegister ? 'tab active' : 'tab'}
            onClick={() => switchMode('register')}
          >
            Sign up
          </button>
        </div>

        <form onSubmit={handleSubmit} className="stack">
          {isRegister && (
            <label className="field">
              <span>Name</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Darshan"
              />
            </label>
          )}

          <label className="field">
            <span>Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </label>

          <label className="field">
            <span>Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
            />
          </label>

          {error && <p className="error-msg" role="alert">{error}</p>}

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Please wait...' : isRegister ? 'Create account' : 'Log in'}
          </button>

          {!isRegister && (
            <button type="button" className="btn btn-ghost" onClick={fillDemo}>
              Use demo account (demo@sweety.app)
            </button>
          )}
        </form>
      </div>
    </div>
  );
}

