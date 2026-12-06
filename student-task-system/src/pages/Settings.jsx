import { useState } from 'react';
import { supabase } from '../supabase';
import Icon from '../components/Icon';
import PriorityPicker from '../components/PriorityPicker';
import { useTheme } from '../utils/theme';
import { DEFAULT_SETTINGS } from '../utils/settings';
import { SORT_LABELS } from '../utils/tasks';

function Toggle({ checked, onChange, label, description }) {
  return (
    <label className="setting-row">
      <span className="setting-text">
        <strong>{label}</strong>
        <small>{description}</small>
      </span>
      <span className="switch">
        <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="switch-track" aria-hidden="true" />
      </span>
    </label>
  );
}

function Row({ label, description, children }) {
  return (
    <div className="setting-row">
      <span className="setting-text">
        <strong>{label}</strong>
        <small>{description}</small>
      </span>
      {children}
    </div>
  );
}

export default function Settings({ user, settings, onChange, completedCount, onClearCompleted, notify, onLogout }) {
  const { pref, setPref } = useTheme();
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });
  const [pwBusy, setPwBusy] = useState(false);
  const [pwError, setPwError] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);

  const setSetting = (key) => (value) => onChange({ ...settings, [key]: value });
  const setPwField = (key) => (e) => setPw((p) => ({ ...p, [key]: e.target.value }));
  const isDefault = Object.keys(DEFAULT_SETTINGS).every((k) => settings[k] === DEFAULT_SETTINGS[k]);

  async function changePassword(e) {
    e.preventDefault();
    setPwError('');
    if (pw.next.length < 6) return setPwError('New password must be at least 6 characters.');
    if (pw.next !== pw.confirm) return setPwError('The new passwords do not match.');
    if (pw.next === pw.current) return setPwError('Choose a password different from your current one.');
    setPwBusy(true);
    try {
      // Check the current password first (like re-authenticating).
      const { error: signInError } = await supabase.auth.signInWithPassword({ email: user.email, password: pw.current });
      if (signInError) throw new Error('Your current password is incorrect.');
      const { error } = await supabase.auth.updateUser({ password: pw.next });
      if (error) {
        throw new Error(
          error.code === 'weak_password'
            ? 'New password must be at least 6 characters.'
            : error.code?.includes('rate_limit')
              ? 'Too many attempts. Please wait a moment and try again.'
              : 'Unable to change your password. Please try again.',
        );
      }
      setPw({ current: '', next: '', confirm: '' });
      notify('Password updated');
    } catch (err) {
      setPwError(err.message);
    } finally {
      setPwBusy(false);
    }
  }

  return (
    <div className="settings-page">
      <section className="card panel">
        <div className="panel-head">
          <h2>
            <Icon name="sun" /> Appearance
          </h2>
        </div>
        <Row label="Theme" description="Choose light or dark. “System” follows your device.">
          <div className="segmented" role="radiogroup" aria-label="Theme">
            {[
              ['light', 'Light', 'sun'],
              ['dark', 'Dark', 'moon'],
              ['system', 'System', 'monitor'],
            ].map(([value, label, icon]) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={pref === value}
                className={pref === value ? 'selected' : ''}
                onClick={() => setPref(value)}
              >
                <Icon name={icon} /> {label}
              </button>
            ))}
          </div>
        </Row>
      </section>

      <section className="card panel">
        <div className="panel-head">
          <h2>
            <Icon name="list" /> Task preferences
          </h2>
          <button type="button" className="link-btn" onClick={() => onChange({ ...DEFAULT_SETTINGS })} disabled={isDefault}>
            Reset to default
          </button>
        </div>
        <p className="muted small settings-note">Saved automatically on this device.</p>
        <Row label="Default sort" description="How the All and Completed lists are ordered.">
          <label className="sort-select">
            <Icon name="sort" />
            <select value={settings.defaultSort} onChange={(e) => setSetting('defaultSort')(e.target.value)} aria-label="Default sort">
              {Object.entries(SORT_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </Row>
        <Row label="Default priority" description="Used for new tasks.">
          <PriorityPicker value={settings.defaultPriority} onChange={setSetting('defaultPriority')} compact />
        </Row>
        <Row label="Default due date" description="Pre-filled when you add a task.">
          <div className="segmented" role="radiogroup" aria-label="Default due date">
            {[
              ['none', 'None'],
              ['today', 'Today'],
              ['tomorrow', 'Tomorrow'],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={settings.defaultDue === value}
                className={settings.defaultDue === value ? 'selected' : ''}
                onClick={() => setSetting('defaultDue')(value)}
              >
                {label}
              </button>
            ))}
          </div>
        </Row>
        <Toggle
          checked={settings.showCompleted}
          onChange={setSetting('showCompleted')}
          label="Show completed tasks in “All”"
          description="Turn off to keep the All list focused on what's left."
        />
        <Toggle
          checked={settings.confirmDelete}
          onChange={setSetting('confirmDelete')}
          label="Confirm before deleting"
          description="Ask “Delete? Yes / No” before a task is removed."
        />
      </section>

      <form className="card panel" onSubmit={changePassword}>
        <div className="panel-head">
          <h2>
            <Icon name="lock" /> Change password
          </h2>
        </div>
        <label className="field">
          Current password
          <input type="password" autoComplete="current-password" value={pw.current} onChange={setPwField('current')} required />
        </label>
        <div className="field-row">
          <label className="field">
            New password
            <input
              type="password"
              autoComplete="new-password"
              value={pw.next}
              onChange={setPwField('next')}
              placeholder="At least 6 characters"
              required
            />
          </label>
          <label className="field">
            Confirm new password
            <input type="password" autoComplete="new-password" value={pw.confirm} onChange={setPwField('confirm')} required />
          </label>
        </div>
        {pwError && (
          <p className="error-message" role="alert">
            {pwError}
          </p>
        )}
        <div className="form-actions">
          <button type="submit" className="btn-secondary" disabled={pwBusy}>
            {pwBusy ? 'Updating...' : 'Update password'}
          </button>
        </div>
      </form>

      <section className="card panel">
        <div className="panel-head">
          <h2>
            <Icon name="trash" /> Data
          </h2>
        </div>
        <Row
          label="Clear completed tasks"
          description={
            completedCount
              ? `Permanently delete ${completedCount} completed task${completedCount === 1 ? '' : 's'}.`
              : 'You have no completed tasks.'
          }
        >
          {confirmClear ? (
            <div className="confirm">
              <span>Delete {completedCount}?</span>
              <button
                type="button"
                className="mini danger"
                disabled={clearing}
                onClick={async () => {
                  setClearing(true);
                  await onClearCompleted();
                  setClearing(false);
                  setConfirmClear(false);
                }}
              >
                {clearing ? '...' : 'Yes'}
              </button>
              <button type="button" className="mini" onClick={() => setConfirmClear(false)} disabled={clearing}>
                No
              </button>
            </div>
          ) : (
            <button type="button" className="btn-outline danger" onClick={() => setConfirmClear(true)} disabled={!completedCount}>
              Clear
            </button>
          )}
        </Row>
      </section>

      <section className="card panel account-panel">
        <div>
          <h2>Log out</h2>
          <p className="muted small">Signed in as {user.email}</p>
        </div>
        <button type="button" className="btn-outline" onClick={onLogout}>
          <Icon name="logout" /> Log out
        </button>
      </section>
    </div>
  );
}
