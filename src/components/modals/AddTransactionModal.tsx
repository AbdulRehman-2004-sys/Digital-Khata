import React, { useState, useEffect } from 'react';
import { useKhataStore } from '../../store/khataStore';
import { z } from 'zod';
import { X, Plus, Trash2, PlusCircle, Save } from 'lucide-react';

interface ItemRow {
  itemName: string;
  quantity: number | '';
  unitPrice: number | '';
}

const itemSchema = z.object({
  itemName: z.string().min(1, 'Item name cannot be empty'),
  quantity: z.number().gt(0, 'Quantity or weight must be greater than 0'),
  unitPrice: z.number().gt(0, 'Unit price must be greater than 0')
});

export const AddTransactionModal: React.FC = () => {
  const {
    isAddTransactionOpen,
    setAddTransactionOpen,
    editingTransaction,
    setEditingTransaction,
    customers,
    selectedCustomerId,
    addTransaction,
    updateTransaction,
    formatMoney
  } = useKhataStore();

  const [customerId, setCustomerId] = useState<number | ''>('');
  const [items, setItems] = useState<ItemRow[]>([
    { itemName: '', quantity: 1, unitPrice: '' }
  ]);
  const [notes, setNotes] = useState('');
  const [paymentAmount, setPaymentAmount] = useState<number | ''>('');
  const [date, setDate] = useState<string>(new Date().toISOString().slice(0, 16));
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (editingTransaction) {
      setCustomerId(editingTransaction.customerId || selectedCustomerId || (customers[0]?.id || ''));
      setItems(
        (editingTransaction.items || []).map((i) => ({
          itemName: i.itemName,
          quantity: i.quantity,
          unitPrice: i.unitPrice
        }))
      );
      setNotes(editingTransaction.notes || '');
      setPaymentAmount('');
      try {
        const d = new Date(editingTransaction.date);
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
      setItems([{ itemName: '', quantity: 1, unitPrice: '' }]);
      setNotes('');
      setPaymentAmount('');
      setDate(new Date().toISOString().slice(0, 16));
    }
    setValidationError(null);
  }, [isAddTransactionOpen, editingTransaction, selectedCustomerId, customers]);

  if (!isAddTransactionOpen) return null;

  const addItemRow = () => {
    setItems([...items, { itemName: '', quantity: 1, unitPrice: '' }]);
  };

  const removeItemRow = (index: number) => {
    if (items.length === 1) return;
    const newItems = [...items];
    newItems.splice(index, 1);
    setItems(newItems);
  };

  const updateItemRow = (index: number, field: keyof ItemRow, value: any) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [field]: value };
    setItems(newItems);
  };

  // Instant subtotal calculation
  const targetCustomer = customers.find((c) => c.id === Number(customerId));
  const subtotal = items.reduce((sum, item) => {
    const q = typeof item.quantity === 'number' ? item.quantity : 0;
    const p = typeof item.unitPrice === 'number' ? item.unitPrice : 0;
    return sum + q * p;
  }, 0);

  const paid = typeof paymentAmount === 'number' ? paymentAmount : 0;
  const remaining = Math.max(0, subtotal - paid);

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
    setValidationError(null);

    if (!customerId) {
      setValidationError('Please select a customer.');
      return;
    }

    if (items.length === 0) {
      setValidationError('Please add at least one item to the transaction.');
      return;
    }

    // Validate items
    const parsedItems = [];
    for (let i = 0; i < items.length; i++) {
      const row = items[i];
      const q = typeof row.quantity === 'number' ? row.quantity : 0;
      const p = typeof row.unitPrice === 'number' ? row.unitPrice : 0;

      const parseRes = itemSchema.safeParse({
        itemName: row.itemName.trim(),
        quantity: q,
        unitPrice: p
      });

      if (!parseRes.success) {
        setValidationError(`Item #${i + 1}: ${parseRes.error.errors[0].message}`);
        return;
      }
      parsedItems.push({
        itemName: row.itemName.trim(),
        quantity: q,
        unitPrice: p
      });
    }

    if (paid < 0) {
      setValidationError('Payment amount cannot be negative.');
      return;
    }

    try {
      const safeIsoDate = getSafeISOString(date);
      let success = false;

      if (editingTransaction) {
        success = await updateTransaction(editingTransaction.id, {
          customerId: Number(customerId),
          date: safeIsoDate,
          notes: notes.trim() || undefined,
          items: parsedItems
        });
      } else {
        const paidVal = typeof paymentAmount === 'number' && !isNaN(paymentAmount) && paymentAmount > 0 ? paymentAmount : 0;
        success = await addTransaction({
          customerId: Number(customerId),
          date: safeIsoDate,
          notes: notes.trim() || undefined,
          items: parsedItems,
          paymentAmount: paidVal > 0 ? paidVal : undefined
        });
      }

      if (success) {
        setAddTransactionOpen(false);
        setEditingTransaction(null);
      } else {
        const storeErr = useKhataStore.getState().error;
        setValidationError(storeErr || 'Failed to save transaction. Please check input values.');
      }
    } catch (err: any) {
      setValidationError(err.message || 'An error occurred while saving the transaction.');
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 rounded-xl shadow-2xl border border-slate-800 w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-2 font-bold text-slate-100 text-lg">
            <PlusCircle className="w-5 h-5 text-emerald-400" />
            <span>{editingTransaction ? `Edit Credit Transaction (#${editingTransaction.id})` : 'New Credit Transaction'}</span>
          </div>
          <button
            onClick={() => {
              setAddTransactionOpen(false);
              setEditingTransaction(null);
            }}
            className="text-slate-400 hover:text-slate-200 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {validationError && (
            <div className="bg-rose-950/60 text-rose-300 text-xs font-semibold p-3 rounded-lg border border-rose-900/60">
              {validationError}
            </div>
          )}

          {/* Customer & Date */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wide mb-1.5">
                Customer Name
              </label>
              <div className="w-full px-3.5 py-2.5 bg-slate-800/90 border border-slate-700/80 rounded-lg text-sm text-slate-100 font-bold flex items-center justify-between">
                <span>{targetCustomer ? `${targetCustomer.name} (${targetCustomer.phone})` : 'No Customer Selected'}</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wide mb-1.5">
                Transaction Date *
              </label>
              <input
                type="datetime-local"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-800/90 border border-slate-700/80 rounded-lg text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition"
              />
            </div>
          </div>

          {/* Itemized Entries */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-slate-300 uppercase tracking-wide">
                Items Purchased *
              </label>
              <button
                type="button"
                onClick={addItemRow}
                className="flex items-center gap-1 text-xs font-bold text-emerald-400 hover:text-emerald-300"
              >
                <Plus className="w-4 h-4" />
                <span>Add Item</span>
              </button>
            </div>

            <div className="space-y-3">
              {items.map((item, index) => {
                const itemTotal = (typeof item.quantity === 'number' ? item.quantity : 0) * (typeof item.unitPrice === 'number' ? item.unitPrice : 0);
                return (
                  <div key={index} className="flex flex-col sm:flex-row items-center gap-3 p-3 bg-slate-950/80 border border-slate-800 rounded-lg">
                    <div className="flex-1 w-full">
                      <input
                        type="text"
                        required
                        placeholder="Item name (e.g. Sugar, Rice)"
                        value={item.itemName}
                        onChange={(e) => updateItemRow(index, 'itemName', e.target.value)}
                        className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-md text-sm text-slate-100 placeholder-slate-500 outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>

                    <div className="w-full sm:w-28">
                      <input
                        type="number"
                        step="any"
                        min="0.01"
                        required
                        placeholder="Qty / Weight"
                        value={item.quantity}
                        onChange={(e) => updateItemRow(index, 'quantity', e.target.value === '' ? '' : parseFloat(e.target.value))}
                        className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-md text-sm text-slate-100 placeholder-slate-500 outline-none focus:ring-2 focus:ring-emerald-500 text-center"
                      />
                    </div>

                    <div className="w-full sm:w-32">
                      <input
                        type="number"
                        step="any"
                        min="0"
                        required
                        placeholder="Unit Price"
                        value={item.unitPrice}
                        onChange={(e) => updateItemRow(index, 'unitPrice', e.target.value === '' ? '' : parseFloat(e.target.value))}
                        className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-md text-sm text-slate-100 placeholder-slate-500 outline-none focus:ring-2 focus:ring-emerald-500 text-right"
                      />
                    </div>

                    <div className="w-full sm:w-36 text-right font-bold text-slate-100 text-sm px-2">
                      {formatMoney(itemTotal)}
                    </div>

                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeItemRow(index)}
                        className="p-2 text-slate-400 hover:text-rose-400 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Subtotal, Optional Payment & Remaining Calculation */}
          <div className="bg-slate-950 border border-slate-800 text-white p-5 rounded-xl space-y-4">
            <div className="flex items-center justify-between text-base border-b border-slate-800 pb-3">
              <span className="font-semibold text-slate-300">Transaction Subtotal:</span>
              <span className="font-extrabold text-xl text-white">{formatMoney(subtotal)}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center pt-1">
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wide mb-1">
                  Customer Paid Now (Optional)
                </label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  placeholder="0"
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value === '' ? '' : parseFloat(e.target.value))}
                  className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 text-white rounded-lg text-sm outline-none focus:ring-2 focus:ring-emerald-500 font-bold"
                />
              </div>

              <div className="text-right">
                <span className="block text-xs font-semibold text-slate-400 uppercase tracking-wide">
                  Remaining Added to Balance
                </span>
                <span className="font-extrabold text-2xl text-rose-400">
                  {formatMoney(remaining)}
                </span>
              </div>
            </div>
          </div>

          {/* Optional Notes */}
          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wide mb-1.5">
              Notes / Description (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Weekly ration purchase"
              className="w-full px-3.5 py-2.5 bg-slate-800/90 border border-slate-700/80 rounded-lg text-sm text-slate-100 placeholder-slate-500 outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {/* Buttons */}
          <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setAddTransactionOpen(false)}
              className="px-4 py-2 text-sm font-semibold text-slate-400 hover:bg-slate-800 rounded-lg transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex items-center gap-2 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm rounded-lg shadow-sm transition"
            >
              <Save className="w-4 h-4" />
              <span>{editingTransaction ? 'Update Transaction' : 'Record Transaction'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
