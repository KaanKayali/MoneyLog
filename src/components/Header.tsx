import React from 'react';
import { CalendarDays, ChartPie, DoorOpen, Settings2, SquarePlus } from 'lucide-react';
import { useAuth } from '../AuthContext';
import { usePreferences } from '../PreferencesContext';

export type AppTab = 'log' | 'today' | 'stats';

interface HeaderProps {
  currentTab: AppTab;
  setCurrentTab: (tab: AppTab) => void;
  onOpenSettings: () => void;
}

const tabs = [
  { id: 'log', icon: SquarePlus },
  { id: 'today', icon: CalendarDays },
  { id: 'stats', icon: ChartPie }
] as const;

export const Header: React.FC<HeaderProps> = ({ currentTab, setCurrentTab, onOpenSettings }) => {
  const { user, logout } = useAuth();
  const { t } = usePreferences();

  const labels = {
    log: t.tabLog,
    today: t.tabToday,
    stats: t.tabStats
  };

  return (
    <header className="app-header">
      <div className="header-topline">
        <div className="header-brand">
          <img
            src={`${import.meta.env.BASE_URL}images/moneylog-logo.png`}
            alt="MoneyLog"
            className="header-logo"
          />
          <div className="flex items-baseline gap-2">
            <span className="header-wordmark">
              Money<span className="text-[#b95353]">Log</span>
            </span>
            <span className="hidden text-xs font-normal text-[#737d89] sm:inline">v1.0.0</span>
          </div>
        </div>

        {user && (
          <div className="header-actions">
            <button
              type="button"
              onClick={onOpenSettings}
              title={t.settingsHeading}
              aria-label={t.settingsHeading}
              className="header-action"
            >
              <Settings2 className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={logout}
              title={t.logout}
              aria-label={t.logout}
              className="header-action header-logout"
            >
              <DoorOpen className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {user && (
        <nav aria-label="Main navigation" className="desktop-navigation">
          {tabs.map(({ id, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setCurrentTab(id)}
              aria-current={currentTab === id ? 'page' : undefined}
              className={`desktop-navigation-item ${currentTab === id ? 'is-active' : ''}`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span>{labels[id]}</span>
            </button>
          ))}
        </nav>
      )}
    </header>
  );
};

interface MobileNavigationProps {
  currentTab: AppTab;
  setCurrentTab: (tab: AppTab) => void;
  visible: boolean;
  disabled?: boolean;
}

export const MobileNavigation: React.FC<MobileNavigationProps> = ({ currentTab, setCurrentTab, visible, disabled = false }) => {
  const { t } = usePreferences();
  const labels = {
    log: t.tabLog,
    today: t.tabToday,
    stats: t.tabStats
  };

  if (!visible) return null;

  return (
    <nav
      aria-label="Main navigation"
      aria-disabled={disabled}
      className={`mobile-navigation ${disabled ? 'is-disabled' : ''}`}
    >
      {tabs.map(({ id, icon: Icon }) => (
        <button
          key={id}
          type="button"
          onClick={() => setCurrentTab(id)}
          disabled={disabled}
          aria-label={labels[id]}
          title={labels[id]}
          aria-current={currentTab === id ? 'page' : undefined}
          className={`mobile-navigation-item ${currentTab === id ? 'is-active' : ''}`}
        >
          <Icon className="h-6 w-6" aria-hidden="true" />
        </button>
      ))}
    </nav>
  );
};
