import { useState } from 'react';
import { supabase } from '../supabase';
import Icon from '../components/Icon';
import ThemeButton from '../components/ThemeButton';

function friendlyError(error, fallback) {
  const code = error?.code || '';
  const msg = (error?.message || '').toLowerCase();
  if (code === 'invalid_credentials' || msg.includes('invalid login credentials')) return 'Incorrect email or password.';
  if (code === 'user_already_exists' || msg.includes('already registered'))
    return 'An account with this email already exists. Try signing in.';
  if (code === 'email_not_confirmed' || msg.includes('not confirmed'))
    return 'Please confirm your email first. Check your inbox for the link.';
  if (code === 'weak_password' || msg.includes('password should be')) return 'Password must be at least 6 characters.';
  if (code === 'email_address_invalid' || msg.includes('invalid format') || msg.includes('is invalid'))
    return 'Please enter a valid email address.';
  if (code === 'same_password') return 'Choose a password different from your current one.';
  if (code.includes('rate_limit') || msg.includes('rate limit')) return 'Too many attempts. Please wait a moment and try again.';
  if (msg.includes('failed to fetch')) return 'No internet connection. Please check your network.';
  return fallback;
}

const validEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

function PasswordField({ id, label, value, onChange, autoComplete, extra = null, placeholder = 'At least 6 characters' }) {
  const [show, setShow] = useState(false);
  return (
    <div className="field">
      <span className="field-label-row">
        <label htmlFor={id}>{label}</label>
        {extra}
      </span>
      <span className="input-icon">
        <Icon name="lock" />
        <input
          id={id}
          type={show ? 'text' : 'password'}
          autoComplete={autoComplete}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required
        />
        <button
          type="button"
          className="reveal-btn"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? 'Hide password' : 'Show password'}
          aria-pressed={show}
        >
          <Icon name={show ? 'eyeOff' : 'eye'} />
        </button>
      </span>
    </div>
  );
}

