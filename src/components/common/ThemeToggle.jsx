import { useEffect, useRef, useState } from 'react';
import { Sun, Moon, Monitor } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

const OPTIONS = [
  { val: 'light', label: 'Light', icon: Sun },
  { val: 'dark', label: 'Dark', icon: Moon },
  { val: 'system', label: 'System', icon: Monitor },
];

export default function ThemeToggle({ className = '' }) {
  const { theme, changeTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    function handleClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const Icon = theme === 'dark' ? Moon : theme === 'light' ? Sun : Monitor;

  return (
    <div className={`relative ${className}`} ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className="p-2 rounded-lg text-muted-blue dark:text-muted-blue/70 hover:bg-dark-gray/5 dark:hover:bg-white/5 transition-colors"
        title="Change theme"
        aria-label="Change theme"
      >
        <Icon className="w-4 h-4" />
      </button>
      {open && (
        <div className="absolute right-0 mt-1 w-36 bg-white dark:bg-very-dark-blue border border-dark-gray/20 dark:border-muted-blue/30 rounded-xl shadow-lg py-1 z-50">
          {OPTIONS.map(({ val, label, icon: OptionIcon }) => (
            <button
              key={val}
              type="button"
              onClick={() => {
                changeTheme(val);
                setOpen(false);
              }}
              className={`flex items-center gap-2 w-full px-3 py-2 text-sm transition-colors ${
                theme === val
                  ? 'text-dark-teal dark:text-muted-blue bg-dark-teal/10 dark:bg-muted-blue/20'
                  : 'text-muted-blue dark:text-muted-blue/80 hover:bg-dark-gray/5 dark:hover:bg-white/5'
              }`}
            >
              <OptionIcon className="w-4 h-4" /> {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
