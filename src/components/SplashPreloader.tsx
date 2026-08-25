import React from 'react';
import { useKhataStore } from '../store/khataStore';
import { Loader2 } from 'lucide-react';

export const SplashPreloader: React.FC = () => {
  const { settings } = useKhataStore();
  const shopName = settings.shopName || 'Taimoor Akram & Brother';
  const shopLogo = settings.shopLogo;

  return (
    <div className="fixed inset-0 bg-[#0B0F17] text-slate-100 flex flex-col items-center justify-center p-6 z-50 select-none">
      <div className="flex flex-col items-center max-w-sm text-center space-y-6 animate-in fade-in zoom-in-95 duration-500">
        {/* Centralized Logo */}
        <div className="relative flex items-center justify-center">
          <div className="absolute -inset-2 bg-gradient-to-r from-emerald-600 to-teal-600 rounded-2xl blur-lg opacity-30 animate-pulse"></div>
          {shopLogo ? (
            <img
              src={shopLogo}
              alt={shopName}
              className="relative w-24 h-24 rounded-2xl object-cover border-2 border-slate-700/80 shadow-2xl bg-slate-900"
            />
          ) : (
            <div className="relative w-24 h-24 rounded-2xl bg-emerald-600 border-2 border-emerald-500/80 flex items-center justify-center font-extrabold text-4xl text-white shadow-2xl">
              {shopName.charAt(0).toUpperCase()}
            </div>
          )}
        </div>

        {/* Shop Name & Subtitle */}
        <div className="space-y-1.5">
          <h1 className="font-extrabold text-2xl tracking-tight text-white leading-tight">
            {shopName}
          </h1>
          <p className="text-xs font-semibold text-emerald-400 tracking-wider uppercase">
            Iron Merchants
          </p>
        </div>

        {/* Loading Indicator */}
        <div className="pt-6 flex flex-col items-center gap-3">
          <Loader2 className="w-6 h-6 text-emerald-500 animate-spin" />
          <span className="text-xs font-medium text-slate-400 tracking-wide">
            Loading Application...
          </span>
        </div>
      </div>
    </div>
  );
};
