import React, { useState, useEffect } from 'react';
import { useKhataStore } from '../../store/khataStore';
import { z } from 'zod';
import { X, CreditCard, Save, Loader2 } from 'lucide-react';

const paymentSchema = z.object({
  amount: z.number().gt(0, 'Payment amount must be greater than 0'),
  date: z.string().min(1, 'Date is required')
});

export const AddPaymentModal: React.FC = () => {
  const {
    isAddPaymentOpen,
    setAddPaymentOpen,
    editingPayment,
    setEditingPayment,
    customers,
    selectedCustomerId,
    addPayment,
    updatePayment,
    formatMoney
  } = useKhataStore();

  const [customerId, setCustomerId] = useState<number | ''>('');
  const [amount, setAmount] = useState<number | ''>('');
  const [date, setDate] = useState<string>(new Date().toISOString().slice(0, 16));
  const [notes, setNotes] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (editingPayment) {
      setCustomerId(selectedCustomerId || (customers[0]?.id || ''));
      setAmount(editingPayment.amount);
      setNotes(editingPayment.notes || '');
      try {
        const d = new Date(editingPayment.date);
        setDate(!isNaN(d.getTime()) ? d.toISOString().slice(0, 16) : new Date().toISOString().slice(0, 16));
      } catch (_) {
        setDate(new Date().toISOString().slice(0, 16));
      }
    } else {
      if (selectedCustomerId) {
        setCustomerId(selectedCustomerId);
      } else if (customers.length > 0) {
        setCustomerId(customers[0].id);
      }
      setAmount('');
      setDate(new Date().toISOString().slice(0, 16));
      setNotes('');
    }
    setValidationError(null);
    setIsSubmitting(false);
  }, [isAddPaymentOpen, editingPayment, selectedCustomerId, customers]);

  if (!isAddPaymentOpen) return null;

  const targetCustomer = customers.find((c) => c.id === Number(customerId));
  const currentOutstanding = targetCustomer ? targetCustomer.outstandingBalance : 0;
  const baseBalance = editingPayment ? (currentOutstanding + editingPayment.amount) : currentOutstanding;
  const payVal = typeof amount === 'number' ? amount : 0;
  const newOutstanding = Math.max(0, baseBalance - payVal);

  const getSafeISOString = (dateStr: string): string => {
    if (!dateStr) return new Date().toISOString();
    try {
      const d = new Date(dateStr);
      if (!isNaN(d.getTime())) return d.toISOString();
    } catch (_) {}
    return new Date().toISOString();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setValidationError(null);

    if (!customerId) {
      setValidationError('Please select a customer.');
      return;
    }

    if (!editingPayment && currentOutstanding <= 0) {
      setValidationError('Customer has no outstanding balance to pay.');
      return;
    }

    const parseRes = paymentSchema.safeParse({ amount: payVal, date });
    if (!parseRes.success) {
      setValidationError(parseRes.error.errors[0].message);
      return;
    }

    setIsSubmitting(true);

    try {
      const safeIsoDate = getSafeISOString(date);
      let success = false;

      if (editingPayment) {
        success = await updatePayment(editingPayment.id, {
          customerId: Number(customerId),
          amount: payVal,
          date: safeIsoDate,
          notes: notes.trim() || undefined
        });
      } else {
        success = await addPayment(
          Number(customerId),
          payVal,
          safeIsoDate,
          notes.trim() || undefined
        );
      }

      if (success) {
        setAddPaymentOpen(false);
        setEditingPayment(null);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 rounded-xl shadow-2xl border border-slate-800 w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-2 font-bold text-slate-100 text-lg">
            <CreditCard className="w-5 h-5 text-teal-400" />
            <span>{editingPayment ? `Edit Cash Payment (#${editingPayment.id})` : 'Record Cash Payment'}</span>
          </div>
          <button
            disabled={isSubmitting}
            onClick={() => {
              setAddPaymentOpen(false);
              setEditingPayment(null);
            }}
            className="text-slate-400 hover:text-slate-200 transition disabled:opacity-50 cursor-pointer"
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
              Customer Name
            </label>
            <div className="w-full px-3.5 py-2.5 bg-slate-800/90 border border-slate-700/80 rounded-lg text-sm text-slate-100 font-bold flex items-center justify-between">
              <span>{targetCustomer ? `${targetCustomer.name} (${targetCustomer.phone})` : 'No Customer Selected'}</span>
            </div>
          </div>

          {targetCustomer && (
            <div className="bg-slate-950/80 border border-slate-800 p-3.5 rounded-lg space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-400 font-semibold">
                <span>Total Credit / Ledger Balance:</span>
                <span className="font-bold text-slate-100">{formatMoney(baseBalance)}</span>
              </div>
              <div className="flex justify-between text-slate-400 font-semibold">
                <span>Payment Amount:</span>
                <span className="font-bold text-teal-400">- {formatMoney(payVal)}</span>
              </div>
              <div className="flex justify-between text-slate-100 font-bold border-t border-slate-800 pt-1.5 text-sm">
                <span>Outstanding Amount After Payment:</span>
                <span className="text-rose-400 font-extrabold">
                  {formatMoney(newOutstanding)}
                </span>
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wide mb-1.5">
              Payment Amount *
            </label>
            <input
              type="number"
              step="any"
              min="1"
              required
              disabled={isSubmitting}
              value={amount}
              onChange={(e) => setAmount(e.target.value === '' ? '' : parseFloat(e.target.value))}
              placeholder="e.g. 3000"
              className="w-full px-3.5 py-2.5 bg-slate-800/90 border border-slate-700/80 rounded-lg text-sm text-slate-100 placeholder-slate-500 font-bold focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition disabled:opacity-50"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wide mb-1.5">
              Payment Date *
            </label>
            <input
              type="datetime-local"
              required
              disabled={isSubmitting}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-800/90 border border-slate-700/80 rounded-lg text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition disabled:opacity-50"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wide mb-1.5">
              Note (Optional)
            </label>
            <input
              type="text"
              disabled={isSubmitting}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Cash payment received"
              className="w-full px-3.5 py-2.5 bg-slate-800/90 border border-slate-700/80 rounded-lg text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition disabled:opacity-50"
            />
          </div>

          <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => {
                setAddPaymentOpen(false);
                setEditingPayment(null);
              }}
              className="px-4 py-2 text-sm font-semibold text-slate-400 hover:bg-slate-800 rounded-lg transition disabled:opacity-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-2 px-5 py-2 bg-teal-600 hover:bg-teal-500 text-white font-semibold text-sm rounded-lg shadow-sm transition disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>{editingPayment ? 'Update Payment' : 'Save Payment'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
