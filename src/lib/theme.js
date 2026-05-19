export function isDarkTheme(value) {
  if (value === 'dark') return true;
  if (value === 'light') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function applyThemeToDocument(value) {
  const root = document.documentElement;
  const dark = isDarkTheme(value);

  root.classList.toggle('dark', dark);
  root.style.colorScheme = dark ? 'dark' : 'light';
  root.dataset.theme = value;

  root.style.setProperty('--toast-bg', dark ? '#1f2937' : '#ffffff');
  root.style.setProperty('--toast-color', dark ? '#f3f4f6' : '#111827');
  root.style.setProperty('--toast-border', dark ? '#374151' : '#e5e7eb');

  localStorage.setItem('theme', value);
}
