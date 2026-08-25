import React, { useState, useEffect } from 'react';
import { useKhataStore } from '../../store/khataStore';
import { z } from 'zod';
import { X, UserPlus, Save } from 'lucide-react';

const customerSchema = z.object({
  name: z.string().min(2, 'Customer name must be at least 2 characters'),
  phone: z.string().min(5, 'Valid phone number is required')
});

export const AddCustomerModal: React.FC = () => {
  const {
    isAddCustomerOpen,
    setAddCustomerOpen,
    editingCustomer,
    setEditingCustomer,
    addCustomer,
    updateCustomer
  } = useKhataStore();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (editingCustomer) {
      setName(editingCustomer.name);
      setPhone(editingCustomer.phone);
    } else {
      setName('');
      setPhone('');
    }
    setValidationError(null);
  }, [editingCustomer, isAddCustomerOpen]);

  if (!isAddCustomerOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    const parseRes = customerSchema.safeParse({ name, phone });
    if (!parseRes.success) {
      setValidationError(parseRes.error.errors[0].message);
      return;
    }

    let result;
    if (editingCustomer) {
      result = await updateCustomer(editingCustomer.id, name, phone);
    } else {
      result = await addCustomer(name, phone);
    }

    if (result) {
      setAddCustomerOpen(false);
      setEditingCustomer(null);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 rounded-xl shadow-2xl border border-slate-800 w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-2 font-bold text-slate-100 text-lg">
            <UserPlus className="w-5 h-5 text-emerald-400" />
            <span>{editingCustomer ? 'Edit Customer' : 'Add New Customer'}</span>
          </div>
          <button
            onClick={() => {
              setAddCustomerOpen(false);
              setEditingCustomer(null);
            }}
            className="text-slate-400 hover:text-slate-200 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {validationError && (
            <div className="bg-rose-950/60 text-rose-300 text-xs font-semibold p-3 rounded-lg border border-rose-900/60">
              {validationError}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wide mb-1.5">
              Customer Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Muhammad Ali"
              className="w-full px-3.5 py-2.5 bg-slate-800/90 border border-slate-700/80 rounded-lg text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wide mb-1.5">
              Phone Number *
            </label>
            <input
              type="text"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g. 0300-1234567"
              className="w-full px-3.5 py-2.5 bg-slate-800/90 border border-slate-700/80 rounded-lg text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition"
            />
          </div>

          <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => {
                setAddCustomerOpen(false);
                setEditingCustomer(null);
              }}
              className="px-4 py-2 text-sm font-semibold text-slate-400 hover:bg-slate-800 rounded-lg transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex items-center gap-2 px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm rounded-lg shadow-sm transition"
            >
              <Save className="w-4 h-4" />
              <span>{editingCustomer ? 'Save Changes' : 'Save Customer'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
