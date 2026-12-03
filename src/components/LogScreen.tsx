import React, { useState } from 'react';
import { useAuth } from '../AuthContext';
import { usePreferences } from '../PreferencesContext';
import { db, collection, addDoc } from '../firebase';
import { PAYMENT_METHODS, type FinancialTransaction, type PaymentMethod } from '../types';
import { CATEGORY_OPTIONS } from '../categories';
import { 
  Coins, 
  Tag, 
  Edit3, 
  CalendarDays,
  Clock,
  ChevronRight, 
  ChevronDown, 
  AlertCircle,
  TrendingDown,
  TrendingUp,
  MapPin,
  CreditCard
} from 'lucide-react';

const toLocalDateTimeValue = (date: Date) => {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 16);
};

interface LogScreenProps {
  onTransactionAdded: () => void;
}

export const LogScreen: React.FC<LogScreenProps> = ({ onTransactionAdded }) => {
  const { user, userProfile, updateBalance } = useAuth();
  const { t, language, currency, formatMoney, convertToCHF } = usePreferences();

  const [amountStr, setAmountStr] = useState<string>('');
  const [source, setSource] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [category, setCategory] = useState<string>('food');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('credit-card');
  const [transactionDateTime, setTransactionDateTime] = useState(() => toLocalDateTimeValue(new Date()));
  const [isExpense, setIsExpense] = useState<boolean>(true); // Toggle or negative input
  
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const now = new Date();
  const maxDateTime = toLocalDateTimeValue(now);
  const currentBalance = userProfile?.currentBalance ?? 0;
  const formattedBalance = formatMoney(currentBalance);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !db) return;

    let rawNum = parseFloat(amountStr.replace(',', '.'));
    if (isNaN(rawNum) || rawNum === 0) {
      setErrorMsg(language === 'de' ? 'Bitte einen Betrag ungleich 0 eingeben.' : 'Please enter a valid amount.');
      return;
    }

    const transactionDate = new Date(transactionDateTime);
    if (!Number.isFinite(transactionDate.getTime()) || transactionDate > new Date()) {
      setErrorMsg(t.transactionDateTimeFutureError);
      return;
    }

    // If user clicked expense toggle or entered positive but wants expense:
    if (isExpense && rawNum > 0) {
      rawNum = -rawNum;
    } else if (!isExpense && rawNum < 0) {
      rawNum = Math.abs(rawNum);
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      const createdAt = new Date();
      const amountInCHF = convertToCHF(rawNum);

      const newTx: Omit<FinancialTransaction, 'id'> = {
        userId: user.uid,
        amount: amountInCHF,
        type: rawNum < 0 ? 'expense' : 'income',
        category,
        paymentMethod,
        source: source.trim() || (rawNum < 0 ? 'Ausgabe' : 'Einnahme'),
        description: description.trim(),
        timestamp: transactionDate.toISOString(),
        createdAt: createdAt.getTime()
      };

      await addDoc(collection(db, 'transactions'), newTx);

      const currentCHF = userProfile?.currentBalance ?? 0;
      const newBalanceCHF = currentCHF + amountInCHF;
      await updateBalance(newBalanceCHF);

      setAmountStr('');
      setSource('');
      setDescription('');
      setTransactionDateTime(toLocalDateTimeValue(new Date()));

      onTransactionAdded();
    } catch (err: any) {
      setErrorMsg(err.message || 'Error recording transaction');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full space-y-6">
      
      {/* Title as in mockup */}
      <div className="text-center pt-2">
        <div className={`mx-auto mb-4 inline-flex items-center rounded-full px-5 py-3 text-4xl font-extrabold tracking-tight ${
          currentBalance < 0 ? 'bg-[#e4dada] text-[#8f4b4b]' : 'bg-[#d9dde2] text-[#252a30]'
        }`}>
          {formattedBalance}
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#252a30] tracking-tight">
          {t.recordTransaction}
        </h1>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-2xl bg-[#b95353]/15 text-[#b95353] text-xs font-semibold flex items-center gap-2 shadow-xs">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Main Form Fields (Mockup layout) */}
      <form onSubmit={handleSubmit} className="space-y-4">
        
        {/* Type toggle: Expense / Income */}
        <div className="flex bg-[#e3e6eb] p-1 rounded-full text-xs font-semibold">
          <button
            type="button"
            onClick={() => setIsExpense(true)}
            className={`flex-1 py-2 rounded-full transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              isExpense
                ? 'bg-[#b95353] text-white shadow-xs'
                : 'text-[#616872] hover:text-[#252a30]'
            }`}
          >
            <TrendingDown className="w-3.5 h-3.5" />
            <span>{language === 'de' ? 'Ausgabe (-)' : 'Expense (-)'}</span>
          </button>
          <button
            type="button"
            onClick={() => setIsExpense(false)}
            className={`flex-1 py-2 rounded-full transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              !isExpense
                ? 'bg-[#52796f] text-white shadow-xs'
                : 'text-[#616872] hover:text-[#252a30]'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            <span>{language === 'de' ? 'Einnahme (+)' : 'Income (+)'}</span>
          </button>
        </div>

        {/* Amount Input Pill */}
        <div className="relative flex items-center bg-[#e3e6eb] rounded-full px-5 py-4 transition-all focus-within:bg-[#dadfe6] shadow-2xs">
          <div className="text-[#656d78] mr-3.5 flex items-center">
            <Coins className="w-5 h-5" />
          </div>
          <input
            type="number"
            step="0.01"
            required
            placeholder={language === 'de' ? 'Betrag' : 'Amount'}
            value={amountStr}
            onChange={(e) => setAmountStr(e.target.value)}
            aria-label={language === 'de' ? 'Betrag' : 'Amount'}
            className="w-full bg-transparent text-[#252a30] text-sm font-semibold placeholder-[#77808c] outline-none"
          />
          <div className="flex items-center gap-1 text-[#4b535b] font-bold text-xs pl-2">
            <span>{currency}</span>
            <ChevronDown className="w-3.5 h-3.5 text-[#77808c]" />
          </div>
        </div>

        {/* Category Dropdown Pill */}
        <div className="relative flex items-center bg-[#e3e6eb] rounded-full px-5 py-4 transition-all focus-within:bg-[#dadfe6] shadow-2xs">
          <div className="text-[#656d78] mr-3.5 flex items-center pointer-events-none">
            <Tag className="w-5 h-5" />
          </div>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label={t.categoryLabel}
            className="w-full bg-transparent text-[#252a30] text-sm font-semibold outline-none appearance-none cursor-pointer pr-6"
          >
            {CATEGORY_OPTIONS.map((cat) => (
              <option key={cat.id} value={cat.id} className="bg-white text-[#252a30]">
                {t[cat.labelKey]}
              </option>
            ))}
          </select>
          <ChevronDown className="w-4 h-4 text-[#77808c] absolute right-5 pointer-events-none" />
        </div>

        <div className="relative flex items-center bg-[#e3e6eb] rounded-full px-5 py-4 transition-all focus-within:bg-[#dadfe6] shadow-2xs">
          <div className="mr-3.5 flex items-center gap-1.5 text-[#656d78]" aria-hidden="true">
            <CalendarDays className="h-5 w-5" />
            <Clock className="h-4 w-4" />
          </div>
          <label htmlFor="transaction-date-time" className="sr-only">{t.transactionDateTimeLabel}</label>
          <input
            id="transaction-date-time"
            type="datetime-local"
            required
            max={maxDateTime}
            value={transactionDateTime}
            onChange={(event) => setTransactionDateTime(event.target.value)}
            aria-label={t.transactionDateTimeLabel}
            className="w-full min-w-0 bg-transparent text-[#252a30] text-sm font-semibold outline-none"
          />
        </div>

        <div className="relative flex items-center bg-[#e3e6eb] rounded-full px-5 py-4 transition-all focus-within:bg-[#dadfe6] shadow-2xs">
          <div className="text-[#656d78] mr-3.5 flex items-center pointer-events-none">
            <CreditCard className="w-5 h-5" />
          </div>
          <select
            value={paymentMethod}
            onChange={(event) => {
              const method = PAYMENT_METHODS.find((option) => option === event.target.value);
              if (method) setPaymentMethod(method);
            }}
            aria-label={t.paymentMethodLabel}
            className="w-full bg-transparent text-[#252a30] text-sm font-semibold outline-none appearance-none cursor-pointer pr-6"
          >
            {PAYMENT_METHODS.map((method) => (
              <option key={method} value={method} className="bg-white text-[#252a30]">
                {method === 'credit-card' ? t.paymentMethodCard : method === 'twint' ? t.paymentMethodTwint : t.paymentMethodCash}
              </option>
            ))}
          </select>
          <ChevronDown className="w-4 h-4 text-[#77808c] absolute right-5 pointer-events-none" />
        </div>

        {/* Where / Place (Source) Pill */}
        <div className="relative flex items-center bg-[#e3e6eb] rounded-full px-5 py-4 transition-all focus-within:bg-[#dadfe6] shadow-2xs">
          <div className="text-[#656d78] mr-3.5 flex items-center">
            <MapPin className="w-5 h-5" />
          </div>
          <input
            type="text"
            placeholder={t.sourcePlaceholder}
            aria-label={t.sourceLabel}
            value={source}
            onChange={(e) => setSource(e.target.value)}
            className="w-full bg-transparent text-[#252a30] text-sm font-semibold placeholder-[#77808c] outline-none"
          />
        </div>

        {/* Description Pill */}
        <div className="relative flex items-center bg-[#e3e6eb] rounded-full px-5 py-4 transition-all focus-within:bg-[#dadfe6] shadow-2xs">
          <div className="text-[#656d78] mr-3.5 flex items-center">
            <Edit3 className="w-5 h-5" />
          </div>
          <input
            type="text"
            placeholder={language === 'de' ? 'Beschreibung (optional)' : 'Description (optional)'}
            aria-label={t.descriptionLabel}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full bg-transparent text-[#252a30] text-sm font-medium placeholder-[#77808c] outline-none"
          />
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading}
          className={`w-full py-4 px-6 rounded-full text-white font-bold text-sm tracking-wide transition-all active:scale-[0.99] cursor-pointer flex items-center justify-center gap-2 shadow-md ${
            isExpense ? 'bg-[#b95353] hover:bg-[#a64545]' : 'bg-[#52796f] hover:bg-[#466960]'
          }`}
        >
          <span>{loading ? t.saving : t.recordBtn}</span>
          <ChevronRight className="w-4 h-4 stroke-[2.5]" />
        </button>

      </form>

    </div>
  );
};
