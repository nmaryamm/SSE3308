import { useSyncExternalStore } from 'react';

// Light / dark / system theme, saved on this device.
const KEY = 'studyspace-theme';
const listeners = new Set();
const media = () => window.matchMedia?.('(prefers-color-scheme: dark)');

function getPref() {
  try {
    return localStorage.getItem(KEY) || 'system';
  } catch {
    return 'system';
  }
}

const resolve = (pref) => (pref === 'system' ? (media()?.matches ? 'dark' : 'light') : pref);

export function applyTheme() {
  const theme = resolve(getPref());
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#12090d' : '#3b0d1b');
}

function setPref(pref) {
  try {
    localStorage.setItem(KEY, pref);
  } catch {
    /* ignore */
  }
  applyTheme();
  listeners.forEach((fn) => fn());
}

function subscribe(fn) {
  listeners.add(fn);
  const mq = media();
  const onChange = () => {
    applyTheme();
    fn();
  };
  mq?.addEventListener?.('change', onChange);
  return () => {
    listeners.delete(fn);
    mq?.removeEventListener?.('change', onChange);
  };
}

export function useTheme() {
  const pref = useSyncExternalStore(subscribe, getPref);
  return { pref, theme: resolve(pref), setPref };
}
