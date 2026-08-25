import React from 'react';
import { Customer } from '../../types';
import { BookOpen, ChevronRight } from 'lucide-react';
import { useKhataStore } from '../../store/khataStore';

interface TodayActivityProps {
  customers: Customer[];
  isLoading: boolean;
}

export const TodayActivity: React.FC<TodayActivityProps> = ({ customers, isLoading }) => {
  const { setSelectedCustomerId, setActiveTab, formatMoney } = useKhataStore();

  const topDebtors = [...customers]
    .sort((a, b) => b.outstandingBalance - a.outstandingBalance)
    .slice(0, 5);

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
        <div>
          <h2 className="font-bold text-slate-800 text-base">Top Customer Balances</h2>
          <p className="text-xs text-slate-500">Live outstanding credit from SQLite ledger</p>
        </div>
        <button
          onClick={() => setActiveTab('customers')}
          className="text-emerald-700 hover:text-emerald-800 text-sm font-semibold flex items-center gap-1 transition"
        >
          <span>View All Customers</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {isLoading ? (
        <div className="p-8 text-center text-slate-400 text-sm">Loading ledger activity...</div>
      ) : topDebtors.length === 0 ? (
        <div className="p-8 text-center text-slate-500 text-sm">
          No active customer balances in SQLite database yet.
        </div>
      ) : (
        <table className="w-full text-left border-collapse text-sm">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[11px] font-semibold tracking-wider">
            <tr>
              <th className="py-3.5 px-6">Customer Name</th>
              <th className="py-3.5 px-6">Phone Number</th>
              <th className="py-3.5 px-6 text-right">Total Credit</th>
              <th className="py-3.5 px-6 text-right">Total Paid</th>
              <th className="py-3.5 px-6 text-right">Outstanding Balance</th>
              <th className="py-3.5 px-6 text-center">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-medium">
            {topDebtors.map((customer) => (
              <tr key={customer.id} className="hover:bg-slate-50/80 transition">
                <td className="py-4 px-6 font-bold text-slate-900">{customer.name}</td>
                <td className="py-4 px-6 text-slate-600">{customer.phone}</td>
                <td className="py-4 px-6 text-right text-slate-600">
                  {formatMoney(customer.totalCredit || 0)}
                </td>
                <td className="py-4 px-6 text-right text-emerald-600">
                  {formatMoney(customer.totalPaid || 0)}
                </td>
                <td className="py-4 px-6 text-right font-bold text-rose-600">
                  {formatMoney(customer.outstandingBalance || 0)}
                </td>
                <td className="py-4 px-6 text-center">
                  <button
                    onClick={() => {
                      setSelectedCustomerId(customer.id);
                      setActiveTab('khata');
                    }}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 text-slate-700 text-xs font-semibold rounded-md transition inline-flex items-center gap-1"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Open Khata</span>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};
