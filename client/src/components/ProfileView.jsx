import { useRef, useState } from 'react';
import { authApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { LockIcon, MailIcon, UserIcon } from './Icons';

function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'U';
}

// Resize any picked image to a small 256x256 square JPEG so upload stays fast
function resizeImageToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Please choose a valid image file.'));
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export default function ProfileView({ user, totalReadings, reports }) {
  const { setUser } = useAuth();
  const fileInputRef = useRef(null);

  const [editingProfile, setEditingProfile] = useState(false);
  const [nameInput, setNameInput] = useState(user.name);
  const [emailInput, setEmailInput] = useState(user.email);
  const [changingPass, setChangingPass] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function handlePhotoChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    setError('');
    setNotice('');
    setSaving(true);
    try {
      const avatarUrl = await resizeImageToDataUrl(file);
      const data = await authApi.updateProfile({ avatarUrl });
      setUser(data.user);
      setNotice('Profile photo updated.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
      e.target.value = '';
    }
  }

  async function handleSaveProfile(e) {
    e.preventDefault();
    if (!nameInput.trim()) return setError('Name cannot be empty.');
    if (!emailInput.trim()) return setError('Email cannot be empty.');
    setError('');
    setNotice('');
    setSaving(true);
    try {
      const data = await authApi.updateProfile({
        name: nameInput.trim(),
        email: emailInput.trim(),
      });
      setUser(data.user);
      setEditingProfile(false);
      setNotice('Profile updated.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleSavePassword(e) {
    e.preventDefault();
    if (!currentPassword || newPassword.length < 6) {
      return setError('Enter current password and a new password (6+ characters).');
    }
    setError('');
    setNotice('');
    setSaving(true);
    try {
      const data = await authApi.changePassword({ currentPassword, newPassword });
      setChangingPass(false);
      setCurrentPassword('');
      setNewPassword('');
      setNotice(data.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="stack" style={{ gap: '1.25rem' }}>
      <section className="card profile-exact-card">
        <div className="section-head" style={{ marginBottom: '1.25rem' }}>
          <div>
            <h2 className="section-title">My Profile</h2>
            <p className="muted">Manage your account details</p>
          </div>

          <button
            type="button"
            className="btn-outline-purple"
            onClick={() => {
              setNameInput(user.name);
              setEmailInput(user.email);
              setEditingProfile((v) => !v);
              setError('');
              setNotice('');
            }}
          >
            {editingProfile ? 'Cancel' : 'Edit Profile'}
          </button>
        </div>

        {error && <p className="error-msg" role="alert" style={{ marginBottom: '1rem' }}>{error}</p>}
        {notice && <p className="success-msg" style={{ marginBottom: '1rem' }}>{notice}</p>}

        <div className="profile-exact-body">
          {/* Left Avatar + Camera Upload Badge */}
          <div className="profile-photo-col">
            <div className="profile-avatar-wrap">
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt={user.name} className="profile-photo-img" />
              ) : (
                <div className="profile-avatar-xl">{getInitials(user.name)}</div>
              )}

              <button
                type="button"
                className="avatar-upload-badge"
                title="Upload profile photo"
                aria-label="Upload profile photo"
                disabled={saving}
                onClick={() => fileInputRef.current?.click()}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M4 8.5A2.5 2.5 0 0 1 6.5 6H8l1.5-2h5L16 6h1.5A2.5 2.5 0 0 1 20 8.5v9A2.5 2.5 0 0 1 17.5 20h-11A2.5 2.5 0 0 1 4 17.5v-9Z"
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                  <path d="M12 10v6M9 13h6" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                hidden
                onChange={handlePhotoChange}
              />
            </div>
            <span className="muted" style={{ fontSize: '0.78rem' }}>Add / change photo</span>
          </div>

          {/* Right Account Rows */}
          <div className="profile-rows-col">
            <form onSubmit={handleSaveProfile} className="stack" style={{ gap: '0.75rem' }}>
              <div className="profile-info-row">
                <div className="profile-row-left">
                  <UserIcon size={20} />
                  <div style={{ flex: 1 }}>
                    <div className="muted" style={{ fontSize: '0.78rem' }}>Full Name</div>
                    {editingProfile ? (
                      <input
                        type="text"
                        className="inline-input"
                        value={nameInput}
                        onChange={(e) => setNameInput(e.target.value)}
                      />
                    ) : (
                      <strong>{user.name}</strong>
                    )}
                  </div>
                </div>
              </div>

              <div className="profile-info-row">
                <div className="profile-row-left">
                  <MailIcon size={20} />
                  <div style={{ flex: 1 }}>
                    <div className="muted" style={{ fontSize: '0.78rem' }}>Email</div>
                    {editingProfile ? (
                      <input
                        type="email"
                        className="inline-input"
                        value={emailInput}
                        onChange={(e) => setEmailInput(e.target.value)}
                      />
                    ) : (
                      <strong>{user.email}</strong>
                    )}
                  </div>
                </div>
              </div>

              {editingProfile && (
                <div>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              )}
            </form>

            <div className="profile-info-row">
              <div className="profile-row-left">
                <LockIcon size={20} />
                <div>
                  <div className="muted" style={{ fontSize: '0.78rem' }}>Password</div>
                  <strong>••••••••••</strong>
                </div>
              </div>

              <button
                type="button"
                className="btn-outline-purple"
                onClick={() => {
                  setChangingPass((v) => !v);
                  setError('');
                  setNotice('');
                }}
              >
                {changingPass ? 'Close' : 'Change'}
              </button>
            </div>

            {changingPass && (
              <form onSubmit={handleSavePassword} className="password-box stack" style={{ gap: '0.65rem' }}>
                <input
                  type="password"
                  className="inline-input"
                  placeholder="Current password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
                <input
                  type="password"
                  className="inline-input"
                  placeholder="New password (min 6 characters)"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
                <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                  {saving ? 'Updating...' : 'Update Password'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      <section className="kpi-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
        <div className="kpi-card kpi-purple">
          <span className="kpi-label">Total Readings</span>
          <strong className="kpi-val">{totalReadings}</strong>
        </div>
        <div className="kpi-card kpi-green">
          <span className="kpi-label">This Month Avg</span>
          <strong className="kpi-val">
            {reports?.monthToDate?.average != null
              ? `${Number(reports.monthToDate.average).toFixed(1)} mg/dl`
              : '—'}
          </strong>
        </div>
        <div className="kpi-card kpi-blue">
          <span className="kpi-label">Previous Month Avg</span>
          <strong className="kpi-val">
            {reports?.previousMonth?.average != null
              ? `${Number(reports.previousMonth.average).toFixed(1)} mg/dl`
              : '—'}
          </strong>
        </div>
      </section>
    </div>
  );
}
