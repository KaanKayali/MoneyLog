import React, { useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import { useAuth } from '../AuthContext';
import { usePreferences } from '../PreferencesContext';
import { CURRENCY_RATES, type Currency } from '../types';

interface SettingsModalProps {
  onClose: () => void;
  onBalanceAdjusted: () => Promise<void>;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ onClose, onBalanceAdjusted }) => {
  const { user, userProfile, adjustBalance } = useAuth();
  const { t, language, setLanguage, currency, setCurrency, convertFromCHF, convertToCHF } = usePreferences();
  const [balanceInput, setBalanceInput] = useState(
    userProfile?.currentBalance !== undefined ? convertFromCHF(userProfile.currentBalance).toFixed(2) : ''
  );
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const previousCurrency = React.useRef(currency);

  useEffect(() => {
    if (previousCurrency.current === currency) return;
    const oldCurrency = previousCurrency.current;
    previousCurrency.current = currency;

    const parsedBalance = Number.parseFloat(balanceInput.replace(',', '.'));
    if (Number.isFinite(parsedBalance)) {
      const convertedBalance = parsedBalance / CURRENCY_RATES[oldCurrency] * CURRENCY_RATES[currency];
      setBalanceInput(convertedBalance.toFixed(2));
    }
  }, [balanceInput, currency]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleSaveBalance = async (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = Number.parseFloat(balanceInput.replace(',', '.'));
    if (!Number.isFinite(parsed)) {
      setError(language === 'de' ? 'Bitte einen gültigen Betrag eingeben.' : 'Please enter a valid amount.');
      return;
    }

    setSaving(true);
    setError(null);
    setSuccess(false);
    try {
      await adjustBalance(convertToCHF(parsed));
      await onBalanceAdjusted();
      setSuccess(true);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Error updating balance');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="settings-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        className="settings-dialog"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="settings-title" className="text-xl font-bold text-[#252a30]">{t.settingsHeading}</h2>
            <p className="mt-1 text-sm text-[#707883]">{t.settingsSummary}</p>
            <p className="mt-1 text-xs text-[#707883]">
              {t.signedInAs}: {user?.email || userProfile?.email || '—'}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label={t.close} className="header-action">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-6 space-y-6">
          <div>
            <h3 className="mb-2 text-sm font-semibold text-[#252a30]">{t.currencyTitle}</h3>
            <div className="grid grid-cols-4 gap-2">
              {(['CHF', 'EUR', 'USD', 'GBP'] as Currency[]).map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setCurrency(value)}
                  aria-pressed={currency === value}
                  className={`settings-choice ${currency === value ? 'is-selected' : ''}`}
                >
                  {value}
                </button>
              ))}
            </div>
          </div>

          <div>
            <h3 className="mb-2 text-sm font-semibold text-[#252a30]">{t.languageTitle}</h3>
            <div className="grid grid-cols-2 gap-2">
              {(['en', 'de'] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setLanguage(value)}
                  aria-pressed={language === value}
                  className={`settings-choice ${language === value ? 'is-selected' : ''}`}
                >
                  {value === 'en' ? 'English' : 'Deutsch'}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSaveBalance} className="space-y-2">
            <label htmlFor="settings-balance" className="block text-sm font-semibold text-[#252a30]">
              {t.balanceSettingTitle}
            </label>
            <p className="text-xs text-[#707883]">{t.balanceSettingDesc}</p>
            <p className="text-xs text-[#707883]">{t.balanceAdjustmentNote}</p>
            <div className="flex gap-2">
              <input
                id="settings-balance"
                type="number"
                step="0.01"
                value={balanceInput}
                onChange={(event) => setBalanceInput(event.target.value)}
                className="mockup-pill-input min-w-0 flex-1 px-4 py-3 text-sm"
              />
              <button type="submit" disabled={saving} className="mockup-btn-primary px-4 text-sm">
                {saving ? t.saving : t.saveBalanceBtn}
              </button>
            </div>
            {success && (
              <p className="flex items-center gap-1 text-xs font-medium text-[#52796f]">
                <Check className="h-4 w-4" aria-hidden="true" />
                {t.balanceSavedSuccess}
              </p>
            )}
            {error && <p role="alert" className="text-xs font-medium text-[#b95353]">{error}</p>}
          </form>
        </div>
      </section>
    </div>
  );
};
