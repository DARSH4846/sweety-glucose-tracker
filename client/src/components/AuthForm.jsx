import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import BrandLogo from './BrandLogo';
import { LockIcon, MailIcon, UserIcon } from './Icons';

export default function AuthForm() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPass, setShowPass] = useState(false);
  const [infoMsg, setInfoMsg] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isRegister = mode === 'register';

  function switchMode(nextMode) {
    setMode(nextMode);
    setError('');
    setInfoMsg('');
  }

  function fillDemo() {
    setMode('login');
    setEmail('demo@sweety.app');
    setPassword('DemoPassword123!');
    setError('');
    setInfoMsg('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setInfoMsg('');

    if (isRegister && !name.trim()) return setError('Please enter your name.');
    if (!email.trim()) return setError('Please enter your email.');
    if (password.length < 6) return setError('Password must be at least 6 characters.');

    setSubmitting(true);
    try {
      if (isRegister) {
        await register({ name: name.trim(), email: email.trim(), password });
      } else {
        await login({ email: email.trim(), password }, rememberMe);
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
        <div className="auth-logo-center">
          <BrandLogo size={44} />
        </div>

        <h1 className="auth-title">{isRegister ? 'Create Account' : 'Welcome Back'}</h1>
        <p className="muted" style={{ textAlign: 'center', marginBottom: '1.35rem' }}>
          {isRegister
            ? 'Start tracking your health today'
            : 'Log in to track your glucose levels'}
        </p>

        <form onSubmit={handleSubmit} className="stack" noValidate>
          {isRegister && (
            <div className="boxed-field">
              <span className="boxed-icon"><UserIcon size={18} /></span>
              <div className="boxed-inner">
                <label htmlFor="auth-name">Full Name</label>
                <input
                  id="auth-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Sweety Kumar"
                />
              </div>
            </div>
          )}

          <div className="boxed-field">
            <span className="boxed-icon"><MailIcon size={18} /></span>
            <div className="boxed-inner">
              <label htmlFor="auth-email">Email</label>
              <input
                id="auth-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="sweety@example.com"
              />
            </div>
          </div>

          <div className="boxed-field">
            <span className="boxed-icon"><LockIcon size={18} /></span>
            <div className="boxed-inner">
              <label htmlFor="auth-password">Password</label>
              <div className="input-wrap">
                <input
                  id="auth-password"
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••"
                />
                <button
                  type="button"
                  className="eye-btn"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label="Toggle password visibility"
                >
                  {showPass ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>
          </div>

          {!isRegister && (
            <div className="auth-options-row">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span>Remember me</span>
              </label>

              <button
                type="button"
                className="link-btn"
                onClick={() => setInfoMsg('You can change your password anytime from Profile once logged in, or create a new account.')}
              >
                Forgot password?
              </button>
            </div>
          )}

          {error && (
            <p className="error-msg" role="alert">
              {error}
            </p>
          )}
          {infoMsg && <p className="info-msg">{infoMsg}</p>}

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Please wait...' : isRegister ? 'Sign Up' : 'Log In'}
          </button>

          {!isRegister && (
            <button type="button" className="btn btn-ghost" onClick={fillDemo}>
              Use demo account (demo@sweety.app)
            </button>
          )}
        </form>

        <p className="auth-switch muted">
          {isRegister ? 'Already have an account? ' : "Don't have an account? "}
          <button
            type="button"
            className="link-btn"
            onClick={() => switchMode(isRegister ? 'login' : 'register')}
          >
            {isRegister ? 'Log In' : 'Sign Up'}
          </button>
        </p>
      </div>
    </div>
  );
}
