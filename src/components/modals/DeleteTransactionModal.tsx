import React, { useState } from 'react';
import { useKhataStore } from '../../store/khataStore';
import { Transaction } from '../../types';
import { AlertTriangle, Trash2, X, Package, ShieldCheck, Loader2 } from 'lucide-react';

interface DeleteTransactionModalProps {
  isOpen: boolean;
  transaction: Transaction | null;
  onClose: () => void;
}

export const DeleteTransactionModal: React.FC<DeleteTransactionModalProps> = ({
  isOpen,
  transaction,
  onClose
}) => {
  const { deleteTransaction, formatMoney, activeKhata } = useKhataStore();
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || !transaction) return null;

  const currentOutstanding = activeKhata?.customer?.outstandingBalance || 0;
  const newOutstanding = Math.max(0, currentOutstanding - transaction.subtotal);

  const handleDelete = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const success = await deleteTransaction(transaction.id);
      if (success) {
        onClose();
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 rounded-xl shadow-2xl border border-slate-800 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-rose-950/40">
          <div className="flex items-center gap-2 text-rose-400 font-bold text-lg">
            <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
            <span>Delete Credit Transaction?</span>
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
        <div className="p-6 space-y-5">
          <p className="text-xs text-slate-300 leading-relaxed font-medium">
            This action will permanently remove this transaction and its line items.
          </p>

          {/* Transaction Metadata Card */}
          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-400 font-semibold border-b border-slate-800 pb-2">
              <span>Date: {new Date(transaction.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
              <span>Tx ID: #{transaction.id}</span>
            </div>

            {/* Itemized Table */}
            <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
              {(transaction.items || []).map((item, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs py-1 border-b border-slate-800/60 last:border-0">
                  <div className="flex items-center gap-1.5 font-semibold text-slate-200 truncate">
                    <Package className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <span>{item.itemName} ({item.quantity} × {formatMoney(item.unitPrice)})</span>
                  </div>
                  <span className="font-bold text-slate-100 shrink-0">{formatMoney(item.total)}</span>
                </div>
              ))}
            </div>

            {/* Subtotal & Balance recalculation summary */}
            <div className="pt-2 border-t border-slate-800 space-y-1 text-xs">
              <div className="flex justify-between font-bold text-slate-100">
                <span>Transaction Subtotal:</span>
                <span className="text-rose-400">{formatMoney(transaction.subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-400 pt-1">
                <span>Current Outstanding Balance:</span>
                <span className="font-semibold text-slate-300">{formatMoney(currentOutstanding)}</span>
              </div>
              <div className="flex justify-between text-slate-100 font-bold border-t border-slate-800 pt-1">
                <span>Recalculated New Balance:</span>
                <span className="text-emerald-400">{formatMoney(newOutstanding)}</span>
              </div>
            </div>
          </div>

          {/* Safety Backup Guarantee Banner */}
          <div className="bg-slate-950 border border-slate-800 text-white p-3.5 rounded-lg flex items-start gap-2.5 text-xs">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <p className="text-slate-300 leading-relaxed">
              A safety backup of the database will be automatically created and validated before this deletion takes place.
            </p>
          </div>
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
                <span>Delete Transaction</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
