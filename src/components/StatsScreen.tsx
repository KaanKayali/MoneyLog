import React, { useState, useMemo } from 'react';
import { useAuth } from '../AuthContext';
import { usePreferences } from '../PreferencesContext';
import { CURRENCY_RATES, type Transaction } from '../types';
import { 
  PieChart, 
  Pie, 
  Cell,
  ResponsiveContainer
} from 'recharts';
import { 
  ArrowUpRight, 
  ArrowDownLeft, 
  TrendingUp, 
  ChevronRight, 
  Utensils, 
  ShoppingBag, 
  Train, 
  Home, 
  Sparkles, 
  HeartPulse, 
  CreditCard, 
  CircleDot,
  Calendar,
  Search
} from 'lucide-react';

interface StatsScreenProps {
  transactions: Transaction[];
}

type Timeframe = 'all' | '7days' | '30days' | 'thisMonth';

export const StatsScreen: React.FC<StatsScreenProps> = ({ transactions }) => {
  const { userProfile } = useAuth();
  const { 
    t, 
    language, 
    currency, 
    formatMoney, 
    convertFromCHF
  } = usePreferences();

  const [timeframe, setTimeframe] = useState<Timeframe>('thisMonth');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showAllRecent, setShowAllRecent] = useState<boolean>(false);

  // Filter transactions
  const filteredTransactions = useMemo(() => {
    const now = new Date();
    return transactions.filter(tItem => {
      const txDate = new Date(tItem.timestamp);
      
      if (timeframe === '7days') {
        const diffDays = (now.getTime() - txDate.getTime()) / (1000 * 3600 * 24);
        if (diffDays > 7) return false;
      } else if (timeframe === '30days') {
        const diffDays = (now.getTime() - txDate.getTime()) / (1000 * 3600 * 24);
        if (diffDays > 30) return false;
      } else if (timeframe === 'thisMonth') {
        if (txDate.getMonth() !== now.getMonth() || txDate.getFullYear() !== now.getFullYear()) {
          return false;
        }
      }

      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase();
        return (
          tItem.source.toLowerCase().includes(q) ||
          tItem.description.toLowerCase().includes(q) ||
          tItem.category.toLowerCase().includes(q)
        );
      }

      return true;
    });
  }, [transactions, timeframe, searchQuery]);

  // Totals calculations (in CHF base)
  const { totalExpenseCHF, totalIncomeCHF, netDiffMonth } = useMemo(() => {
    let expCHF = 0;
    let incCHF = 0;

    filteredTransactions.forEach(tItem => {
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
  }, [filteredTransactions]);

  // Categories breakdown for Donut chart
  const categoryStats = useMemo(() => {
    const map: { [key: string]: number } = {};
    let totalExp = 0;

    filteredTransactions.filter(tItem => tItem.amount < 0 || tItem.type === 'expense').forEach(tItem => {
      const converted = Math.abs(tItem.amount) * CURRENCY_RATES[currency];
      map[tItem.category] = (map[tItem.category] || 0) + converted;
      totalExp += converted;
    });

    // Muted Red / Muted Green / Slate / Gray palette for chart slices
    const SLICE_COLORS = ['#b95353', '#52796f', '#738392', '#8d99a6', '#a9b3be', '#41484f'];

    const sorted = Object.entries(map).map(([name, value], idx) => ({
      name,
      value: parseFloat(value.toFixed(2)),
      percentage: totalExp > 0 ? Math.round((value / totalExp) * 100) : 0,
      color: SLICE_COLORS[idx % SLICE_COLORS.length]
    })).sort((a, b) => b.value - a.value);

    return sorted;
  }, [filteredTransactions, currency]);

  // Category Icon helper
  const getCategoryIcon = (catName: string) => {
    const lower = catName.toLowerCase();
    if (lower.includes('essen') || lower.includes('food') || lower.includes('drink')) {
      return <Utensils className="w-4 h-4 text-[#707883]" />;
    }
    if (lower.includes('shop') || lower.includes('einkauf')) {
      return <ShoppingBag className="w-4 h-4 text-[#707883]" />;
    }
    if (lower.includes('transport') || lower.includes('zug') || lower.includes('reise') || lower.includes('sbb')) {
      return <Train className="w-4 h-4 text-[#707883]" />;
    }
    if (lower.includes('wohn') || lower.includes('haus') || lower.includes('living')) {
      return <Home className="w-4 h-4 text-[#707883]" />;
    }
    if (lower.includes('gesund') || lower.includes('health') || lower.includes('arzt')) {
      return <HeartPulse className="w-4 h-4 text-[#707883]" />;
    }
    if (lower.includes('abo') || lower.includes('sub')) {
      return <CreditCard className="w-4 h-4 text-[#707883]" />;
    }
    if (lower.includes('freizeit') || lower.includes('leisure')) {
      return <Sparkles className="w-4 h-4 text-[#707883]" />;
    }
    return <CircleDot className="w-4 h-4 text-[#707883]" />;
  };

  const displayedRecent = showAllRecent 
    ? filteredTransactions 
    : filteredTransactions.slice(0, 4);
  const periodLabel = {
    all: t.timeframeAll,
    thisMonth: t.timeframeMonth,
    '30days': t.timeframe30,
    '7days': t.timeframe7
  }[timeframe];

  return (
    <div className="w-full space-y-4">

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#252a30]">{t.statsTitle}</h1>
          <p className="mt-1 text-xs text-[#77808c]">{t.statsSub}</p>
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="stats-search" className="sr-only">{t.searchPlaceholder}</label>
          <div className="relative min-w-0 flex-1 sm:w-52">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#88909b]" aria-hidden="true" />
            <input
              id="stats-search"
              type="search"
              placeholder={t.searchPlaceholder}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-full bg-[#edf0f4] py-2.5 pl-9 pr-4 text-xs text-[#252a30]"
            />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t.timeframeTitle}>
        {[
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
        <div className="absolute right-0 bottom-0 top-0 w-2/3 pointer-events-none opacity-20 flex items-center justify-end pr-2">
          <svg className="w-full h-28" viewBox="0 0 200 60" fill="none" preserveAspectRatio="none">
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

      {/* 3. TOP CATEGORIES & RECENT TRANSACTIONS (MOCKUP 2-COL DESKTOP / ROW MOBILE) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        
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
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Legend with percentages */}
            <div className="flex-1 space-y-1.5 pl-1">
              {categoryStats.slice(0, 4).map((cat, i) => (
                <div key={i} className="flex items-center justify-between text-[11px]">
                  <div className="flex items-center gap-1.5 truncate max-w-[85px]">
                    <span 
                      className="w-2 h-2 rounded-full shrink-0" 
                      style={{ backgroundColor: cat.color }} 
                    />
                    <span className="text-[#4b535b] truncate">{cat.name}</span>
                  </div>
                  <span className="font-bold text-[#252a30]">{cat.percentage}%</span>
                </div>
              ))}
            </div>
          </div>}
        </div>

        {/* Right: Recent Transactions List */}
        <div className="mockup-card p-4 sm:p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#252a30]">
              <Calendar className="w-3.5 h-3.5 text-[#707883]" />
              <span>{t.recentTransactions}</span>
            </div>
            <button
              type="button"
              onClick={() => setShowAllRecent(!showAllRecent)}
              aria-expanded={showAllRecent}
              className="text-[11px] font-semibold text-[#707883] hover:text-[#252a30] flex items-center gap-0.5 cursor-pointer"
            >
              <span>{showAllRecent ? t.showLess : t.seeAll}</span>
              <ChevronRight className="w-3 h-3" />
            </button>
          </div>

          <div className="space-y-3">
            {displayedRecent.length === 0 ? (
              <p className="text-xs text-[#88909b] py-4 text-center">
                {t.noTransactionsYet}
              </p>
            ) : (
              displayedRecent.map((tx) => {
                const isTxExpense = tx.amount < 0 || tx.type === 'expense';
                const txDate = new Date(tx.timestamp);
                const isToday = new Date().toDateString() === txDate.toDateString();
                const locale = language === 'de' ? 'de-CH' : 'en-US';
                const timeStr = txDate.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
                const dateLabel = isToday
                  ? `${language === 'de' ? 'Heute' : 'Today'}, ${timeStr}`
                  : txDate.toLocaleDateString(locale, { day: '2-digit', month: '2-digit' });

                return (
                  <div key={tx.id} className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 truncate">
                      <div className="w-7 h-7 rounded-full bg-[#e3e6eb] flex items-center justify-center shrink-0">
                        {getCategoryIcon(tx.category)}
                      </div>
                      <div className="truncate">
                        <div className="text-xs font-semibold text-[#252a30] truncate">
                          {tx.category || tx.source}
                        </div>
                        <div className="text-[10px] text-[#88909b]">
                          {dateLabel}
                        </div>
                      </div>
                    </div>

                    <div className={`text-xs font-bold shrink-0 text-right ${
                      isTxExpense ? 'text-[#252a30]' : 'text-[#52796f]'
                    }`}>
                      {isTxExpense ? '- ' : '+ '}{currency} {convertFromCHF(Math.abs(tx.amount)).toFixed(2)}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

      </div>

    </div>
  );
};
