import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { callFunction, supabase } from '../supabase';
import Icon from '../components/Icon';
import Avatar from '../components/Avatar';
import ThemeButton from '../components/ThemeButton';
import TaskModal from '../components/TaskModal';
import Home from './Home';
import Tasks from './Tasks';
import Profile from './Profile';
import Settings from './Settings';
import { loadSettings, saveSettings } from '../utils/settings';
import { computeStats, subjectStats } from '../utils/tasks';
import { todayStr } from '../utils/dates';

const PAGES = {
  dashboard: { title: 'Dashboard', icon: 'grid' },
  tasks: { title: 'Tasks', icon: 'list' },
  profile: { title: 'Profile', icon: 'user' },
  settings: { title: 'Settings', icon: 'gear' },
};

const logout = () => supabase.auth.signOut();

/** App shell: sidebar, top bar, mobile menu, real-time data and every Edge Function call. */
export default function Dashboard({ user }) {
  const uid = user.id;
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [settings, setSettings] = useState(() => loadSettings(uid));
  const [page, setPage] = useState('dashboard');
  const [tab, setTab] = useState('all');
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [editing, setEditing] = useState(null);
  const [toasts, setToasts] = useState([]);
  const [loadError, setLoadError] = useState('');
  const addInputRef = useRef(null);

  // ---------- READ: Row Level Security only returns this student's rows ----------
  const loadTasks = useCallback(async () => {
    const { data, error } = await supabase.from('tasks').select('*').eq('uid', uid);
    if (error) {
      console.error('Task load error:', error);
      setLoadError('Unable to load your tasks. Please refresh the page.');
    } else {
      setTasks(data);
      setLoadError('');
    }
    setLoading(false);
  }, [uid]);

  useEffect(() => {
    loadTasks();
    supabase
      .from('profiles')
      .select('*')
      .eq('id', uid)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error) console.error('Profile load error:', error);
        setProfile(data);
        setProfileLoaded(true);
      });

    // ---------- REAL TIME: Supabase pushes every change to tasks we are allowed to read ----------
    const channel = supabase
      .channel(`tasks-${uid}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tasks', filter: `uid=eq.${uid}` }, loadTasks)
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [uid, loadTasks]);

  // ---------- pop-up messages ----------
  const notify = useCallback((message, tone = 'success') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((t) => [...t.slice(-2), { id, message, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
  }, []);

  // Apply a function's result straight away; realtime confirms it a moment later.
  const upsertLocal = (task) => task && setTasks((list) => [task, ...list.filter((t) => t.id !== task.id)]);
  const removeLocal = (ids) => setTasks((list) => list.filter((t) => !ids.includes(t.id)));

  // ---------- WRITE: every change goes through an Edge Function ----------
  const call = useCallback(
    async (name, body, success, apply) => {
      try {
        const result = await callFunction(name, body);
        apply?.(result);
        if (success) notify(success);
        return true;
      } catch (err) {
        notify(err.message || 'Something went wrong. Please try again.', 'error');
        return false;
      }
    },
    [notify],
  );

  const actions = {
    addTask: (values) => call('create-task', values, 'Task added', (r) => upsertLocal(r.task)),
    updateTask: (taskId, values) => call('update-task', { taskId, ...values }, 'Task updated', (r) => upsertLocal(r.task)),
    toggleTask: (task) =>
      call(
        'toggle-task',
        { taskId: task.id },
        task.completed ? 'Moved back to your to-do list' : 'Nice work! Task completed 🎉',
        (r) => upsertLocal(r.task),
      ),
    deleteTask: (task) => call('delete-task', { taskId: task.id }, 'Task deleted', () => removeLocal([task.id])),
    editTask: (task) => setEditing(task),
  };

  const saveProfile = (values) => call('save-profile', values, 'Profile saved', (r) => setProfile(r.profile));

  const clearCompleted = async () => {
    const done = tasks.filter((t) => t.completed).map((t) => t.id);
    await call('clear-completed', {}, null, (r) => {
      removeLocal(done);
      notify(`Deleted ${r.deleted} completed task${r.deleted === 1 ? '' : 's'}`);
    });
  };

  const changeSettings = (next) => {
    setSettings(next);
    saveSettings(uid, next);
    notify('Settings saved');
  };

  const today = todayStr();
  const stats = useMemo(() => computeStats(tasks, today), [tasks, today]);
  const subjects = useMemo(() => subjectStats(tasks), [tasks]);
  const defaultName = user.email?.split('@')[0] || 'Student';
  const displayName = profile?.display_name || defaultName;
  const avatarColor = profile?.avatar_color || 'coral';

  const summary = {
    dashboard:
      stats.total === 0
        ? "Let's plan your first task."
        : stats.overdue > 0
          ? `You have ${stats.overdue} overdue task${stats.overdue === 1 ? '' : 's'} and ${stats.dueToday} due today.`
          : stats.dueToday > 0
            ? `You have ${stats.dueToday} task${stats.dueToday === 1 ? '' : 's'} due today. You've got this!`
            : stats.pending > 0
              ? `${stats.pending} task${stats.pending === 1 ? '' : 's'} in progress and nothing overdue. Nice!`
              : 'Everything is done. Fantastic work! 🎉',
    tasks: 'Add, organise and finish your tasks.',
    profile: 'Your details and progress.',
    settings: 'Preferences, password and account.',
  }[page];

  const go = (p) => {
    setPage(p);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const openTasks = (t, subject = '') => {
    setTab(t);
    setSubjectFilter(subject);
    go('tasks');
  };
  const onSearch = (value) => {
    setSearch(value);
    if (value && page !== 'tasks') setPage('tasks');
  };
  const focusAdd = () => {
    if (page === 'profile' || page === 'settings') setPage('dashboard');
    if (page === 'tasks' && tab === 'completed') setTab('all');
    setTimeout(() => {
      addInputRef.current?.focus();
      addInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  };

  const badges = { tasks: stats.pending };
  const pageProps = { tasks, stats, subjects, loading, settings, actions, addInputRef };

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="brand">
          Study<span>Space</span>
        </div>
        <nav className="side-nav" aria-label="Main">
          {Object.entries(PAGES).map(([key, p]) => (
            <button
              key={key}
              type="button"
              className={`side-link${page === key ? ' active' : ''}`}
              onClick={() => go(key)}
              aria-current={page === key ? 'page' : undefined}
            >
              <Icon name={p.icon} />
              <span>{p.title}</span>
              {badges[key] > 0 && <span className={`side-badge${stats.overdue > 0 ? ' alert' : ''}`}>{badges[key]}</span>}
            </button>
          ))}
        </nav>
        <button type="button" className="side-link logout" onClick={logout}>
          <Icon name="logout" />
          <span>Log out</span>
        </button>
      </aside>

      <main className="main">
        <div className="mobile-header">
          <div className="brand">
            Study<span>Space</span>
          </div>
          <div className="mobile-actions">
            <ThemeButton />
            <button type="button" className="avatar-btn" onClick={() => go('profile')} aria-label="Open profile">
              <Avatar name={displayName} color={avatarColor} size="sm" />
            </button>
          </div>
        </div>

        <header className="topbar">
          <div className="topbar-text">
            {page === 'dashboard' && <p className="welcome">Welcome back, {displayName} 👋</p>}
            <h1>{PAGES[page].title}</h1>
            <p className="summary">{summary}</p>
          </div>
          <div className="topbar-right">
            {(page === 'dashboard' || page === 'tasks') && (
              <label className="search">
                <Icon name="search" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => onSearch(e.target.value)}
                  placeholder="Search tasks"
                  aria-label="Search your tasks"
                />
              </label>
            )}
            <ThemeButton className="desktop-only" />
            <button
              type="button"
              className={`profile-chip${page === 'profile' ? ' active' : ''}`}
              onClick={() => go('profile')}
              aria-label="Open profile"
            >
              <Avatar name={displayName} color={avatarColor} size="sm" />
              <span className="profile-name">{displayName}</span>
            </button>
          </div>
        </header>

        {loadError && (
          <p className="error-message" role="alert">
            {loadError}
          </p>
        )}

        {page === 'dashboard' && <Home {...pageProps} openTasks={openTasks} />}
        {page === 'tasks' && (
          <Tasks
            key={settings.defaultSort}
            {...pageProps}
            tab={tab}
            setTab={setTab}
            search={search}
            setSearch={setSearch}
            subjectFilter={subjectFilter}
            setSubjectFilter={setSubjectFilter}
          />
        )}
        {page === 'profile' &&
          (profileLoaded ? (
            <Profile user={user} profile={profile} defaultName={defaultName} stats={stats} onSave={saveProfile} />
          ) : (
            <p className="loading-state" role="status">
              Loading your profile...
            </p>
          ))}
        {page === 'settings' && (
          <Settings
            user={user}
            settings={settings}
            onChange={changeSettings}
            completedCount={stats.completed}
            onClearCompleted={clearCompleted}
            notify={notify}
            onLogout={logout}
          />
        )}
      </main>

      <nav className="bottom-nav" aria-label="Mobile">
        <button type="button" className={page === 'dashboard' ? 'active' : ''} onClick={() => go('dashboard')}>
          <Icon name="grid" />
          <span>Dashboard</span>
        </button>
        <button type="button" className={page === 'tasks' ? 'active' : ''} onClick={() => go('tasks')}>
          <Icon name="list" />
          <span>Tasks</span>
          {stats.overdue + stats.dueToday > 0 && <i className={`nav-dot${stats.overdue ? ' alert' : ''}`} />}
        </button>
        <button type="button" className="bottom-add" onClick={focusAdd} aria-label="Add a task">
          <Icon name="plus" />
        </button>
        <button type="button" className={page === 'profile' ? 'active' : ''} onClick={() => go('profile')}>
          <Icon name="user" />
          <span>Profile</span>
        </button>
        <button type="button" className={page === 'settings' ? 'active' : ''} onClick={() => go('settings')}>
          <Icon name="gear" />
          <span>Settings</span>
        </button>
      </nav>

      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.tone}`} role={t.tone === 'error' ? 'alert' : 'status'}>
            <Icon name={t.tone === 'error' ? 'alert' : 'check'} />
            <span>{t.message}</span>
          </div>
        ))}
      </div>

      {editing && (
        <TaskModal
          task={editing}
          subjects={subjects.map((s) => s.name)}
          onSave={actions.updateTask}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
