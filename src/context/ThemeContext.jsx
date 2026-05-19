import { createContext, useContext, useEffect, useState } from 'react';
import { applyThemeToDocument, isDarkTheme } from '../lib/theme';

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'system');
  const [resolvedDark, setResolvedDark] = useState(() => isDarkTheme(localStorage.getItem('theme') || 'system'));

  useEffect(() => {
    applyThemeToDocument(theme);
    setResolvedDark(isDarkTheme(theme));
  }, [theme]);

  useEffect(() => {
    if (theme !== 'system') return;

    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => {
      applyThemeToDocument('system');
      setResolvedDark(media.matches);
    };

    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, [theme]);

  function changeTheme(value) {
    setTheme(value);
  }

  function toggleTheme() {
    setTheme(prev => (isDarkTheme(prev) ? 'light' : 'dark'));
  }

  return (
    <ThemeContext.Provider value={{ theme, resolvedDark, changeTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
