import React, { useEffect, useState } from 'react';
import { CalendarDays, ChartPie, DoorOpen, Settings2, SquarePlus } from 'lucide-react';
import { useAuth } from '../AuthContext';
import { usePreferences } from '../PreferencesContext';

export type AppTab = 'log' | 'history' | 'stats';

interface HeaderProps {
  currentTab: AppTab;
  setCurrentTab: (tab: AppTab) => void;
  onOpenSettings: () => void;
}

const tabs = [
  { id: 'log', icon: SquarePlus },
  { id: 'history', icon: CalendarDays },
  { id: 'stats', icon: ChartPie }
] as const;

export const Header: React.FC<HeaderProps> = ({ currentTab, setCurrentTab, onOpenSettings }) => {
  const { user, userProfile, logout } = useAuth();
  const { t } = usePreferences();
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [logoutError, setLogoutError] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    if (!logoutConfirmOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !loggingOut) setLogoutConfirmOpen(false);
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [logoutConfirmOpen, loggingOut]);

  const handleLogout = async () => {
    setLoggingOut(true);
    setLogoutError(false);
    try {
      await logout();
      setLogoutConfirmOpen(false);
    } catch (error) {
      console.error('Sign out failed:', error);
      setLogoutError(true);
      setLoggingOut(false);
    }
  };

  const labels = {
    log: t.tabLog,
    history: t.tabHistory,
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
          <div className="flex items-center gap-2">
            <span className="header-wordmark">
              Money<span className="text-[#b95353]">Log</span>
            </span>
            <span className="text-xs font-normal text-[#737d89]">v1.0.0</span>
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
              onClick={() => {
                setLogoutError(false);
                setLogoutConfirmOpen(true);
              }}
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
      {logoutConfirmOpen && (
        <div
          className="settings-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !loggingOut) setLogoutConfirmOpen(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-confirm-title"
            className="settings-dialog max-w-md"
          >
            <h2 id="logout-confirm-title" className="text-xl font-bold text-[#252a30]">
              {t.logoutConfirmTitle}
            </h2>
            <p className="mt-2 text-sm text-[#707883]">{t.logoutConfirmMessage}</p>
            <p className="mt-1 text-xs text-[#707883]">
              {t.signedInAs}: {user?.email || userProfile?.email || '—'}
            </p>
            {logoutError && <p role="alert" className="mt-3 text-sm font-medium text-[#b95353]">{t.logoutFailed}</p>}
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setLogoutConfirmOpen(false)}
                disabled={loggingOut}
                className="settings-choice"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="mockup-btn-primary px-4 py-2 text-sm"
              >
                {loggingOut ? t.saving : t.logoutConfirmAction}
              </button>
            </div>
          </section>
        </div>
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
    history: t.tabHistory,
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
          <Icon className="h-5 w-5" aria-hidden="true" />
          <span className="text-[10px] font-semibold leading-none">{labels[id]}</span>
        </button>
      ))}
    </nav>
  );
};
