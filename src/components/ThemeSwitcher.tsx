import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

interface ThemeSwitcherProps {
  showLabel?: boolean;
  compact?: boolean;
  className?: string;
  variant?: 'nav' | 'header' | 'floating' | 'subtle';
}

export const ThemeSwitcher: React.FC<ThemeSwitcherProps> = ({
  showLabel = false,
  compact = false,
  className = '',
  variant = 'nav',
}) => {
  const { theme, toggleTheme, isDark } = useTheme();

  // Variant styling
  const variantClasses = {
    nav: 'bg-white/10 hover:bg-white/20 text-[#b9c4fc] hover:text-white border border-white/10',
    header: 'bg-[var(--bg-surface-subtle)] hover:bg-[var(--bg-surface-hover)] text-[var(--text-primary)] border border-[var(--border-main)]',
    floating: 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-lg border border-[var(--border-main)]',
    subtle: 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)]',
  }[variant];

  const sizeClasses = compact
    ? 'p-1.5 rounded-lg text-xs'
    : 'px-2.5 py-1.5 rounded-xl text-xs font-semibold';

  return (
    <button
      type="button"
      id={`theme-toggle-${variant}`}
      onClick={toggleTheme}
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      role="switch"
      aria-checked={isDark}
      title={`Switch to ${isDark ? 'Light' : 'Dark'} mode`}
      className={`inline-flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer select-none font-inter ${variantClasses} ${sizeClasses} ${className}`}
    >
      <div className="relative w-4 h-4 flex items-center justify-center">
        {isDark ? (
          <Sun className="w-4 h-4 text-amber-300 transition-transform duration-300 rotate-0 scale-100" />
        ) : (
          <Moon className="w-4 h-4 text-indigo-600 dark:text-sky-400 transition-transform duration-300 -rotate-12 scale-100" />
        )}
      </div>

      {showLabel && (
        <span
          className={`font-bold tracking-tight text-[11px] sm:text-xs ${
            variant === 'nav' ? 'text-white' : 'text-[var(--text-primary)]'
          }`}
        >
          {isDark ? 'Light' : 'Dark'}
        </span>
      )}
    </button>
  );
};
