import React from 'react';
import { StudentUser } from '../types';
import { ThemeSwitcher } from './ThemeSwitcher';

interface HeaderProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  onBack?: () => void;
  student: StudentUser;
  unreadCount?: number;
  onNotificationClick?: () => void;
  onProfileClick?: () => void;
  onSignOut?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  title,
  subtitle = 'Portal',
  showBack = false,
  onBack,
  student,
  unreadCount = 0,
  onNotificationClick,
  onProfileClick,
  onSignOut,
}) => {
  return (
    <header className="sticky top-0 w-full z-40 bg-[var(--bg-surface)]/95 backdrop-blur-xl shadow-xs border-b border-[var(--border-main)] transition-colors duration-200">
      <div className="h-14 sm:h-16 px-3 sm:px-4 flex items-center justify-between gap-2 max-w-3xl mx-auto">
        {/* Left: App Logo, Name & Title Lockup */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 flex-1">
          {showBack && (
            <button
              onClick={onBack}
              aria-label="Go Back"
              className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-xl text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] active:scale-95 transition-all cursor-pointer shrink-0 border border-[var(--border-main)]"
            >
              <span className="material-symbols-outlined text-[19px] sm:text-[22px]">arrow_back</span>
            </button>
          )}

          {/* SmartCampus Brand + Page Title */}
          <div
            className="flex items-center gap-2 min-w-0 cursor-pointer select-none"
            onClick={showBack ? onBack : undefined}
          >
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#061343] dark:bg-[#1e293b] flex items-center justify-center text-white shadow-xs shrink-0 border border-white/10">
              <span className="material-symbols-outlined text-[19px] sm:text-[21px] text-[#b9c4fc]">school</span>
            </div>
            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-1.5 leading-none">
                <span className="font-jakarta text-[11px] sm:text-[12px] font-extrabold text-[#0051d5] dark:text-[#60a5fa] uppercase tracking-wider">
                  SmartCampus
                </span>
                <span className="text-[10px] text-[var(--text-muted)] font-inter font-semibold hidden xs:inline">
                  • {subtitle}
                </span>
              </div>
              <span className="font-jakarta text-[14px] sm:text-[16px] font-bold text-[var(--text-primary)] tracking-tight leading-tight truncate mt-0.5">
                {title}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Uniform Icon Action Buttons */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Theme Switcher Toggle */}
          <ThemeSwitcher
            variant="header"
            compact
            className="w-8 h-8 sm:w-9 sm:h-9 p-0 rounded-xl"
          />

          {/* Notifications Bell */}
          <button
            onClick={onNotificationClick}
            aria-label="Notifications"
            className="w-8 h-8 sm:w-9 sm:h-9 relative flex items-center justify-center rounded-xl text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] border border-transparent hover:border-[var(--border-main)] transition-all cursor-pointer shrink-0"
            title="Notifications & Alerts"
          >
            <span className="material-symbols-outlined text-[20px] sm:text-[22px]">notifications</span>
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#ba1a1a] ring-2 ring-[var(--bg-surface)] animate-pulse"></span>
            )}
          </button>

          {/* Profile Avatar */}
          <button
            onClick={onProfileClick}
            aria-label="Student Profile"
            className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-xl hover:ring-2 hover:ring-[#0051d5]/40 transition-all p-0.5 cursor-pointer shrink-0"
            title={`${student.name} (${student.rollNo})`}
          >
            <img
              alt={student.name}
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg object-cover shadow-xs ring-1 ring-black/10 dark:ring-white/20"
              src={student.avatarUrl}
            />
          </button>

          {/* Sign Out */}
          {onSignOut && (
            <button
              onClick={onSignOut}
              aria-label="Sign Out"
              className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-xl text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-all cursor-pointer shrink-0"
              title="Sign Out Student Portal"
            >
              <span className="material-symbols-outlined text-[19px] sm:text-[21px]">logout</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
