import React, { useEffect, useState } from 'react';
import { useKhataStore } from '../store/khataStore';
import { UserPlus, BookOpen, Edit2, Trash2, Phone, Search, AlertCircle } from 'lucide-react';
import { Customer } from '../types';
import { DeleteCustomerModal } from './modals/DeleteCustomerModal';
import { KhataDetailView } from './KhataDetailView';

export const CustomersView: React.FC = () => {
  const {
    customers,
    searchQuery,
    setSearchQuery,
    fetchCustomers,
    selectedCustomerId,
    setSelectedCustomerId,
    setAddCustomerOpen,
    setEditingCustomer,
    isLoading,
    formatMoney
  } = useKhataStore();

  const [deletingCustomer, setDeletingCustomer] = useState<Customer | null>(null);

  useEffect(() => {
    fetchCustomers();
  }, []);

  if (selectedCustomerId) {
    return <KhataDetailView />;
  }

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Customer Directory</h1>
          <p className="text-sm text-slate-400">Manage shop customers and ledger accounts</p>
        </div>

        <button
          onClick={() => {
            setEditingCustomer(null);
            setAddCustomerOpen(true);
          }}
          className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm rounded-lg shadow-sm transition"
        >
          <UserPlus className="w-4 h-4" />
          <span>+ Add Customer</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 shadow-md flex items-center gap-3">
        <Search className="w-5 h-5 text-slate-400 shrink-0" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by name or phone..."
          className="w-full text-sm bg-transparent outline-none text-slate-100 placeholder-slate-400"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            className="text-xs font-semibold text-slate-400 hover:text-slate-200 px-2"
          >
            Clear
          </button>
        )}
      </div>

      {/* Customers List / Grid */}
      {isLoading && customers.length === 0 ? (
        <div className="bg-slate-900 rounded-xl border border-slate-800 p-12 text-center text-slate-400 text-sm">
          Loading customer directory from SQLite...
        </div>
      ) : customers.length === 0 ? (
        <div className="bg-slate-900 rounded-xl border border-slate-800 p-12 text-center space-y-3">
          <p className="text-slate-400 text-base font-medium">
            {searchQuery ? `No customer found matching "${searchQuery}".` : 'No customers yet.'}
          </p>
          <button
            onClick={() => {
              setEditingCustomer(null);
              setAddCustomerOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm rounded-lg transition"
          >
            <UserPlus className="w-4 h-4" />
            <span>+ Add Customer</span>
          </button>
        </div>
      ) : (
        <div className="bg-slate-900 rounded-xl border border-slate-800 shadow-md overflow-hidden">
          <table className="w-full text-left border-collapse text-sm">
            <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 uppercase text-[11px] font-semibold tracking-wider">
              <tr>
                <th className="py-3.5 px-6">Customer Name</th>
                <th className="py-3.5 px-6">Phone Number</th>
                <th className="py-3.5 px-6 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-medium">
              {customers.map((customer) => {
                return (
                  <tr key={customer.id} className="hover:bg-slate-800/50 transition">
                    <td className="py-4 px-6 font-bold text-slate-100">{customer.name}</td>
                    <td className="py-4 px-6 text-slate-300">
                      <div className="flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-slate-400" />
                        <span>{customer.phone}</span>
                      </div>
                    </td>
                    <td className="py-4 px-6 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => {
                            setSelectedCustomerId(customer.id);
                          }}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-md transition inline-flex items-center gap-1 shadow-sm"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>Open Khata</span>
                        </button>
                        <button
                          onClick={() => {
                            setEditingCustomer(customer);
                            setAddCustomerOpen(true);
                          }}
                          className="p-1.5 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded-md transition"
                          title="Edit Customer"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeletingCustomer(customer)}
                          className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-950/40 rounded-md transition"
                          title="Delete Customer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Delete Customer Confirmation Modal (Phase 10) */}
      <DeleteCustomerModal
        isOpen={!!deletingCustomer}
        customer={deletingCustomer}
        onClose={() => setDeletingCustomer(null)}
      />
    </div>
  );
};
