import React, { useState } from 'react';
import { UserPlus, PlusCircle, CreditCard, Info } from 'lucide-react';
import { useKhataStore } from '../../store/khataStore';

export const QuickActions: React.FC = () => {
  const { setAddCustomerOpen, setAddTransactionOpen, setAddPaymentOpen } = useKhataStore();
  const [notice, setNotice] = useState<string | null>(null);

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 4000);
  };

  return (
    <div className="space-y-3">
      {notice && (
        <div className="p-3 bg-blue-50 border border-blue-200 text-blue-800 text-xs font-semibold rounded-lg flex items-center gap-2 transition animate-fade-in">
          <Info className="w-4 h-4 shrink-0 text-blue-600" />
          <span>{notice}</span>
        </div>
      )}

      <div className="bg-slate-900 text-white p-6 rounded-xl shadow-md flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold">Quick Actions</h2>
          <p className="text-sm text-slate-400">Perform instant daily ledger entry</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => setAddCustomerOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm rounded-lg transition"
          >
            <UserPlus className="w-4 h-4 text-emerald-400" />
            <span>+ Add Customer</span>
          </button>
          <button
            onClick={() => setAddTransactionOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm rounded-lg transition"
          >
            <PlusCircle className="w-4 h-4" />
            <span>+ Add Transaction</span>
          </button>
          <button
            onClick={() => setAddPaymentOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm rounded-lg transition"
          >
            <CreditCard className="w-4 h-4" />
            <span>+ Add Payment</span>
          </button>
        </div>
      </div>
    </div>
  );
};
