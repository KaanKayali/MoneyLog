import React, { useState, useMemo } from 'react';
import { useAuth } from '../AuthContext';
import { usePreferences } from '../PreferencesContext';
import { CURRENCY_RATES, PAYMENT_METHODS, type FinancialTransaction, type PaymentMethod, type Transaction } from '../types';
import { getCategoryLabel, normalizeCategory } from '../categories';
import { 
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { 
  ArrowUpRight, 
  ArrowDownLeft, 
  TrendingUp, 
  Search,
  ChevronDown
} from 'lucide-react';

interface StatsScreenProps {
  transactions: Transaction[];
}

type Timeframe = 'all' | 'today' | 'thisWeek' | '7days' | '30days' | 'thisMonth';

interface BalancePoint {
  timestamp: number;
  balance: number;
}

const CATEGORY_CHART_COLORS = ['#b95353', '#52796f', '#738392', '#8d99a6', '#a9b3be', '#41484f'];

const getBalanceChange = (transaction: Transaction) => {
  if (transaction.type === 'balance-adjustment') {
    return transaction.balanceAfter - transaction.balanceBefore;
  }

  return transaction.amount < 0 || transaction.type === 'expense'
    ? -Math.abs(transaction.amount)
    : Math.abs(transaction.amount);
};

const getTransactionTimestamp = (transaction: Transaction) => {
  const timestamp = Date.parse(transaction.timestamp);
  return Number.isFinite(timestamp) ? timestamp : transaction.createdAt;
};

export const StatsScreen: React.FC<StatsScreenProps> = ({ transactions }) => {
  const { user, userProfile } = useAuth();
  const { 
    t, 
    language,
    currency, 
    formatMoney
  } = usePreferences();

  const [timeframe, setTimeframe] = useState<Timeframe>('thisMonth');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [predictionsOpen, setPredictionsOpen] = useState(false);

  const timeframeTransactions = useMemo(() => {
    const now = new Date();
    const startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (timeframe === 'thisWeek') {
      startDate.setDate(startDate.getDate() - ((startDate.getDay() + 6) % 7));
    } else if (timeframe === '7days') {
      startDate.setDate(startDate.getDate() - 6);
    } else if (timeframe === '30days') {
      startDate.setDate(startDate.getDate() - 29);
    } else if (timeframe === 'thisMonth') {
      startDate.setDate(1);
    }
    const endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);

    return transactions.filter(tItem => {
      const txDate = new Date(tItem.timestamp);
      return txDate < endDate && (timeframe === 'all' || txDate >= startDate);
    });
  }, [transactions, timeframe]);

  const filteredTransactions = useMemo(() => {
    if (!searchQuery.trim()) return timeframeTransactions;
    const query = searchQuery.toLowerCase();

    return timeframeTransactions.filter((transaction) =>
      transaction.type === 'balance-adjustment'
        ? t.balanceAdjustmentTitle.toLowerCase().includes(query)
        : transaction.source.toLowerCase().includes(query) ||
          transaction.description.toLowerCase().includes(query) ||
          transaction.category.toLowerCase().includes(query)
    );
  }, [timeframeTransactions, searchQuery, t.balanceAdjustmentTitle]);

  const periodFinancialTransactions = useMemo(
    () => timeframeTransactions.filter(
      (transaction): transaction is FinancialTransaction => transaction.type !== 'balance-adjustment'
    ),
    [timeframeTransactions]
  );

  const financialTransactions = useMemo(
    () => filteredTransactions.filter(
      (transaction): transaction is FinancialTransaction => transaction.type !== 'balance-adjustment'
    ),
    [filteredTransactions]
  );

  const prediction = useMemo(() => {
    const now = new Date();
    const dayInMs = 24 * 60 * 60 * 1000;
    const firstTransactionTimestamp = periodFinancialTransactions.reduce(
      (earliest, transaction) => Math.min(earliest, getTransactionTimestamp(transaction)),
      Number.POSITIVE_INFINITY
    );
    const periodDays = timeframe === '7days'
      ? 7
      : timeframe === '30days'
        ? 30
        : timeframe === 'today'
          ? 1
          : timeframe === 'thisWeek'
            ? (now.getDay() + 6) % 7 + 1
            : timeframe === 'thisMonth'
              ? now.getDate()
              : Number.isFinite(firstTransactionTimestamp)
                ? Math.max(1, (now.getTime() - firstTransactionTimestamp) / dayInMs)
                : 0;

    let income = 0;
    let expenses = 0;
    let weekdayIncome = 0;
    let weekdayExpenses = 0;
    let weekendIncome = 0;
    let weekendExpenses = 0;
    let weekdaysInPeriod = 0;
    let weekendDaysInPeriod = 0;

    const periodStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (timeframe === 'thisWeek') {
      periodStart.setDate(periodStart.getDate() - ((periodStart.getDay() + 6) % 7));
    } else if (timeframe === '7days') {
      periodStart.setDate(periodStart.getDate() - 6);
    } else if (timeframe === '30days') {
      periodStart.setDate(periodStart.getDate() - 29);
    } else if (timeframe === 'thisMonth') {
      periodStart.setDate(1);
    } else if (timeframe === 'all' && Number.isFinite(firstTransactionTimestamp)) {
      const firstTransactionDate = new Date(firstTransactionTimestamp);
      periodStart.setTime(new Date(
        firstTransactionDate.getFullYear(),
        firstTransactionDate.getMonth(),
        firstTransactionDate.getDate()
      ).getTime());
    }

    for (const date = new Date(periodStart); date <= now; date.setDate(date.getDate() + 1)) {
      if (date.getDay() === 0 || date.getDay() === 6) weekendDaysInPeriod += 1;
      else weekdaysInPeriod += 1;
    }

    periodFinancialTransactions.forEach((transaction) => {
      const amount = Math.abs(transaction.amount);
      const isWeekend = [0, 6].includes(new Date(transaction.timestamp).getDay());
      if (transaction.amount < 0 || transaction.type === 'expense') {
        expenses += amount;
        if (isWeekend) weekendExpenses += amount;
        else weekdayExpenses += amount;
      } else {
        income += amount;
        if (isWeekend) weekendIncome += amount;
        else weekdayIncome += amount;
      }
    });

    const dailyIncome = periodDays > 0 ? income / periodDays : 0;
    const dailyExpenses = periodDays > 0 ? expenses / periodDays : 0;
    const currentBalance = userProfile?.currentBalance ?? 0;
    const daysUntilMonthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate();
    const daysUntilDepletion = dailyExpenses > 0 && currentBalance > 0
      ? currentBalance / dailyExpenses
      : null;

    return {
      hasData: periodFinancialTransactions.length > 0,
      periodDays,
      dailyIncome,
      dailyExpenses,
      weekdayIncome: weekdaysInPeriod > 0 ? weekdayIncome / weekdaysInPeriod : 0,
      weekdayExpenses: weekdaysInPeriod > 0 ? weekdayExpenses / weekdaysInPeriod : 0,
      weekendIncome: weekendDaysInPeriod > 0 ? weekendIncome / weekendDaysInPeriod : 0,
      weekendExpenses: weekendDaysInPeriod > 0 ? weekendExpenses / weekendDaysInPeriod : 0,
      monthIncome: dailyIncome * 30,
      monthExpenses: dailyExpenses * 30,
      yearIncome: dailyIncome * 365,
      yearExpenses: dailyExpenses * 365,
      balanceInMonth: currentBalance + (dailyIncome - dailyExpenses) * 30,
      balanceAtMonthEnd: currentBalance + (dailyIncome - dailyExpenses) * daysUntilMonthEnd,
      balanceInYear: currentBalance + (dailyIncome - dailyExpenses) * 365,
      depletionDate: daysUntilDepletion === null
        ? null
        : new Date(now.getTime() + Math.ceil(daysUntilDepletion) * dayInMs),
      alreadyDepleted: currentBalance <= 0
    };
  }, [periodFinancialTransactions, timeframe, userProfile?.currentBalance]);

  // Totals calculations (in CHF base)
  const { totalExpenseCHF, totalIncomeCHF, netDiffMonth } = useMemo(() => {
    let expCHF = 0;
    let incCHF = 0;

    financialTransactions.forEach(tItem => {
      const isExp = tItem.amount < 0 || tItem.type === 'expense';
      const absCHF = Math.abs(tItem.amount);

      if (isExp) {
        expCHF += absCHF;
      } else {
        incCHF += absCHF;
      }
    });

    const netDiff = incCHF - expCHF;

    return {
      totalExpenseCHF: expCHF,
      totalIncomeCHF: incCHF,
      netDiffMonth: netDiff
    };
  }, [financialTransactions]);

  // Categories breakdown for Donut chart
  const categoryStats = useMemo(() => {
    const map: { [key: string]: number } = {};
    let totalExp = 0;

    financialTransactions.filter(tItem => tItem.amount < 0 || tItem.type === 'expense').forEach(tItem => {
      const converted = Math.abs(tItem.amount) * CURRENCY_RATES[currency];
      const category = normalizeCategory(tItem.category) ?? 'other';
      map[category] = (map[category] || 0) + converted;
      totalExp += converted;
    });

    // Muted Red / Muted Green / Slate / Gray palette for chart slices
    const SLICE_COLORS = ['#b95353', '#52796f', '#738392', '#8d99a6', '#a9b3be', '#41484f'];

    const sorted = Object.entries(map).map(([category, value], idx) => ({
      name: getCategoryLabel(category, t),
      value: parseFloat(value.toFixed(2)),
      percentage: totalExp > 0 ? Math.round((value / totalExp) * 100) : 0,
      color: SLICE_COLORS[idx % SLICE_COLORS.length]
    })).sort((a, b) => b.value - a.value);

    return sorted;
  }, [financialTransactions, currency, t]);

  const weekdayWeekendStats = useMemo(() => {
    const totals = new Map<string, { weekdays: number; weekend: number }>();

    financialTransactions.forEach((transaction) => {
      if (transaction.amount >= 0 && transaction.type !== 'expense') return;

      const category = normalizeCategory(transaction.category) ?? 'other';
      const total = totals.get(category) ?? { weekdays: 0, weekend: 0 };
      const day = new Date(transaction.timestamp).getDay();
      const amount = Math.abs(transaction.amount);

      if (day === 0 || day === 6) {
        total.weekend += amount;
      } else {
        total.weekdays += amount;
      }

      totals.set(category, total);
    });

    return Array.from(totals, ([category, amounts]) => ({
      key: category,
      category: getCategoryLabel(category, t),
      ...amounts,
      total: amounts.weekdays + amounts.weekend
    })).sort((a, b) => b.total - a.total);
  }, [financialTransactions, t]);

  const weekdayAverageStats = useMemo(() => {
    const now = new Date();
    const periodEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const periodStart = new Date(periodEnd);

    if (timeframe === 'thisWeek') {
      periodStart.setDate(periodStart.getDate() - ((periodStart.getDay() + 6) % 7));
    } else if (timeframe === '7days') {
      periodStart.setDate(periodStart.getDate() - 6);
    } else if (timeframe === '30days') {
      periodStart.setDate(periodStart.getDate() - 29);
    } else if (timeframe === 'thisMonth') {
      periodStart.setDate(1);
    } else if (timeframe === 'all') {
      const firstTransactionTimestamp = periodFinancialTransactions.reduce(
        (earliest, transaction) => Math.min(earliest, getTransactionTimestamp(transaction)),
        Number.POSITIVE_INFINITY
      );
      if (!Number.isFinite(firstTransactionTimestamp)) {
        return { data: [], categories: [], maxAverage: 0 };
      }
      const firstTransactionDate = new Date(firstTransactionTimestamp);
      periodStart.setFullYear(
        firstTransactionDate.getFullYear(),
        firstTransactionDate.getMonth(),
        firstTransactionDate.getDate()
      );
    }

    const weekdayCounts = Array.from({ length: 7 }, () => 0);
    for (const date = new Date(periodStart); date <= periodEnd; date.setDate(date.getDate() + 1)) {
      weekdayCounts[date.getDay()] += 1;
    }

    const expensesByCategory = new Map<string, number[]>();
    financialTransactions.forEach((transaction) => {
      if (transaction.amount >= 0 && transaction.type !== 'expense') return;

      const category = normalizeCategory(transaction.category) ?? 'other';
      const weekday = new Date(getTransactionTimestamp(transaction)).getDay();
      const totals = expensesByCategory.get(category) ?? Array.from({ length: 7 }, () => 0);
      totals[weekday] += Math.abs(transaction.amount);
      expensesByCategory.set(category, totals);
    });

    const categories = Array.from(expensesByCategory, ([key, amounts]) => ({
      key,
      name: getCategoryLabel(key, t),
      total: amounts.reduce((sum, amount) => sum + amount, 0),
      amounts
    })).sort((a, b) => b.total - a.total);
    const weekdayOrder = [1, 2, 3, 4, 5, 6, 0];
    const weekdayLabels = [
      t.weekdayMonday,
      t.weekdayTuesday,
      t.weekdayWednesday,
      t.weekdayThursday,
      t.weekdayFriday,
      t.weekdaySaturday,
      t.weekdaySunday
    ];
    const data: Array<Record<string, string | number>> = weekdayOrder.map((weekday, index) => ({
      day: weekdayLabels[index],
      ...Object.fromEntries(categories.map((category) => [
        category.key,
        weekdayCounts[weekday] > 0 ? category.amounts[weekday] / weekdayCounts[weekday] : 0
      ]))
    }));
    const maxAverage = data.reduce((maximum, day) => {
      const total = categories.reduce(
        (sum, category) => sum + Number(day[category.key] ?? 0),
        0
      );
      return Math.max(maximum, total);
    }, 0);

    return { data, categories, maxAverage };
  }, [financialTransactions, periodFinancialTransactions, timeframe, t]);

  const paymentMethodStats = useMemo(() => {
    const totals = new Map<PaymentMethod, number>();
    let totalExpenses = 0;

    financialTransactions.forEach((transaction) => {
      if (transaction.amount >= 0 && transaction.type !== 'expense') return;
      const amount = Math.abs(transaction.amount);
      totals.set(transaction.paymentMethod, (totals.get(transaction.paymentMethod) ?? 0) + amount);
      totalExpenses += amount;
    });

    const labels: Record<PaymentMethod, string> = {
      'credit-card': t.paymentMethodCard,
      twint: t.paymentMethodTwint,
      cash: t.paymentMethodCash
    };
    const colors: Record<PaymentMethod, string> = {
      'credit-card': '#738392',
      twint: '#52796f',
      cash: '#b95353'
    };

    return PAYMENT_METHODS.map((method) => {
      const amount = totals.get(method) ?? 0;
      return {
        method,
        label: labels[method],
        amount,
        percentage: totalExpenses > 0 ? Math.round((amount / totalExpenses) * 100) : 0,
        color: colors[method]
      };
    }).sort((a, b) => b.amount - a.amount);
  }, [financialTransactions, t]);

  const balanceHistoryPoints = useMemo<BalancePoint[]>(() => {
    const currentBalance = userProfile?.currentBalance;
    const profileCreatedAt = userProfile?.createdAt;
    if (currentBalance === undefined || !profileCreatedAt || transactions.length === 0) return [];

    const orderedTransactions = [...transactions].sort(
      (a, b) => getTransactionTimestamp(a) - getTransactionTimestamp(b)
    );
    let balance = currentBalance;
    for (let index = orderedTransactions.length - 1; index >= 0; index -= 1) {
      const transaction = orderedTransactions[index];
      if (transaction.type === 'balance-adjustment') {
        balance = transaction.balanceBefore;
      } else {
        balance -= getBalanceChange(transaction);
      }
    }
    const openingBalance = balance;

    const dailyBalances = new Map<string, { timestamp: number; balance: number }>();

    orderedTransactions.forEach((transaction) => {
      const timestamp = getTransactionTimestamp(transaction);
      const date = new Date(timestamp);
      const dayKey = [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, '0'),
        String(date.getDate()).padStart(2, '0')
      ].join('-');
      if (transaction.type === 'balance-adjustment') {
        balance = transaction.balanceAfter;
      } else {
        balance += getBalanceChange(transaction);
      }
      dailyBalances.set(dayKey, { timestamp, balance });
    });

    const firstTransactionTimestamp = getTransactionTimestamp(orderedTransactions[0]);
    const profileCreatedTimestamp = Date.parse(profileCreatedAt);
    const startTimestamp = Number.isFinite(profileCreatedTimestamp) && profileCreatedTimestamp < firstTransactionTimestamp
      ? profileCreatedTimestamp
      : firstTransactionTimestamp - 1;
    const points: BalancePoint[] = [{ timestamp: startTimestamp, balance: openingBalance }];

    dailyBalances.forEach(({ timestamp, balance: dailyBalance }) => {
      points.push({ timestamp, balance: dailyBalance });
    });

    return points;
  }, [transactions, userProfile?.currentBalance, userProfile?.createdAt]);

  const visibleBalancePoints = useMemo(() => {
    if (timeframe === 'all' || balanceHistoryPoints.length < 2) return balanceHistoryPoints;

    const cutoff = filteredTransactions.reduce(
      (earliest, transaction) => Math.min(earliest, getTransactionTimestamp(transaction)),
      Number.POSITIVE_INFINITY
    );
    if (!Number.isFinite(cutoff)) {
      return [balanceHistoryPoints[balanceHistoryPoints.length - 1]];
    }

    const firstVisibleIndex = balanceHistoryPoints.findIndex((point) => point.timestamp >= cutoff);

    if (firstVisibleIndex === -1) return [balanceHistoryPoints[balanceHistoryPoints.length - 1]];
    return balanceHistoryPoints.slice(Math.max(firstVisibleIndex - 1, 0));
  }, [balanceHistoryPoints, filteredTransactions, timeframe]);

  const trackingDates = useMemo(() => {
    const firstEntryTimestamp = transactions
      .filter((transaction) => transaction.type !== 'balance-adjustment')
      .reduce(
        (earliest, transaction) => Math.min(earliest, getTransactionTimestamp(transaction)),
        Number.POSITIVE_INFINITY
      );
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

  const locale = language === 'de' ? 'de-CH' : 'en-US';
  const formatTrackingDate = (timestamp: number | null) => timestamp === null
    ? t.trackingDateUnavailable
    : new Date(timestamp).toLocaleString(locale, {
      dateStyle: 'medium',
      timeStyle: 'short',
      hourCycle: 'h23'
    });
  const displayName = userProfile?.displayName || user?.displayName || user?.email?.split('@')[0];
  const balanceChartHeight = Math.max(240, Math.min(420, visibleBalancePoints.length * 28));
  const weekdayWeekendChartHeight = 300;

  const periodLabel = {
    all: t.timeframeAll,
    today: t.timeframeToday,
    thisWeek: t.timeframeWeek,
    thisMonth: t.timeframeMonth,
    '30days': t.timeframe30,
    '7days': t.timeframe7
  }[timeframe];

  return (
    <div className="w-full space-y-4">

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-[#252a30] sm:text-4xl">
            {displayName}
          </h1>
          <p className="mt-2 text-base font-semibold text-[#41484f] sm:text-lg">{t.statsTitle}</p>
          <p className="mt-1 text-sm text-[#77808c] sm:text-base">{t.statsSub}</p>
          <div className="mt-1 text-xs text-[#77808c]">
            <p>
              {t.firstTrackedEntry}: {formatTrackingDate(trackingDates.firstEntryTimestamp)}
            </p>
            <p>
              {t.lastBalanceAdjustment}: {formatTrackingDate(trackingDates.lastBalanceAdjustmentTimestamp)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="stats-search" className="sr-only">{t.searchPlaceholder}</label>
          <div className="relative min-w-0 flex-1 sm:w-60">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#88909b]" aria-hidden="true" />
            <input
              id="stats-search"
              type="search"
              placeholder={t.searchPlaceholder}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-full bg-[#edf0f4] py-3 pl-10 pr-4 text-sm text-[#252a30]"
            />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t.timeframeTitle}>
        {[
          { key: 'today' as const, label: t.timeframeToday },
          { key: 'thisWeek' as const, label: t.timeframeWeek },
          { key: 'thisMonth' as const, label: t.timeframeMonth },
          { key: '30days' as const, label: t.timeframe30 },
          { key: '7days' as const, label: t.timeframe7 },
          { key: 'all' as const, label: t.timeframeAll }
        ].map((tf) => (
          <button
            key={tf.key}
            type="button"
            onClick={() => setTimeframe(tf.key)}
            aria-pressed={timeframe === tf.key}
            className={`rounded-full px-3 py-2 text-[11px] font-semibold transition-colors ${
              timeframe === tf.key
                ? 'bg-[#41484f] text-white'
                : 'bg-[#e3e6eb] text-[#616872] hover:bg-[#dadfe6]'
            }`}
          >
            {tf.label}
          </button>
        ))}
      </div>

      {/* Current balance */}
      <div className="balance-hero p-6 sm:p-7 relative overflow-hidden">
        {/* Subtle wavy chart background line */}
        <div className="absolute inset-0 h-full w-full pointer-events-none opacity-20">
          <svg className="h-full w-full" viewBox="0 0 200 60" fill="none" preserveAspectRatio="none">
            <path d="M0,45 C40,40 60,15 100,28 C140,40 160,10 200,5 L200,60 L0,60 Z" fill="white" />
            <path d="M0,45 C40,40 60,15 100,28 C140,40 160,10 200,5" stroke="white" strokeWidth="2.5" />
          </svg>
        </div>

        <div className="relative z-10 flex items-start justify-between">
          <div>
            <span className="text-xs sm:text-sm font-medium text-[#c0c7d0] block mb-1">
              {t.currentBalance}
            </span>
            <div className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
              {formatMoney(userProfile?.currentBalance ?? 0)}
            </div>
          </div>
          <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white">
            <TrendingUp className="w-4 h-4" />
          </div>
        </div>

        <div className={`relative z-10 mt-4 flex items-center gap-1.5 text-xs font-semibold ${netDiffMonth >= 0 ? 'text-[#a3d9c9]' : 'text-[#f2b0ad]'}`}>
          <span>{netDiffMonth >= 0 ? '↑' : '↓'}</span>
          <span>
            {netDiffMonth >= 0 ? '+' : '-'} {formatMoney(Math.abs(netDiffMonth))} · {periodLabel}
          </span>
        </div>
      </div>

      {/* 2. SPENT & EARNED STATS TILES (MOCKUP 2-COL) */}
      <div className="grid grid-cols-2 gap-3.5">
        
        {/* Total Spent (Muted Red) */}
        <div className="mockup-card p-4 sm:p-5 flex flex-col justify-between">
          <div className="flex items-center gap-2.5 mb-2">
            <div className="w-8 h-8 rounded-full bg-[#b95353] text-white flex items-center justify-center shrink-0 shadow-2xs">
              <ArrowUpRight className="w-4 h-4" />
            </div>
            <span className="text-xs font-semibold text-[#616872] leading-tight">
              {t.cardExpenses}
            </span>
          </div>
          <div>
            <div className="text-lg sm:text-xl font-bold text-[#252a30]">
              {formatMoney(totalExpenseCHF)}
            </div>
            <div className="text-[11px] font-medium text-[#b95353] mt-0.5 flex items-center gap-0.5">
              <span>↓</span>
              <span>{t.inChosenPeriod}</span>
            </div>
          </div>
        </div>

        {/* Total Earned (Muted Green) */}
        <div className="mockup-card p-4 sm:p-5 flex flex-col justify-between">
          <div className="flex items-center gap-2.5 mb-2">
            <div className="w-8 h-8 rounded-full bg-[#52796f] text-white flex items-center justify-center shrink-0 shadow-2xs">
              <ArrowDownLeft className="w-4 h-4" />
            </div>
            <span className="text-xs font-semibold text-[#616872] leading-tight">
              {t.cardIncome}
            </span>
          </div>
          <div>
            <div className="text-lg sm:text-xl font-bold text-[#252a30]">
              {formatMoney(totalIncomeCHF)}
            </div>
            <div className="text-[11px] font-medium text-[#52796f] mt-0.5 flex items-center gap-0.5">
              <span>↑</span>
              <span>{t.inChosenPeriod}</span>
            </div>
          </div>
        </div>

      </div>

      <section className="mockup-card overflow-hidden">
        <button
          type="button"
          className="flex w-full items-center justify-between gap-3 p-4 text-left sm:p-5"
          aria-expanded={predictionsOpen}
          aria-controls="stats-predictions"
          onClick={() => setPredictionsOpen((open) => !open)}
        >
          <div>
            <h2 className="text-sm font-bold text-[#252a30]">{t.predictionsTitle}</h2>
            <p className="mt-1 text-xs text-[#737d89]">{t.predictionsSub}</p>
          </div>
          <ChevronDown
            className={`h-5 w-5 shrink-0 text-[#737d89] transition-transform ${predictionsOpen ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </button>
        {predictionsOpen && (
          <div id="stats-predictions" className="space-y-4 border-t border-[#e2e6eb] p-4 sm:p-5">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-[#edf0f4] p-3">
                <p className="text-[11px] font-medium text-[#737d89]">{t.averageMonthlyExpenses}</p>
                <p className="mt-1 text-sm font-bold text-[#b95353]">{formatMoney(prediction.monthExpenses)}</p>
              </div>
              <div className="rounded-2xl bg-[#edf0f4] p-3">
                <p className="text-[11px] font-medium text-[#737d89]">{t.averageYearlyExpenses}</p>
                <p className="mt-1 text-sm font-bold text-[#b95353]">{formatMoney(prediction.yearExpenses)}</p>
              </div>
            </div>
            {!prediction.hasData ? (
              <p className="text-xs text-[#737d89]">{t.predictionsNoData}</p>
            ) : (
              <>
                <p className="text-xs text-[#737d89]">
                  {t.predictionsBasis}: {periodLabel} ({Math.ceil(prediction.periodDays)} {t.daysLabel})
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-[#edf0f4] p-3">
                    <p className="text-[11px] font-medium text-[#737d89]">{t.predictionsDailyIncome}</p>
                    <p className="mt-1 text-sm font-bold text-[#52796f]">{formatMoney(prediction.dailyIncome)}</p>
                  </div>
                  <div className="rounded-2xl bg-[#edf0f4] p-3">
                    <p className="text-[11px] font-medium text-[#737d89]">{t.predictionsDailyExpenses}</p>
                    <p className="mt-1 text-sm font-bold text-[#b95353]">{formatMoney(prediction.dailyExpenses)}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-[#edf0f4] p-3">
                    <p className="text-[11px] font-medium text-[#737d89]">{t.predictionsWeekdayIncome}</p>
                    <p className="mt-1 text-sm font-bold text-[#52796f]">{formatMoney(prediction.weekdayIncome)}</p>
                  </div>
                  <div className="rounded-2xl bg-[#edf0f4] p-3">
                    <p className="text-[11px] font-medium text-[#737d89]">{t.predictionsWeekdayExpenses}</p>
                    <p className="mt-1 text-sm font-bold text-[#b95353]">{formatMoney(prediction.weekdayExpenses)}</p>
                  </div>
                  <div className="rounded-2xl bg-[#edf0f4] p-3">
                    <p className="text-[11px] font-medium text-[#737d89]">{t.predictionsWeekendIncome}</p>
                    <p className="mt-1 text-sm font-bold text-[#52796f]">{formatMoney(prediction.weekendIncome)}</p>
                  </div>
                  <div className="rounded-2xl bg-[#edf0f4] p-3">
                    <p className="text-[11px] font-medium text-[#737d89]">{t.predictionsWeekendExpenses}</p>
                    <p className="mt-1 text-sm font-bold text-[#b95353]">{formatMoney(prediction.weekendExpenses)}</p>
                  </div>
                </div>
                <div className="rounded-2xl border border-[#e2e6eb] p-3">
                  <p className="text-xs font-semibold text-[#4b535b]">{t.predictionsBalanceMonthEnd}</p>
                  <p className="mt-1 text-sm font-bold text-[#252a30]">{formatMoney(prediction.balanceAtMonthEnd)}</p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl bg-[#edf0f4] p-3">
                    <p className="text-xs font-bold text-[#252a30]">{t.predictionsMonth}</p>
                    <p className="mt-2 text-[11px] text-[#737d89]">
                      {t.predictionsEstimatedIncome}: {formatMoney(prediction.monthIncome)}
                    </p>
                    <p className="mt-2 text-sm font-bold text-[#252a30]">
                      {t.predictionsBalance}: {formatMoney(prediction.balanceInMonth)}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#edf0f4] p-3">
                    <p className="text-xs font-bold text-[#252a30]">{t.predictionsYear}</p>
                    <p className="mt-2 text-[11px] text-[#737d89]">
                      {t.predictionsEstimatedIncome}: {formatMoney(prediction.yearIncome)}
                    </p>
                    <p className="mt-2 text-sm font-bold text-[#252a30]">
                      {t.predictionsBalance}: {formatMoney(prediction.balanceInYear)}
                    </p>
                  </div>
                </div>
                <div className="rounded-2xl border border-[#e2e6eb] p-3">
                  <p className="text-xs font-semibold text-[#4b535b]">{t.predictionsNoIncome}</p>
                  <p className="mt-1 text-sm font-bold text-[#252a30]">
                    {prediction.alreadyDepleted
                      ? t.predictionsAlreadyDepleted
                      : prediction.depletionDate
                        ? prediction.depletionDate.toLocaleDateString(locale, {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric'
                          })
                        : t.predictionsNoDepletion}
                  </p>
                </div>
                <p className="text-[11px] text-[#88909b]">{t.predictionsAdjustmentNote}</p>
              </>
            )}
          </div>
        )}
      </section>

      {/* Spending by category */}
      <div className="grid grid-cols-1 gap-3.5">
        
        {/* Left: Top Categories Donut Chart */}
        <div className="mockup-card p-4 sm:p-5 flex flex-col">
          <div className="flex items-center gap-1.5 mb-3 text-xs font-bold text-[#252a30]">
            <span className="w-3.5 h-3.5 flex items-center justify-center">
              <span className="inline-block w-1.5 h-3 bg-[#b95353] rounded-xs mr-0.5"></span>
              <span className="inline-block w-1.5 h-2 bg-[#52796f] rounded-xs"></span>
            </span>
            <span>{t.chartCategoriesTitle}</span>
          </div>

          {categoryStats.length === 0 ? (
            <p className="py-5 text-center text-xs text-[#88909b]">{t.chartNoExpenses}</p>
          ) : <div className="flex items-center justify-between gap-2 my-auto">
            {/* Donut Chart */}
            <div className="w-24 h-24 shrink-0 relative flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryStats}
                    innerRadius={22}
                    outerRadius={40}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {categoryStats.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => formatMoney(Number(value))} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Legend with percentages */}
            <div className="flex-1 space-y-1.5 pl-1">
              {categoryStats.map((cat) => (
                <div
                  key={cat.name}
                  className="flex items-center justify-between px-1 py-0.5 text-[11px]"
                >
                  <div className="flex min-w-0 items-start gap-1.5">
                    <span 
                      className="w-2 h-2 rounded-full shrink-0" 
                      style={{ backgroundColor: cat.color }} 
                    />
                    <span className="min-w-0 whitespace-normal break-words leading-tight text-[#4b535b]">{cat.name}</span>
                  </div>
                  <span className="font-bold text-[#252a30]">{cat.percentage}%</span>
                </div>
              ))}
            </div>
          </div>}
        </div>

      </div>

      <section className="mockup-card space-y-3 p-4 sm:p-5" aria-labelledby="payment-method-stats-title">
        <div>
          <h2 id="payment-method-stats-title" className="text-sm font-bold text-[#252a30]">
            {t.paymentMethodStatsTitle}
          </h2>
          <p className="mt-1 text-xs text-[#737d89]">{t.paymentMethodStatsSub}</p>
        </div>
        <div className="space-y-3">
          {paymentMethodStats.map((entry) => (
            <div key={entry.method}>
              <div className="mb-1 flex items-center justify-between gap-3 text-xs">
                <span className="font-medium text-[#4b535b]">{entry.label}</span>
                <span className="font-bold text-[#252a30]">{entry.percentage}%</span>
              </div>
              <div
                className="h-2 overflow-hidden rounded-full bg-[#e3e6eb]"
                role="img"
                aria-label={`${entry.label}: ${entry.percentage}%`}
              >
                <div
                  className="h-full rounded-full transition-[width]"
                  style={{ width: `${entry.percentage}%`, backgroundColor: entry.color }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mockup-card space-y-4 p-4 sm:p-5" aria-labelledby="weekday-weekend-title">
        <h2 id="weekday-weekend-title" className="text-sm font-bold text-[#252a30]">
          {t.weekdayWeekendTitle}
        </h2>
        {weekdayWeekendStats.length === 0 ? (
          <p className="py-4 text-center text-xs text-[#88909b]">{t.chartNoExpenses}</p>
        ) : (
          <div className="w-full min-w-0">
            <ResponsiveContainer width="100%" height={weekdayWeekendChartHeight}>
              <BarChart
                data={[
                  {
                    dayType: t.weekdays,
                    ...Object.fromEntries(weekdayWeekendStats.map((entry) => [entry.key, entry.weekdays]))
                  },
                  {
                    dayType: t.weekend,
                    ...Object.fromEntries(weekdayWeekendStats.map((entry) => [entry.key, entry.weekend]))
                  }
                ]}
                barCategoryGap="45%"
                margin={{ top: 8, right: 12, bottom: 8, left: 0 }}
              >
                <CartesianGrid vertical={false} stroke="#e2e6eb" />
                <XAxis
                  type="category"
                  dataKey="dayType"
                  tick={{ fill: '#4b535b', fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  type="number"
                  tickFormatter={(value) => formatMoney(Number(value))}
                  tick={{ fill: '#737d89', fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  formatter={(value, name) => [formatMoney(Number(value)), String(name)]}
                  cursor={{ fill: 'rgba(255,255,255,0.45)' }}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                {weekdayWeekendStats.map((entry, index) => (
                  <Bar
                    key={entry.key}
                    dataKey={entry.key}
                    name={entry.category}
                    stackId="categories"
                    fill={CATEGORY_CHART_COLORS[index % CATEGORY_CHART_COLORS.length]}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      <section className="mockup-card space-y-3 p-4 sm:p-5" aria-labelledby="weekday-average-title">
        <div>
          <h2 id="weekday-average-title" className="text-sm font-bold text-[#252a30]">
            {t.weekdayAverageTitle}
          </h2>
          <p className="mt-1 text-xs text-[#737d89]">{t.weekdayAverageSub}</p>
        </div>
        {weekdayAverageStats.categories.length === 0 ? (
          <p className="py-4 text-center text-xs text-[#88909b]">{t.chartNoExpenses}</p>
        ) : (
          <div className="w-full min-w-0">
            <ResponsiveContainer width="100%" height={320}>
              <BarChart
                data={weekdayAverageStats.data}
                margin={{ top: 8, right: 12, bottom: 8, left: 0 }}
              >
                <CartesianGrid vertical={false} stroke="#e2e6eb" />
                <XAxis
                  type="category"
                  dataKey="day"
                  interval={0}
                  tick={{ fill: '#4b535b', fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  type="number"
                  domain={[0, weekdayAverageStats.maxAverage]}
                  tickFormatter={(value) => formatMoney(Number(value))}
                  tick={{ fill: '#737d89', fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  formatter={(value, name) => [formatMoney(Number(value)), String(name)]}
                  cursor={{ fill: 'rgba(255,255,255,0.45)' }}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                {weekdayAverageStats.categories.map((category, index) => (
                  <Bar
                    key={category.key}
                    dataKey={category.key}
                    name={category.name}
                    stackId="weekday-average"
                    fill={CATEGORY_CHART_COLORS[index % CATEGORY_CHART_COLORS.length]}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      <section className="mockup-card space-y-3 p-4 sm:p-5" aria-labelledby="balance-history-title">
        <div>
          <h2 id="balance-history-title" className="text-sm font-bold text-[#252a30]">{t.balanceHistoryTitle}</h2>
          <p className="mt-1 text-xs text-[#737d89]">{t.balanceHistorySub}</p>
        </div>
        {visibleBalancePoints.length === 0 ? (
          <p className="py-8 text-center text-xs text-[#88909b]">{t.balanceHistoryEmpty}</p>
        ) : (
          <div className="w-full min-w-0">
            <ResponsiveContainer width="100%" height={balanceChartHeight}>
              <LineChart
                data={visibleBalancePoints}
                margin={{ top: 12, right: 12, bottom: 4, left: 8 }}
              >
                <CartesianGrid stroke="#e2e6eb" strokeDasharray="3 4" />
                <XAxis
                  dataKey="timestamp"
                  type="number"
                  domain={['dataMin', 'dataMax']}
                  tickFormatter={(value) => new Date(Number(value)).toLocaleDateString(locale, {
                    day: '2-digit',
                    month: 'short'
                  })}
                  tick={{ fill: '#737d89', fontSize: 11 }}
                  tickLine={false}
                  axisLine={{ stroke: '#cbd2da' }}
                  minTickGap={24}
                />
                <YAxis
                  width={76}
                  tickFormatter={(value) => formatMoney(Number(value))}
                  tick={{ fill: '#737d89', fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  labelFormatter={(value) => new Date(Number(value)).toLocaleDateString(locale, {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric'
                  })}
                  formatter={(value) => [formatMoney(Number(value)), t.currentBalance]}
                  contentStyle={{
                    border: '1px solid #e2e6eb',
                    borderRadius: 12,
                    backgroundColor: '#fff',
                    fontSize: 12
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="balance"
                  name={t.currentBalance}
                  stroke="#52796f"
                  strokeWidth={3}
                  dot={{ r: 3, fill: '#fff', strokeWidth: 2 }}
                  activeDot={{ r: 6, fill: '#fff', stroke: '#52796f', strokeWidth: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

    </div>
  );
};
