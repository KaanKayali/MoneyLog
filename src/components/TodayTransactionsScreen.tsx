import React, { useEffect, useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, CalendarDays, Receipt } from 'lucide-react';
import { usePreferences } from '../PreferencesContext';
import type { Transaction } from '../types';

interface TodayTransactionsScreenProps {
  transactions: Transaction[];
}

export const TodayTransactionsScreen: React.FC<TodayTransactionsScreenProps> = ({ transactions }) => {
  const { t, language, formatMoney } = usePreferences();
  const [today, setToday] = useState(() => new Date());

  useEffect(() => {
    const now = new Date();
    const nextDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const timer = window.setTimeout(() => setToday(new Date()), nextDay.getTime() - now.getTime());
    return () => window.clearTimeout(timer);
  }, [today]);

  const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const startOfTomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1).getTime();

  const todayTransactions = useMemo(
    () => transactions
      .filter((transaction) => {
        const time = new Date(transaction.timestamp).getTime();
        return time >= startOfDay && time < startOfTomorrow;
      })
      .sort((a, b) => b.createdAt - a.createdAt),
    [transactions, startOfDay, startOfTomorrow]
  );

  const totals = todayTransactions.reduce((sum, transaction) => {
    if (transaction.amount < 0 || transaction.type === 'expense') {
      sum.expenses += Math.abs(transaction.amount);
    } else {
      sum.income += Math.abs(transaction.amount);
    }
    return sum;
  }, { expenses: 0, income: 0 });

  const locale = language === 'de' ? 'de-CH' : 'en-US';

  return (
    <div className="space-y-5">
      <header>
        <div className="flex items-center gap-2 text-sm font-semibold text-[#737d89]">
          <CalendarDays className="h-4 w-4" aria-hidden="true" />
          <span>{today.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
        </div>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#252a30]">{t.todayTitle}</h1>
      </header>

      <div className="grid grid-cols-2 gap-3">
        <div className="mockup-card p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[#737d89]">
            <ArrowUpRight className="h-4 w-4 text-[#b95353]" aria-hidden="true" />
            {t.todayExpense}
          </div>
          <div className="mt-2 text-lg font-bold text-[#252a30]">{formatMoney(totals.expenses)}</div>
        </div>
        <div className="mockup-card p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[#737d89]">
            <ArrowDownLeft className="h-4 w-4 text-[#52796f]" aria-hidden="true" />
            {t.todayIncome}
          </div>
          <div className="mt-2 text-lg font-bold text-[#252a30]">{formatMoney(totals.income)}</div>
        </div>
      </div>

      <section aria-label={t.todayTitle} className="space-y-3">
        {todayTransactions.length === 0 ? (
          <div className="mockup-card flex flex-col items-center px-6 py-12 text-center">
            <Receipt className="h-8 w-8 text-[#a3abb4]" aria-hidden="true" />
            <p className="mt-3 text-sm text-[#737d89]">{t.todayEmpty}</p>
          </div>
        ) : todayTransactions.map((transaction) => {
          const expense = transaction.amount < 0 || transaction.type === 'expense';
          const time = new Date(transaction.timestamp).toLocaleTimeString(locale, {
            hour: '2-digit',
            minute: '2-digit'
          });

          return (
            <article key={transaction.id} className="mockup-card flex items-center justify-between gap-4 p-4">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#e3e6eb] text-[#4b535b]">
                  <Receipt className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h2 className="truncate text-sm font-semibold text-[#252a30]">{transaction.source || transaction.category}</h2>
                  <p className="truncate text-xs text-[#737d89]">
                    {[transaction.category, transaction.description, time].filter(Boolean).join(' · ')}
                  </p>
                </div>
              </div>
              <span className={`shrink-0 text-sm font-bold ${expense ? 'text-[#252a30]' : 'text-[#52796f]'}`}>
                {expense ? '−' : '+'} {formatMoney(Math.abs(transaction.amount))}
              </span>
            </article>
          );
        })}
      </section>
    </div>
  );
};
