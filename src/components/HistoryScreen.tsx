import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownLeft,
  CalendarDays,
  ChevronDown,
  CircleDot,
  CreditCard,
  HeartPulse,
  Home,
  Pencil,
  Receipt,
  ShoppingBag,
  Settings2,
  Sparkles,
  Train,
  Trash2,
  Utensils,
  X
} from 'lucide-react';
import { usePreferences } from '../PreferencesContext';
import { useAuth } from '../AuthContext';
import { PAYMENT_METHODS, type PaymentMethod, type Transaction, type TransactionUpdate } from '../types';
import { CATEGORY_OPTIONS, getCategoryLabel, normalizeCategory } from '../categories';

interface HistoryScreenProps {
  transactions: Transaction[];
  onUpdateTransaction: (
    transactionId: string,
    updates: TransactionUpdate
  ) => Promise<void>;
  onDeleteTransaction: (transactionId: string) => Promise<void>;
}

const getCategoryIcon = (category: string) => {
  const lowerCategory = category.toLowerCase();
  let Icon = CircleDot;

  if (lowerCategory.includes('food') || lowerCategory.includes('essen') || lowerCategory.includes('drink')) {
    Icon = Utensils;
  } else if (lowerCategory.includes('shop') || lowerCategory.includes('einkauf')) {
    Icon = ShoppingBag;
  } else if (lowerCategory.includes('transport') || lowerCategory.includes('zug') || lowerCategory.includes('reise')) {
    Icon = Train;
  } else if (lowerCategory.includes('wohn') || lowerCategory.includes('haus') || lowerCategory.includes('housing')) {
    Icon = Home;
  } else if (lowerCategory.includes('gesund') || lowerCategory.includes('health') || lowerCategory.includes('arzt')) {
    Icon = HeartPulse;
  } else if (lowerCategory.includes('abo') || lowerCategory.includes('subscription')) {
    Icon = CreditCard;
  } else if (lowerCategory.includes('freizeit') || lowerCategory.includes('leisure')) {
    Icon = Sparkles;
  } else if (lowerCategory.includes('salary') || lowerCategory.includes('lohn') || lowerCategory.includes('income')) {
    Icon = ArrowDownLeft;
  }

  return <Icon className="h-4 w-4" aria-hidden="true" />;
};

const toLocalDateTimeValue = (date: Date) => {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 16);
};

