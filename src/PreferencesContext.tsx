import React, { createContext, useContext, useState } from 'react';
import { translations, type Language } from './i18n';
import { type Currency, CURRENCY_RATES } from './types';

interface PreferencesContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  currency: Currency;
  setCurrency: (c: Currency) => void;
  formatMoney: (amountInCHF: number) => string;
  convertFromCHF: (amountInCHF: number) => number;
  convertToCHF: (amountInSelectedCurrency: number) => number;
  t: typeof translations['en'];
}

const PreferencesContext = createContext<PreferencesContextType | null>(null);

export const PreferencesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    return (localStorage.getItem('moneylog_language') as Language) || 'en';
  });

  const [currency, setCurrencyState] = useState<Currency>(() => {
    return (localStorage.getItem('moneylog_currency') as Currency) || 'CHF';
  });

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('moneylog_language', lang);
  };

  const setCurrency = (c: Currency) => {
    setCurrencyState(c);
    localStorage.setItem('moneylog_currency', c);
  };

  const convertFromCHF = (amountInCHF: number): number => {
    const rate = CURRENCY_RATES[currency] || 1.0;
    return amountInCHF * rate;
  };

  const convertToCHF = (amountInSelectedCurrency: number): number => {
    const rate = CURRENCY_RATES[currency] || 1.0;
    return amountInSelectedCurrency / rate;
  };

  const formatMoney = (amountInCHF: number): string => {
    const converted = convertFromCHF(amountInCHF);
    const absVal = Math.abs(converted);
    const formattedNum = absVal.toLocaleString(language === 'de' ? 'de-CH' : 'en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
    return `${currency} ${formattedNum}`;
  };

  const t = translations[language];

  return (
    <PreferencesContext.Provider value={{
      language,
      setLanguage,
      currency,
      setCurrency,
      formatMoney,
      convertFromCHF,
      convertToCHF,
      t
    }}>
      {children}
    </PreferencesContext.Provider>
  );
};

export const usePreferences = () => {
  const context = useContext(PreferencesContext);
  if (!context) {
    throw new Error('usePreferences must be used within PreferencesProvider');
  }
  return context;
};
