import { ref } from 'vue';

// 'auto' follows the system setting (handled in CSS); 'light' and 'dark' force a theme
export const THEMES = ['auto', 'light', 'dark'];
const STORAGE_KEY = 'inventory-theme';

const theme = ref('auto');

function readStored() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return THEMES.includes(stored) ? stored : 'auto';
  } catch {
    return 'auto';
  }
}

function apply(value) {
  const root = document.documentElement;
  if (value === 'auto') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', value);
}

export function setTheme(value) {
  theme.value = THEMES.includes(value) ? value : 'auto';
  apply(theme.value);
  try {
    window.localStorage.setItem(STORAGE_KEY, theme.value);
  } catch {
    // Storage can be blocked (private window); the choice then lasts until the page is closed
  }
}

// Auto -> Light -> Dark -> Auto
export function cycleTheme() {
  setTheme(THEMES[(THEMES.indexOf(theme.value) + 1) % THEMES.length]);
}

export function initTheme() {
  theme.value = readStored();
  apply(theme.value);
}

export function useTheme() {
  return { theme, setTheme, cycleTheme };
}
