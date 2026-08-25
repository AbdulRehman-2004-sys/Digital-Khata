import React, { useState } from 'react';
import { useKhataStore } from '../../store/khataStore';
import { Customer } from '../../types';
import { AlertTriangle, Trash2, X, ShieldAlert, Loader2 } from 'lucide-react';

interface DeleteCustomerModalProps {
  isOpen: boolean;
  customer: Customer | null;
  onClose: () => void;
}

export const DeleteCustomerModal: React.FC<DeleteCustomerModalProps> = ({
  isOpen,
  customer,
  onClose
}) => {
  const { deleteCustomer, formatMoney } = useKhataStore();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen || !customer) return null;

  const hasHistory = (customer.totalCredit && customer.totalCredit > 0) ||
                     (customer.totalPaid && customer.totalPaid > 0) ||
                     (customer.outstandingBalance && customer.outstandingBalance > 0);

  const handleDelete = async () => {
    if (isSubmitting) return;
    setErrorMsg(null);

    if (hasHistory) {
      setErrorMsg(`Cannot delete "${customer.name}": This customer has financial history (transactions or payments) and cannot be deleted.`);
      return;
    }

    setIsSubmitting(true);
    try {
      const success = await deleteCustomer(customer.id);
      if (success) {
        onClose();
      } else {
        setErrorMsg(`Cannot delete "${customer.name}": This customer has financial history.`);
      }
    } catch (e: any) {
      setErrorMsg(e.message || 'Failed to delete customer.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 rounded-xl shadow-2xl border border-slate-800 w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-rose-950/40">
          <div className="flex items-center gap-2 text-rose-400 font-bold text-lg">
            <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
            <span>Delete Customer?</span>
          </div>
          <button
            disabled={isSubmitting}
            onClick={onClose}
            className="text-slate-400 hover:text-slate-200 transition disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 space-y-2 text-xs">
            <div className="font-bold text-slate-100 text-sm">{customer.name}</div>
            <div className="text-slate-400 font-medium">Phone: {customer.phone}</div>
            <div className="flex justify-between text-slate-300 pt-2 border-t border-slate-800 font-semibold">
              <span>Outstanding Balance:</span>
              <span className={customer.outstandingBalance > 0 ? 'text-rose-400 font-bold' : 'text-emerald-400 font-bold'}>
                {formatMoney(customer.outstandingBalance || 0)}
              </span>
            </div>
          </div>

          {hasHistory ? (
            <div className="bg-rose-950/50 border border-rose-900/60 p-3.5 rounded-lg flex items-start gap-2.5 text-xs text-rose-300">
              <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold">Financial History Protection</p>
                <p className="leading-relaxed text-rose-300/80">
                  This customer has financial history. Deleting this customer is blocked to prevent accidental loss of Khata records.
                </p>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-300 leading-relaxed font-medium">
              Are you sure you want to delete customer <strong>"{customer.name}"</strong>? This action will remove the customer entry from your directory.
            </p>
          )}

          {errorMsg && (
            <div className="bg-rose-950/80 text-rose-300 p-3 rounded-lg text-xs font-semibold border border-rose-900">
              {errorMsg}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-slate-950 border-t border-slate-800 flex items-center justify-end gap-3">
          <button
            type="button"
            autoFocus
            disabled={isSubmitting}
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs rounded-lg transition focus:ring-2 focus:ring-slate-500 outline-none disabled:opacity-50"
          >
            Cancel
          </button>
          {!hasHistory && (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleDelete}
              className="flex items-center gap-1.5 px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs rounded-lg shadow-sm transition disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Deleting...</span>
                </>
              ) : (
                <>
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Customer</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
