// All task due dates are plain "YYYY-MM-DD" strings in the student's local time.
const pad = (n) => String(n).padStart(2, '0');

export const toDateStr = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayStr = () => toDateStr(new Date());

export function daysFromNow(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return toDateStr(d);
}

export function parseDateStr(s) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** Whole days from today (negative = in the past). */
export const daysUntil = (s) => Math.round((parseDateStr(s) - parseDateStr(todayStr())) / 864e5);

const shortDate = (s) => parseDateStr(s).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

/** Label and colour tone for a task's due-date chip. */
export function dueInfo(dueDate, completed) {
  if (!dueDate) return null;
  const days = daysUntil(dueDate);
  const date = shortDate(dueDate);
  const weekday = parseDateStr(dueDate).toLocaleDateString(undefined, { weekday: 'short' });

  if (completed) return { label: `Due ${weekday}, ${date}`, tone: 'muted', days };
  if (days < 0) return { label: `Overdue ${-days} day${days === -1 ? '' : 's'} · ${date}`, tone: 'overdue', days };
  if (days === 0) return { label: `Due today · ${date}`, tone: 'today', days };
  if (days === 1) return { label: `Due tomorrow · ${date}`, tone: 'soon', days };
  if (days <= 7) return { label: `Due ${weekday}, ${date}`, tone: 'soon', days };
  return { label: `Due ${weekday}, ${date}`, tone: 'later', days };
}

export const DUE_SHORTCUTS = [
  { label: 'Today', days: 0 },
  { label: 'Tomorrow', days: 1 },
  { label: 'Next week', days: 7 },
];
