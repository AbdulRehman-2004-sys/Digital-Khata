import React, { useState } from 'react';
import { useKhataStore } from '../store/khataStore';
import { Lock, Mail, Loader2, LogIn, ShieldAlert, Eye, EyeOff } from 'lucide-react';

export const LoginView: React.FC = () => {
  const { settings, login, isLoggingIn, loginError } = useKhataStore();
  const shopName = settings.shopName || 'Taimoor Akram & Brother';
  const shopLogo = settings.shopLogo;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [clientError, setClientError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setClientError(null);

    const cleanEmail = email.trim();
    const cleanPassword = password;

    if (!cleanEmail || !cleanPassword) {
      setClientError('Please enter both email and password.');
      return;
    }

    await login(cleanEmail, cleanPassword);
  };

  const displayedError = clientError || loginError;

  return (
    <div className="fixed inset-0 bg-[#0B0F17] text-slate-100 flex items-center justify-center p-4 z-40 select-none">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-300">
        {/* Header with Centralized Branding */}
        <div className="p-8 border-b border-slate-800/80 bg-slate-950/60 text-center flex flex-col items-center">
          <div className="relative mb-4">
            {shopLogo ? (
              <img
                src={shopLogo}
                alt={shopName}
                className="w-16 h-16 rounded-xl object-cover border border-slate-700 shadow-lg bg-slate-900"
              />
            ) : (
              <div className="w-16 h-16 rounded-xl bg-emerald-600 border border-emerald-500 flex items-center justify-center font-bold text-2xl text-white shadow-lg">
                {shopName.charAt(0).toUpperCase()}
              </div>
            )}
          </div>

          <h1 className="font-extrabold text-xl text-white tracking-tight leading-snug break-words max-w-xs">
            {shopName}
          </h1>
          <p className="text-xs font-semibold text-emerald-400 mt-1 uppercase tracking-wider">
            Iron Merchants • Khata Application
          </p>
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="p-8 space-y-5">
          {displayedError && (
            <div className="bg-rose-950/60 border border-rose-900/80 text-rose-300 text-xs font-semibold p-3.5 rounded-xl flex items-start gap-2.5 animate-in fade-in">
              <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{displayedError}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wide mb-1.5">
              Email Address *
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
              <input
                type="email"
                required
                disabled={isLoggingIn}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@example.com"
                className="w-full pl-10 pr-4 py-2.5 bg-slate-800/90 border border-slate-700/80 rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition disabled:opacity-50"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wide mb-1.5">
              Password *
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                disabled={isLoggingIn}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-10 py-2.5 bg-slate-800/90 border border-slate-700/80 rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition disabled:opacity-50"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3.5 top-3 text-slate-500 hover:text-slate-300 transition focus:outline-none"
                title={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm rounded-xl shadow-lg transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoggingIn ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>Login</span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* Footer */}
        <div className="px-8 py-4 bg-slate-950/80 border-t border-slate-800 text-center">
          <p className="text-[11px] text-slate-500">
            Offline Desktop Ledger System • Developed By Abdul Rehman
          </p>
        </div>
      </div>
    </div>
  );
};
