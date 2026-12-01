import React from 'react';
import { ActiveTab } from '../types';

interface BottomNavProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  unreadAlertsCount?: number;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onTabChange,
  unreadAlertsCount = 0,
}) => {
  const tabs: { id: ActiveTab; label: string; icon: string }[] = [
    { id: 'dashboard', label: 'Home', icon: 'grid_view' },
    { id: 'report', label: 'Report', icon: 'add_circle' },
    { id: 'my-issues', label: 'Issues', icon: 'confirmation_number' },
    { id: 'campus-map', label: 'Map', icon: 'map' },
    { id: 'alerts', label: 'Alerts', icon: 'notifications_active' },
  ];

  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 bg-[var(--bg-surface)]/95 backdrop-blur-xl shadow-lg border-t border-[var(--border-main)] transition-colors duration-200 pb-[env(safe-area-inset-bottom,0px)]">
      <div className="grid grid-cols-5 items-center h-15 sm:h-16 max-w-md mx-auto px-1">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`flex flex-col items-center justify-center py-1 rounded-xl transition-all cursor-pointer relative group ${
                isActive
                  ? 'text-[#0051d5] dark:text-[#60a5fa]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {/* Active Pill Indicator */}
              {isActive && (
                <span className="absolute -top-2.5 w-7 h-1 bg-[#0051d5] dark:bg-[#60a5fa] rounded-full"></span>
              )}

              <div className="relative flex items-center justify-center">
                <span
                  className={`material-symbols-outlined text-[22px] sm:text-[24px] transition-transform ${
                    isActive ? 'scale-105' : 'group-hover:scale-105'
                  }`}
                  style={isActive ? { fontVariationSettings: "'FILL' 1" } : undefined}
                >
                  {tab.icon}
                </span>
                {tab.id === 'alerts' && unreadAlertsCount > 0 && (
                  <span className="absolute -top-1 -right-2 px-1 py-0.2 bg-[#ba1a1a] text-white text-[9px] font-black rounded-full min-w-[15px] text-center ring-2 ring-[var(--bg-surface)]">
                    {unreadAlertsCount}
                  </span>
                )}
              </div>
              <span
                className={`font-inter text-[10px] sm:text-[11px] leading-none mt-1 tracking-tight ${
                  isActive ? 'font-bold' : 'font-medium'
                }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
