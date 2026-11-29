import React, { useState } from 'react';
import { useAuth } from '../AuthContext';
import { usePreferences } from '../PreferencesContext';
import { UserPlus, AlertCircle, ArrowRight } from 'lucide-react';

export const AuthModal: React.FC = () => {
  const { loginWithGoogle, loginWithEmail, registerWithEmail } = useAuth();
  const { t } = usePreferences();
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleGoogleLogin = async () => {
    setError(null);
    setLoading(true);
    try {
      await loginWithGoogle();
    } catch (err: any) {
      setError(err.message || 'Google Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (isRegister) {
        await registerWithEmail(email, password, name);
      } else {
        await loginWithEmail(email, password);
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center p-2 sm:p-4">
      <div className="w-full max-w-sm mockup-card p-6 sm:p-8 relative">
        
        {/* Header */}
        <div className="text-center mb-6">
          <img src={`${import.meta.env.BASE_URL}images/moneylog-logo.png`} alt="" className="mx-auto mb-3 h-14 w-14 object-contain" />
          <h2 className="text-2xl font-bold text-[#23272d] tracking-tight">
            Money<span className="text-[#b95353]">Log</span>
          </h2>
          <p className="text-xs text-[#707883] mt-1">
            {isRegister ? t.authSubRegister : t.authSubLogin}
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-2xl bg-[#b95353]/15 text-[#b95353] text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Google auth */}
        <button
          onClick={handleGoogleLogin}
          disabled={loading}
          type="button"
          className="w-full py-3 px-4 rounded-full bg-[#e3e6eb] hover:bg-[#dadfe6] text-[#252a30] font-semibold text-xs flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
          {t.authGoogle}
        </button>

        {/* Divider */}
        <div className="flex items-center gap-3 my-5">
          <div className="flex-1 h-[1px] bg-[#d5dae0]"></div>
          <span className="text-[11px] font-normal text-[#88909b] lowercase">
            {t.authOrEmail}
          </span>
          <div className="flex-1 h-[1px] bg-[#d5dae0]"></div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-3">
          {isRegister && (
            <div>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t.authNamePlaceholder}
                className="w-full mockup-pill-input px-4 py-3 text-xs placeholder-[#9098a3] transition-colors"
              />
            </div>
          )}

          <div>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t.authEmailPlaceholder}
              className="w-full mockup-pill-input px-4 py-3 text-xs placeholder-[#9098a3] transition-colors"
            />
          </div>

          <div>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t.authPasswordPlaceholder}
              className="w-full mockup-pill-input px-4 py-3 text-xs placeholder-[#9098a3] transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 mockup-btn-primary text-xs transition-transform active:scale-[0.99] cursor-pointer flex items-center justify-center gap-2 mt-4 shadow-sm"
          >
            {isRegister ? (
              <>
                <UserPlus className="w-4 h-4" />
                {t.authRegisterBtn}
              </>
            ) : (
              <>
                <span>{t.authLoginBtn}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Toggle Mode */}
        <div className="mt-5 text-center text-xs text-[#707883]">
          {isRegister ? (
            <>
              {t.authAlreadyHaveAccount}{' '}
              <button
                type="button"
                onClick={() => { setIsRegister(false); setError(null); }}
                className="text-[#b95353] font-semibold hover:underline cursor-pointer ml-1"
              >
                {t.authSignInHere}
              </button>
            </>
          ) : (
            <>
              {t.authNoAccount}{' '}
              <button
                type="button"
                onClick={() => { setIsRegister(true); setError(null); }}
                className="text-[#b95353] font-semibold hover:underline cursor-pointer ml-1"
              >
                {t.authRegisterFree}
              </button>
            </>
          )}
        </div>

      </div>
    </div>
  );
};
