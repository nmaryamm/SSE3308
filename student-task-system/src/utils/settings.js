import { daysFromNow, todayStr } from './dates';

// Task preferences are saved on this device only (localStorage), one set per account.
export const DEFAULT_SETTINGS = {
  defaultSort: 'smart',
  defaultPriority: 'medium',
  defaultDue: 'none',
  showCompleted: true,
  confirmDelete: true,
};

const keyFor = (uid) => `studyspace-settings-${uid}`;

export function loadSettings(uid) {
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(keyFor(uid)) || '{}') };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(uid, settings) {
  try {
    localStorage.setItem(keyFor(uid), JSON.stringify(settings));
  } catch {
    /* ignore */
  }
}

export const dueFromSetting = (value) => (value === 'today' ? todayStr() : value === 'tomorrow' ? daysFromNow(1) : '');
