import React from 'react';
import { useKhataStore } from '../store/khataStore';
import { Search, UserPlus, PlusCircle, CreditCard } from 'lucide-react';

export const Header: React.FC = () => {
  const {
    searchQuery,
    setSearchQuery,
    setActiveTab,
    setAddCustomerOpen,
    setAddTransactionOpen,
    setAddPaymentOpen,
    settings,
    error,
    successMessage,
    setError,
    setSuccessMessage
  } = useKhataStore();

  React.useEffect(() => {
    if (successMessage) {
      const timer = setTimeout(() => {
        setSuccessMessage(null);
      }, 2500);
      return () => clearTimeout(timer);
    }
  }, [successMessage, setSuccessMessage]);

  React.useEffect(() => {
    if (error) {
      const timer = setTimeout(() => {
        setError(null);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [error, setError]);

  return (
    <header className="bg-slate-900/90 border-b border-slate-800 px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 sticky top-0 z-10 shadow-lg backdrop-blur-md">
      {/* Global Search & Shop Badge */}
      <div className="flex items-center gap-4 flex-1 max-w-xl">
        {settings.shopName && (
          <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 bg-emerald-950/60 border border-emerald-800/60 rounded-lg shrink-0">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs font-bold text-emerald-300 truncate max-w-[180px]">{settings.shopName}</span>
          </div>
        )}
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            id="global-customer-search-input"
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setActiveTab('customers');
            }}
            placeholder="Search customer by name or phone... (Ctrl+K)"
            className="w-full pl-10 pr-12 py-2 bg-slate-800/90 border border-slate-700/80 rounded-lg text-sm text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition"
          />
          <kbd className="absolute right-3 top-1/2 -translate-y-1/2 hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono font-semibold text-slate-400 bg-slate-800 border border-slate-700 rounded">
            Ctrl+K
          </kbd>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-2.5">
        <button
          onClick={() => setAddCustomerOpen(true)}
          className="flex items-center gap-2 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700/80 font-semibold text-sm rounded-lg transition"
        >
          <UserPlus className="w-4 h-4 text-emerald-400" />
          <span>Add Customer</span>
        </button>

        <button
          onClick={() => setAddTransactionOpen(true)}
          className="flex items-center gap-2 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm rounded-lg shadow-sm transition"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Add Transaction</span>
        </button>

        <button
          onClick={() => setAddPaymentOpen(true)}
          className="flex items-center gap-2 px-3.5 py-2 bg-teal-600 hover:bg-teal-500 text-white font-semibold text-sm rounded-lg shadow-sm transition"
        >
          <CreditCard className="w-4 h-4" />
          <span>Record Payment</span>
        </button>
      </div>

      {/* Notifications Toast Overlay */}
      {(error || successMessage) && (
        <div className="fixed bottom-6 right-6 z-50 max-w-md animate-in fade-in slide-in-from-bottom-4">
          {error && (
            <div className="bg-rose-900 text-white px-4 py-3 rounded-lg shadow-lg flex items-center justify-between gap-3 text-sm border border-rose-700">
              <span>{error}</span>
              <button
                onClick={() => setError(null)}
                className="text-rose-200 hover:text-white font-bold"
              >
                ✕
              </button>
            </div>
          )}

          {successMessage && (
            <div className="bg-emerald-900 text-white px-4 py-3 rounded-lg shadow-lg flex items-center justify-between gap-3 text-sm border border-emerald-700">
              <span>{successMessage}</span>
              <button
                onClick={() => setSuccessMessage(null)}
                className="text-emerald-200 hover:text-white font-bold"
              >
                ✕
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
};
