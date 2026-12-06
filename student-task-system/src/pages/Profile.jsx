import { useState } from 'react';
import Icon from '../components/Icon';
import Avatar from '../components/Avatar';
import { AVATAR_COLORS } from '../utils/constants';

export default function Profile({ user, profile, defaultName, stats, onSave }) {
  const saved = {
    displayName: profile?.display_name || defaultName,
    studentId: profile?.student_id || '',
    programme: profile?.programme || '',
    avatarColor: AVATAR_COLORS[profile?.avatar_color] ? profile.avatar_color : 'coral',
  };
  const [form, setForm] = useState(saved);
  const [busy, setBusy] = useState(false);
  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  const changed = Object.keys(saved).some((k) => form[k] !== saved[k]);
  const memberSince = user.created_at
    ? new Date(user.created_at).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
    : '—';

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.displayName.trim() || busy) return;
    setBusy(true);
    await onSave({
      displayName: form.displayName.trim(),
      studentId: form.studentId.trim(),
      programme: form.programme.trim(),
      avatarColor: form.avatarColor,
    });
    setBusy(false);
  }

  return (
    <div className="profile-page">
      <section className="card profile-hero">
        <div className="profile-hero-bg" aria-hidden="true" />
        <Avatar name={form.displayName} color={form.avatarColor} size="xl" />
        <h2>{form.displayName || defaultName}</h2>
        <p className="muted">{user.email}</p>
        {(form.programme || form.studentId) && (
          <p className="profile-meta">{[form.programme, form.studentId].filter(Boolean).join(' · ')}</p>
        )}
        <p className="profile-since">
          <Icon name="calendar" /> Member since {memberSince}
        </p>
        <div className="profile-stats">
          <div>
            <strong>{stats.total}</strong>
            <span>Tasks</span>
          </div>
          <div>
            <strong>{stats.completed}</strong>
            <span>Completed</span>
          </div>
          <div>
            <strong>{stats.rate}%</strong>
            <span>Done</span>
          </div>
        </div>
        {stats.overdue > 0 ? (
          <p className="profile-badge warn">
            <Icon name="alert" /> {stats.overdue} overdue task{stats.overdue === 1 ? '' : 's'}. You can do it!
          </p>
        ) : (
          stats.completed > 0 && (
            <p className="profile-badge">
              <Icon name="trophy" /> No overdue tasks. Great job!
            </p>
          )
        )}
      </section>

      <div className="profile-forms">
        <form className="card panel" onSubmit={handleSubmit}>
          <div className="panel-head">
            <h2>
              <Icon name="user" /> Personal details
            </h2>
          </div>
          <div className="field-row">
            <label className="field">
              Display name
              <input value={form.displayName} onChange={set('displayName')} maxLength={50} required />
            </label>
            <label className="field">
              Student ID
              <input
                value={form.studentId}
                onChange={set('studentId')}
                maxLength={20}
                placeholder="e.g. 223593"
                pattern="[A-Za-z0-9\-]*"
                title="Letters, numbers and dashes only"
              />
            </label>
          </div>
          <label className="field">
            Programme
            <input
              value={form.programme}
              onChange={set('programme')}
              maxLength={80}
              placeholder="e.g. Bachelor of Software Engineering"
            />
          </label>
          <label className="field">
            Email
            <input value={user.email} disabled />
          </label>
          <div className="field">
            Avatar colour
            <div className="swatches" role="radiogroup" aria-label="Avatar colour">
              {Object.entries(AVATAR_COLORS).map(([name, hex]) => (
                <button
                  key={name}
                  type="button"
                  role="radio"
                  aria-checked={form.avatarColor === name}
                  aria-label={name}
                  className={`swatch${form.avatarColor === name ? ' selected' : ''}`}
                  style={{ background: hex }}
                  onClick={() => setForm((f) => ({ ...f, avatarColor: name }))}
                />
              ))}
            </div>
          </div>
          <div className="form-actions">
            <button type="submit" className="btn-primary" disabled={!changed || busy || !form.displayName.trim()}>
              {busy ? 'Saving...' : 'Save profile'}
            </button>
          </div>
        </form>
        <p className="muted small profile-hint">
          <Icon name="lock" /> Password, preferences and log out are in <strong>Settings.</strong>
        </p>
      </div>
    </div>
  );
}
