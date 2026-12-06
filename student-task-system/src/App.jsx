import { useEffect, useState } from 'react';
import { isConfigured, supabase } from './supabase';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';

function Loading({ text = 'Loading...' }) {
  return (
    <div className="app-loading" role="status">
      <img src="/icon-192.png" alt="" className="loading-icon" />
      <div className="brand">
        Study<span>Space</span>
      </div>
      <span className="spinner" aria-hidden="true" />
      <p>{text}</p>
    </div>
  );
}

// Chooses the Login page or the app from the Supabase auth state.
export default function App() {
  const [session, setSession] = useState(undefined); // undefined = still checking
  const [recovery, setRecovery] = useState(false);

  useEffect(() => {
    if (!isConfigured) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === 'PASSWORD_RECOVERY') setRecovery(true); // opened the reset-password email link
      setSession(s);
    });
    return () => subscription.unsubscribe();
  }, []);

  if (!isConfigured) return <Loading text="Supabase is not configured. Add your keys to .env and restart." />;
  if (session === undefined) return <Loading />;
  if (recovery && session) return <Login recovery onRecovered={() => setRecovery(false)} />;
  if (!session) return <Login />;
  return <Dashboard key={session.user.id} user={session.user} />;
}
