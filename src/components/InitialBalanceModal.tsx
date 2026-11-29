import React, { useState } from 'react';
import { useAuth } from '../AuthContext';
import { usePreferences } from '../PreferencesContext';
import { ChevronRight, Coins } from 'lucide-react';

export const InitialBalanceModal: React.FC = () => {
  const { updateBalance } = useAuth();
  const { t, currency, convertToCHF } = usePreferences();
  const [balance, setBalance] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(balance.replace(',', '.'));
    if (isNaN(num)) {
      setError('Please enter a valid amount');
      return;
    }

    setLoading(true);
    try {
      const chfValue = convertToCHF(num);
      await updateBalance(chfValue);
    } catch (err: any) {
      setError(err.message || 'Error saving balance');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
      <div className="w-full max-w-sm mockup-card p-6 sm:p-7 shadow-xl relative animate-in fade-in zoom-in-95 duration-200">
        
        <div className="w-12 h-12 rounded-2xl bg-[#41484f] text-white flex items-center justify-center mx-auto mb-3 shadow-sm">
          <Coins className="w-6 h-6 text-white" />
        </div>

        <h3 className="text-xl font-extrabold text-[#252a30] text-center tracking-tight">
          {t.initBalanceTitle}
        </h3>
        
        <p className="text-xs text-[#707883] text-center mt-1.5 mb-5 leading-relaxed">
          {t.initBalanceDesc}
        </p>

        {error && (
          <div className="mb-4 p-3 rounded-2xl bg-[#b95353]/15 text-[#b95353] text-xs font-semibold">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative flex items-center bg-[#e3e6eb] rounded-full px-5 py-3.5 focus-within:bg-[#dadfe6] transition-all">
            <input
              type="number"
              step="0.01"
              required
              placeholder={t.initBalancePlaceholder}
              value={balance}
              onChange={(e) => setBalance(e.target.value)}
              className="w-full bg-transparent text-[#252a30] font-bold text-base placeholder-[#9098a3] outline-none"
            />
            <span className="font-bold text-xs text-[#616872] pl-2">
              {currency}
            </span>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 px-6 mockup-btn-primary text-xs font-bold tracking-wide flex items-center justify-center gap-2 cursor-pointer shadow-md"
          >
            <span>{loading ? '...' : t.initBalanceBtn}</span>
            <ChevronRight className="w-4 h-4 stroke-[2.5]" />
          </button>
        </form>

        <p className="text-[11px] text-[#88909b] text-center mt-4">
          {t.initBalanceNote}
        </p>

      </div>
    </div>
  );
};
