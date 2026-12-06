import { daysUntil } from './dates';

const PRIORITY_RANK = { high: 0, medium: 1, low: 2 };
const createdMs = (t) => (t.created_at ? Date.parse(t.created_at) : Number.MAX_SAFE_INTEGER);
const byDue = (a, b) => (a.due_date || '9999-12-31').localeCompare(b.due_date || '9999-12-31');
const byPriority = (a, b) => PRIORITY_RANK[a.priority || 'medium'] - PRIORITY_RANK[b.priority || 'medium'];
const byNewest = (a, b) => createdMs(b) - createdMs(a);

export const SORT_LABELS = {
  smart: 'Smart (deadline first)',
  due: 'Due date',
  priority: 'Priority',
  newest: 'Newest first',
  title: 'A – Z',
};

export const SORTERS = {
  smart: (a, b) => Number(a.completed) - Number(b.completed) || byDue(a, b) || byPriority(a, b) || byNewest(a, b),
  due: (a, b) => byDue(a, b) || byPriority(a, b),
  priority: (a, b) => byPriority(a, b) || byDue(a, b),
  newest: byNewest,
  title: (a, b) => a.title.localeCompare(b.title),
};

export const GROUPS = [
  { key: 'overdue', title: 'Overdue' },
  { key: 'today', title: 'Today' },
  { key: 'tomorrow', title: 'Tomorrow' },
  { key: 'week', title: 'This week' },
  { key: 'later', title: 'Later' },
  { key: 'none', title: 'No due date' },
];

export function dueGroup(task) {
  if (!task.due_date) return 'none';
  const d = daysUntil(task.due_date);
  if (d < 0) return 'overdue';
  if (d === 0) return 'today';
  if (d === 1) return 'tomorrow';
  if (d <= 7) return 'week';
  return 'later';
}

export function computeStats(tasks, today) {
  const completed = tasks.filter((t) => t.completed).length;
  const pending = tasks.filter((t) => !t.completed);
  const overdue = pending.filter((t) => t.due_date && t.due_date < today).length;
  const dueToday = pending.filter((t) => t.due_date === today).length;
  // "This week" = tasks added in the last 7 days, finished in the last 7 days,
  // or still to do and due within the next 7 days (or already overdue).
  const weekStart = new Date(`${today}T00:00:00`).getTime() - 6 * 864e5;
  const inLastWeek = (iso) => (iso ? Date.parse(iso) : 0) >= weekStart;
  const doneThisWeek = tasks.filter((t) => t.completed && (inLastWeek(t.completed_at) || inLastWeek(t.created_at))).length;
  const dueThisWeek = pending.filter(
    (t) => inLastWeek(t.created_at) || (t.due_date && daysUntil(t.due_date) <= 7),
  ).length;

  return {
    total: tasks.length,
    completed,
    pending: pending.length,
    overdue,
    dueToday,
    doneThisWeek,
    dueThisWeek,
    rate: tasks.length ? Math.round((completed / tasks.length) * 100) : 0,
    weekRate: doneThisWeek + dueThisWeek ? Math.round((doneThisWeek / (doneThisWeek + dueThisWeek)) * 100) : 0,
  };
}

export function subjectStats(tasks) {
  const map = {};
  tasks.forEach((t) => {
    if (!t.subject) return;
    map[t.subject] ??= { name: t.subject, total: 0, done: 0 };
    map[t.subject].total += 1;
    if (t.completed) map[t.subject].done += 1;
  });
  return Object.values(map).sort((a, b) => a.name.localeCompare(b.name));
}

export const matchesSearch = (task, q) =>
  !q || [task.title, task.notes, task.subject].some((v) => v?.toLowerCase().includes(q));