export default function Login({ recovery = false, onRecovered }) {
  const [mode, setMode] = useState('signin'); // signin | register
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  const reset = () => {
    setError('');
    setInfo('');
  };

  async function signIn(e) {
    e.preventDefault();
    reset();
    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
    } catch (err) {
      setError(friendlyError(err, 'Unable to sign in. Please try again.'));
    } finally {
      setBusy(false);
    }
  }

  const switchMode = (next) => {
    reset();
    setMode(next);
    setPassword('');
    setConfirm('');
  };

  async function createAccount(e) {
    e.preventDefault();
    reset();
    if (!name.trim()) return setError('Please enter your name.');
    if (!email.trim()) return setError('Please enter your email address.');
    if (!validEmail(email.trim())) return setError('Please enter a valid email address.');
    if (password.length < 6) return setError('Password must be at least 6 characters.');
    if (password !== confirm) return setError('The passwords do not match.');
    setBusy(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        // Saved as the profile's display name by the on_auth_user_created trigger.
        options: { data: { display_name: name.trim().slice(0, 50) }, emailRedirectTo: window.location.origin },
      });
      if (error) throw error;
      // With "Confirm email" ON, an existing address comes back with no identities.
      if (data.user && data.user.identities?.length === 0) throw { code: 'user_already_exists' };
      if (!data.session) setInfo('Account created! Check your email and click the confirmation link, then sign in.');
    } catch (err) {
      setError(friendlyError(err, 'Unable to create your account. Please try again.'));
    } finally {
      setBusy(false);
    }
  }

  async function forgotPassword() {
    reset();
    if (!email.trim()) return setError('Enter your email address first, then click “Forgot password?”.');
    if (!validEmail(email.trim())) return setError('Please enter a valid email address.');
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: window.location.origin });
    setBusy(false);
    if (error && error.code?.includes('rate_limit')) return setError(friendlyError(error));
    setInfo(`If an account exists for ${email.trim()}, a password reset link has been sent.`);
  }

  async function saveNewPassword(e) {
    e.preventDefault();
    reset();
    if (password.length < 6) return setError('Password must be at least 6 characters.');
    if (password !== confirm) return setError('The new passwords do not match.');
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) return setError(friendlyError(error, 'Unable to change your password. Please try again.'));
    onRecovered?.();
  }

  return (
    <main className="auth-shell">
      <section className="auth-card">
        <div className="auth-side">
          <div className="brand-row">
            <img src="/icon-192.png" alt="" className="brand-icon lg" />
            <div className="brand">
              Study<span>Space</span>
            </div>
          </div>
          <div>
            <h2>Organise your semester, one task at a time.</h2>
            <ul className="auth-features">
              <li>
                <Icon name="calendar" /> Due dates with today, upcoming and overdue views
              </li>
              <li>
                <Icon name="flag" /> Priorities and subjects to stay focused
              </li>
              <li>
                <Icon name="check" /> Real-time progress across all your devices
              </li>
            </ul>
          </div>
          <div className="auth-dots" aria-hidden="true">
            <span className="dot pink" />
            <span className="dot blue" />
            <span className="dot purple" />
            <span className="dot orange" />
          </div>
        </div>

        <div className="auth-form-wrap">
          <ThemeButton className="auth-theme" />

          {recovery ? (
            <>
              <h1>Choose a new password</h1>
              <p className="muted">Enter a new password for your account.</p>
              <form className="auth-form" onSubmit={saveNewPassword}>
                <PasswordField id="new-password" label="New password" value={password} onChange={setPassword} autoComplete="new-password" />
                <PasswordField id="confirm-password" label="Confirm new password" value={confirm} onChange={setConfirm} autoComplete="new-password" />
                <div className="auth-actions">
                  <button type="submit" className="btn-primary" disabled={busy}>
                    {busy ? 'Please wait...' : 'Save new password'}
                  </button>
                </div>
                {error && <p className="error-message" role="alert">{error}</p>}
              </form>
            </>
          ) : mode === 'register' ? (
            <>
              <h1>Create account</h1>
              <p className="muted">Join StudySpace and start planning your tasks.</p>
              <form className="auth-form" onSubmit={createAccount} noValidate>
                <label className="field">
                  Full name
                  <span className="input-icon">
                    <Icon name="user" />
                    <input
                      autoComplete="name"
                      placeholder="e.g. Nur Aisyah"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      maxLength={50}
                      required
                    />
                  </span>
                </label>
                <label className="field">
                  Email address
                  <span className="input-icon">
                    <Icon name="mail" />
                    <input
                      type="email"
                      autoComplete="email"
                      placeholder="you@school.edu"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </span>
                </label>
                <PasswordField id="reg-password" label="Create password" value={password} onChange={setPassword} autoComplete="new-password" />
                <PasswordField id="reg-confirm" label="Confirm password" value={confirm} onChange={setConfirm} autoComplete="new-password" placeholder="Re-enter your password" />
                <div className="auth-actions">
                  <button type="submit" className="btn-primary" disabled={busy}>
                    {busy ? 'Please wait...' : 'Create account'}
                  </button>
                </div>
                {error && <p className="error-message" role="alert">{error}</p>}
                {info && <p className="info-message" role="status">{info}</p>}
                <p className="hint">
                  Already have an account?{' '}
                  <button type="button" className="link-btn" onClick={() => switchMode('signin')}>
                    Sign in
                  </button>
                </p>
              </form>
            </>
          ) : (
            <>
              <h1>Welcome back</h1>
              <p className="muted">Sign in to continue to your tasks.</p>
              <form className="auth-form" onSubmit={signIn}>
                <label className="field">
                  Email address
                  <span className="input-icon">
                    <Icon name="mail" />
                    <input
                      type="email"
                      autoComplete="email"
                      placeholder="you@school.edu"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </span>
                </label>
                <PasswordField
                  id="password"
                  label="Password"
                  value={password}
                  onChange={setPassword}
                  autoComplete="current-password"
                  extra={
                    <button type="button" className="link-btn" onClick={forgotPassword} disabled={busy}>
                      Forgot password?
                    </button>
                  }
                />
                <div className="auth-actions">
                  <button type="submit" className="btn-primary" disabled={busy}>
                    {busy ? 'Please wait...' : 'Sign in'}
                  </button>
                </div>
                {error && <p className="error-message" role="alert">{error}</p>}
                {info && <p className="info-message" role="status">{info}</p>}
                <p className="hint">
                  Don&apos;t have an account?{' '}
                  <button type="button" className="link-btn" onClick={() => switchMode('register')}>
                    Register here
                  </button>
                </p>
              </form>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