export const HistoryScreen: React.FC<HistoryScreenProps> = ({
  transactions,
  onUpdateTransaction,
  onDeleteTransaction
}) => {
  const { userProfile } = useAuth();
  const { t, language, formatMoney, convertFromCHF, convertToCHF } = usePreferences();
  const locale = language === 'de' ? 'de-CH' : 'en-US';
  const [currentMonthKey] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });
  const [expandedMonths, setExpandedMonths] = useState<Set<string>>(() => new Set([currentMonthKey]));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [swipedId, setSwipedId] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [transactionError, setTransactionError] = useState<{ id: string; message: string } | null>(null);
  const touchStartX = useRef<number | null>(null);
  const [editAmount, setEditAmount] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editPaymentMethod, setEditPaymentMethod] = useState<PaymentMethod>('credit-card');
  const [editDescription, setEditDescription] = useState('');
  const [editSource, setEditSource] = useState('');
  const [editTimestamp, setEditTimestamp] = useState('');

  useEffect(() => {
    if (!deleteConfirmId) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !deletingId) setDeleteConfirmId(null);
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [deleteConfirmId, deletingId]);

  const transactionDays = useMemo(() => {
    const groups = new Map<string, { date: Date; transactions: Transaction[] }>();
    const sortedTransactions = [...transactions].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );

    sortedTransactions.forEach((transaction) => {
      const date = new Date(transaction.timestamp);
      const dayKey = [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, '0'),
        String(date.getDate()).padStart(2, '0')
      ].join('-');
      const group = groups.get(dayKey);

      if (group) {
        group.transactions.push(transaction);
      } else {
        groups.set(dayKey, { date, transactions: [transaction] });
      }
    });

    return Array.from(groups.entries());
  }, [transactions]);

  const transactionMonths = useMemo(() => {
    const months = new Map<string, { date: Date; days: typeof transactionDays }>();
    transactionDays.forEach(([dayKey, day]) => {
      const monthKey = dayKey.slice(0, 7);
      const month = months.get(monthKey);
      if (month) {
        month.days.push([dayKey, day]);
      } else {
        months.set(monthKey, { date: day.date, days: [[dayKey, day]] });
      }
    });
    return Array.from(months.entries());
  }, [transactionDays]);

  const showMonthGroups = transactionMonths.some(([monthKey]) => monthKey !== currentMonthKey);

  const trackingDates = useMemo(() => {
    const financialTransactions = transactions.filter(
      (transaction) => transaction.type !== 'balance-adjustment'
    );
    const firstEntryTimestamp = financialTransactions.reduce((earliest, transaction) => {
      const parsedTimestamp = Date.parse(transaction.timestamp);
      const timestamp = Number.isFinite(parsedTimestamp) ? parsedTimestamp : transaction.createdAt;
      return Math.min(earliest, timestamp);
    }, Number.POSITIVE_INFINITY);
    const adjustmentTimestamp = transactions
      .filter((transaction) => transaction.type === 'balance-adjustment')
      .reduce((latest, transaction) => Math.max(latest, transaction.createdAt), 0);

    return {
      firstEntryTimestamp: Number.isFinite(firstEntryTimestamp) ? firstEntryTimestamp : null,
      lastBalanceAdjustmentTimestamp: Math.max(
        adjustmentTimestamp,
        userProfile?.lastBalanceAdjustmentAt ?? 0
      ) || null
    };
  }, [transactions, userProfile?.lastBalanceAdjustmentAt]);

  const formatTrackingDate = (timestamp: number | null) => timestamp === null
    ? t.trackingDateUnavailable
    : new Date(timestamp).toLocaleString(locale, {
      dateStyle: 'medium',
      timeStyle: 'short',
      hourCycle: 'h23'
    });

  const startEditing = (transaction: Transaction) => {
    if (transaction.type === 'balance-adjustment') return;
    const signedAmount = transaction.amount < 0 || transaction.type === 'expense'
      ? -Math.abs(transaction.amount)
      : Math.abs(transaction.amount);
    setEditingId(transaction.id);
    setEditAmount(convertFromCHF(signedAmount).toFixed(2));
    setEditCategory(normalizeCategory(transaction.category) ?? transaction.category);
    setEditPaymentMethod(transaction.paymentMethod);
    setEditDescription(transaction.description);
    setEditSource(transaction.source);
    setEditTimestamp(toLocalDateTimeValue(new Date(transaction.timestamp)));
    setTransactionError(null);
    setSwipedId(null);
  };

  const saveEdit = async (event: React.FormEvent, transactionId: string) => {
    event.preventDefault();
    const parsedAmount = Number.parseFloat(editAmount.replace(',', '.'));
    if (!Number.isFinite(parsedAmount) || parsedAmount === 0 || !editCategory.trim()) {
      setTransactionError({ id: transactionId, message: t.transactionSaveFailed });
      return;
    }

    const transactionDate = new Date(editTimestamp);
    if (!Number.isFinite(transactionDate.getTime()) || transactionDate > new Date()) {
      setTransactionError({ id: transactionId, message: t.transactionDateTimeFutureError });
      return;
    }

    const amount = convertToCHF(parsedAmount);
    setSavingId(transactionId);
    setTransactionError(null);
    try {
      await onUpdateTransaction(transactionId, {
        amount,
        type: amount < 0 ? 'expense' : 'income',
        category: editCategory.trim(),
        paymentMethod: editPaymentMethod,
        description: editDescription.trim(),
        source: editSource.trim(),
        timestamp: transactionDate.toISOString()
      });
      setEditingId(null);
    } catch (error) {
      console.error('Transaction update failed:', error);
      setTransactionError({ id: transactionId, message: t.transactionSaveFailed });
    } finally {
      setSavingId(null);
    }
  };

  const deleteTransaction = async (transactionId: string) => {
    setDeletingId(transactionId);
    setTransactionError(null);
    try {
      await onDeleteTransaction(transactionId);
      setSwipedId(null);
      setDeleteConfirmId(null);
      if (editingId === transactionId) setEditingId(null);
    } catch (error) {
      console.error('Transaction deletion failed:', error);
      setTransactionError({ id: transactionId, message: t.transactionDeleteFailed });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#252a30]">{t.historyTitle}</h1>
        <div className="mt-1 text-sm text-[#77808c]">
          <p>
            {t.firstTrackedEntry}: {formatTrackingDate(trackingDates.firstEntryTimestamp)}
          </p>
          <p>
            {t.lastBalanceAdjustment}: {formatTrackingDate(trackingDates.lastBalanceAdjustmentTimestamp)}
          </p>
        </div>
      </header>

      {transactionDays.length === 0 ? (
        <div className="mockup-card flex flex-col items-center px-6 py-12 text-center">
          <Receipt className="h-8 w-8 text-[#a3abb4]" aria-hidden="true" />
          <p className="mt-3 text-sm text-[#737d89]">{t.historyEmpty}</p>
        </div>
      ) : (
        <section aria-label={t.historyTitle} className="space-y-4">
          {transactionMonths.map(([monthKey, month]) => {
            const isExpanded = expandedMonths.has(monthKey);
            return (
              <div key={monthKey} className="space-y-3">
                {showMonthGroups && (
                  <div className="mockup-card overflow-hidden">
                    <h2>
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        onClick={() => setExpandedMonths((current) => {
                          const next = new Set(current);
                          if (next.has(monthKey)) next.delete(monthKey);
                          else next.add(monthKey);
                          return next;
                        })}
                        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm font-semibold text-[#4b535b]"
                      >
                        <span className="flex items-center gap-2">
                          <CalendarDays className="h-4 w-4 text-[#737d89]" aria-hidden="true" />
                          {month.date.toLocaleDateString(locale, { month: 'long', year: 'numeric' })}
                        </span>
                        <ChevronDown
                          className={`h-4 w-4 transition-transform ${isExpanded ? '' : '-rotate-90'}`}
                          aria-hidden="true"
                        />
                      </button>
                    </h2>
                  </div>
                )}
                {(!showMonthGroups || isExpanded) && month.days.map(([dayKey, day]) => (
                  <div key={dayKey} className="mockup-card overflow-hidden">
                    <h2 className="flex items-center gap-2 border-b border-[#e2e6eb] px-4 py-3 text-sm font-semibold text-[#4b535b]">
                      <CalendarDays className="h-4 w-4 text-[#737d89]" aria-hidden="true" />
                      {day.date.toLocaleDateString(locale, {
                        weekday: 'long',
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric'
                      })}
                    </h2>
                    <div className="divide-y divide-[#e2e6eb]">
                      {day.transactions.map((transaction) => {
                  const isBalanceAdjustment = transaction.type === 'balance-adjustment';
                  const amount = isBalanceAdjustment
                    ? transaction.balanceAfter - transaction.balanceBefore
                    : transaction.amount;
                  const expense = !isBalanceAdjustment && (amount < 0 || transaction.type === 'expense');
                  const time = new Date(transaction.timestamp).toLocaleTimeString(locale, {
                    hour: '2-digit',
                    minute: '2-digit',
                    hourCycle: 'h23'
                  });
                  const isSwiped = swipedId === transaction.id;

                  return (
                    <article
                      key={transaction.id}
                      className={`history-transaction ${isSwiped ? 'is-swiped' : ''}`}
                      onTouchStart={(event) => {
                        if (isBalanceAdjustment) return;
                        touchStartX.current = event.touches.length === 1 ? event.touches[0].clientX : null;
                      }}
                      onTouchEnd={(event) => {
                        if (isBalanceAdjustment) return;
                        if (touchStartX.current === null) return;
                        const distance = event.changedTouches[0].clientX - touchStartX.current;
                        if (distance < -45) setSwipedId(transaction.id);
                        if (distance > 45) setSwipedId(null);
                        touchStartX.current = null;
                      }}
                    >
                      {!isBalanceAdjustment && (
                        <button
                          type="button"
                          className="history-swipe-delete"
                          aria-label={t.deleteTransaction}
                          disabled={deletingId === transaction.id}
                          onClick={() => {
                            setTransactionError(null);
                            setDeleteConfirmId(transaction.id);
                          }}
                        >
                          <Trash2 className="h-5 w-5" aria-hidden="true" />
                          <span className="text-[10px] font-semibold">{t.deleteTransaction}</span>
                        </button>
                      )}
                      <div className="history-transaction-content">
                        <div className="flex items-center justify-between gap-3 px-4 py-3">
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#e3e6eb] text-[#4b535b]">
                              {isBalanceAdjustment
                                ? <Settings2 className="h-4 w-4" aria-hidden="true" />
                                : getCategoryIcon(transaction.category)}
                            </div>
                            <div className="min-w-0">
                              <h3 className="truncate text-sm font-semibold text-[#252a30]">
                                {isBalanceAdjustment
                                  ? t.balanceAdjustmentTitle
                                  : transaction.source || getCategoryLabel(transaction.category, t)}
                              </h3>
                              <p className="truncate text-xs text-[#737d89]">
                                {isBalanceAdjustment
                                  ? [
                                      time,
                                      typeof transaction.balanceBefore === 'number'
                                        ? `${t.balanceBeforeLabel}: ${formatMoney(transaction.balanceBefore)}`
                                        : '',
                                      typeof transaction.balanceAfter === 'number'
                                        ? `${t.balanceAfterLabel}: ${formatMoney(transaction.balanceAfter)}`
                                        : ''
                                    ].filter(Boolean).join(' · ')
                                  : [time, getCategoryLabel(transaction.category, t), transaction.paymentMethod === 'credit-card'
                                    ? t.paymentMethodCard
                                    : transaction.paymentMethod === 'twint' ? t.paymentMethodTwint : t.paymentMethodCash,
                                  transaction.description].filter(Boolean).join(' · ')}
                              </p>
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <span className={`text-sm font-bold ${
                              isBalanceAdjustment ? 'text-[#4b535b]' : expense ? 'text-[#252a30]' : 'text-[#52796f]'
                            }`}>
                              {isBalanceAdjustment
                                ? formatMoney(transaction.balanceAfter)
                                : `${expense ? '−' : '+'} ${formatMoney(Math.abs(amount))}`}
                            </span>
                            <div className="flex items-center gap-1">
                              {!isBalanceAdjustment && (
                                <>
                                  <button
                                    type="button"
                                    className="history-icon-button history-desktop-delete"
                                    aria-label={t.deleteTransaction}
                                    title={t.deleteTransaction}
                                    disabled={deletingId === transaction.id}
                                    onClick={() => {
                                      setTransactionError(null);
                                      setDeleteConfirmId(transaction.id);
                                    }}
                                  >
                                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                                  </button>
                                  <button
                                    type="button"
                                    className="history-icon-button"
                                    aria-label={t.editTransaction}
                                    title={t.editTransaction}
                                    onClick={() => startEditing(transaction)}
                                  >
                                    <Pencil className="h-4 w-4" aria-hidden="true" />
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                        {!isBalanceAdjustment && editingId === transaction.id && (
                          <form
                            onSubmit={(event) => saveEdit(event, transaction.id)}
                            className="history-edit-form mx-4 mb-4 space-y-3"
                          >
                            <label className="block text-xs font-semibold text-[#4b535b]">
                              {t.transactionDateTimeLabel}
                              <input
                                type="datetime-local"
                                required
                                max={toLocalDateTimeValue(new Date())}
                                value={editTimestamp}
                                onChange={(event) => setEditTimestamp(event.target.value)}
                                className="mockup-pill-input mt-1 w-full px-3 py-2 text-sm"
                              />
                            </label>
                            <label className="block text-xs font-semibold text-[#4b535b]">
                              {t.sourceLabel}
                              <input
                                type="text"
                                value={editSource}
                                onChange={(event) => setEditSource(event.target.value)}
                                className="mockup-pill-input mt-1 w-full px-3 py-2 text-sm"
                              />
                            </label>
                            <label className="block text-xs font-semibold text-[#4b535b]">
                              {t.transactionAmountLabel}
                              <input
                                autoFocus
                                type="number"
                                step="0.01"
                                required
                                value={editAmount}
                                onChange={(event) => setEditAmount(event.target.value)}
                                className="mockup-pill-input mt-1 w-full px-3 py-2 text-sm"
                              />
                            </label>
                            <label className="block text-xs font-semibold text-[#4b535b]">
                              {t.transactionCategoryLabel}
                              <span className="relative mt-1 block">
                                <select
                                  required
                                  value={editCategory}
                                  onChange={(event) => setEditCategory(event.target.value)}
                                  className="mockup-pill-input w-full appearance-none px-3 py-2 pr-9 text-sm"
                                >
                                  {!CATEGORY_OPTIONS.some((category) => category.id === editCategory) && (
                                    <option value={editCategory}>{editCategory}</option>
                                  )}
                                  {CATEGORY_OPTIONS.map((category) => (
                                    <option key={category.id} value={category.id}>{t[category.labelKey]}</option>
                                  ))}
                                </select>
                                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#77808c]" aria-hidden="true" />
                              </span>
                            </label>
                            <label className="block text-xs font-semibold text-[#4b535b]">
                              {t.paymentMethodLabel}
                              <span className="relative mt-1 block">
                                <select
                                  required
                                  value={editPaymentMethod}
                                  onChange={(event) => {
                                    const method = PAYMENT_METHODS.find((option) => option === event.target.value);
                                    if (method) setEditPaymentMethod(method);
                                  }}
                                  className="mockup-pill-input w-full appearance-none px-3 py-2 pr-9 text-sm"
                                >
                                  <option value="credit-card">{t.paymentMethodCard}</option>
                                  <option value="twint">{t.paymentMethodTwint}</option>
                                  <option value="cash">{t.paymentMethodCash}</option>
                                </select>
                                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#77808c]" aria-hidden="true" />
                              </span>
                            </label>
                            <label className="block text-xs font-semibold text-[#4b535b]">
                              {t.transactionDescriptionLabel}
                              <input
                                type="text"
                                value={editDescription}
                                onChange={(event) => setEditDescription(event.target.value)}
                                className="mockup-pill-input mt-1 w-full px-3 py-2 text-sm"
                              />
                            </label>
                            {transactionError?.id === transaction.id && (
                              <p role="alert" className="text-xs font-medium text-[#b95353]">{transactionError.message}</p>
                            )}
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                className="history-icon-button"
                                aria-label={t.cancel}
                                title={t.cancel}
                                onClick={() => {
                                  setEditingId(null);
                                  setTransactionError(null);
                                }}
                              >
                                <X className="h-4 w-4" aria-hidden="true" />
                              </button>
                              <button type="submit" className="mockup-btn-primary px-4 py-2 text-xs" disabled={savingId === transaction.id}>
                                {savingId === transaction.id ? t.saving : t.save}
                              </button>
                            </div>
                          </form>
                        )}
                        {transactionError?.id === transaction.id && editingId !== transaction.id && (
                          <p role="alert" className="px-4 pb-3 text-xs font-medium text-[#b95353]">{transactionError.message}</p>
                        )}
                      </div>
                    </article>
                  );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
        </section>
      )}
      {deleteConfirmId && (
        <div
          className="settings-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !deletingId) setDeleteConfirmId(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-confirm-title"
            className="settings-dialog max-w-md"
          >
            <h2 id="delete-confirm-title" className="text-xl font-bold text-[#252a30]">
              {t.deleteConfirmTitle}
            </h2>
            <p className="mt-2 text-sm text-[#707883]">{t.deleteConfirmMessage}</p>
            {transactionError?.id === deleteConfirmId && (
              <p role="alert" className="mt-3 text-sm font-medium text-[#b95353]">{transactionError.message}</p>
            )}
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmId(null)}
                disabled={Boolean(deletingId)}
                className="settings-choice"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={() => deleteTransaction(deleteConfirmId)}
                disabled={deletingId === deleteConfirmId}
                className="mockup-btn-primary px-4 py-2 text-sm"
              >
                {deletingId === deleteConfirmId ? t.saving : t.deleteConfirmAction}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
