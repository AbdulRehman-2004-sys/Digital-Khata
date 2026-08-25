import React, { useState, useEffect, useRef } from 'react';
import { useKhataStore } from '../store/khataStore';
import { KhataHistoryItem, Transaction, Payment } from '../types';
import {
  ChevronLeft,
  Phone,
  PlusCircle,
  CreditCard,
  Filter,
  Calendar,
  Package,
  Layers,
  ChevronDown,
  ChevronUp,
  FileText,
  Trash2,
  Edit2,
  ArrowDownLeft,
  Loader2,
  Download,
  X,
  CheckCircle2
} from 'lucide-react';
import { DeleteTransactionModal } from './modals/DeleteTransactionModal';
import { DeletePaymentModal } from './modals/DeletePaymentModal';

export const KhataDetailView: React.FC = () => {
  const {
    selectedCustomerId,
    setSelectedCustomerId,
    activeKhata,
    fetchCustomerKhata,
    khataHistory,
    historyFilter,
    setHistoryFilter,
    setAddTransactionOpen,
    setAddPaymentOpen,
    setEditingTransaction,
    setEditingPayment,
    formatMoney
  } = useKhataStore();

  const [dateRange, setDateRange] = useState<'ALL' | 'TODAY' | 'CUSTOM'>('ALL');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [expandedTxIds, setExpandedTxIds] = useState<Record<number, boolean>>({});

  const [deletingTransaction, setDeletingTransaction] = useState<Transaction | null>(null);
  const [deletingPayment, setDeletingPayment] = useState<Payment | null>(null);

  // PDF Export States
  const [isDownloadMenuOpen, setIsDownloadMenuOpen] = useState(false);
  const [isCustomPdfModalOpen, setIsCustomPdfModalOpen] = useState(false);
  const [customPdfFrom, setCustomPdfFrom] = useState('');
  const [customPdfTo, setCustomPdfTo] = useState('');
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (selectedCustomerId) {
      fetchCustomerKhata(selectedCustomerId);
    }
  }, [selectedCustomerId]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsDownloadMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleFilterChange = (range: 'ALL' | 'TODAY' | 'CUSTOM', from?: string, to?: string) => {
    setDateRange(range);
    setHistoryFilter({
      dateRange: range,
      fromDate: from || fromDate,
      toDate: to || toDate
    });
  };

  const toggleExpand = (id: number) => {
    setExpandedTxIds(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleDownloadPdf = async (range: 'ALL' | 'TODAY' | 'CUSTOM', from?: string, to?: string) => {
    setIsDownloadMenuOpen(false);

    if (range === 'CUSTOM' && (!from || !to)) {
      const todayStr = new Date().toISOString().slice(0, 10);
      setCustomPdfFrom(fromDate || todayStr);
      setCustomPdfTo(toDate || todayStr);
      setIsCustomPdfModalOpen(true);
      return;
    }

    if (isExportingPdf || !activeKhata || !activeKhata.customer) return;
    setIsExportingPdf(true);

    try {
      const settings = useKhataStore.getState().settings;
      const khataId = activeKhata.customer.khataId || activeKhata.customer.id;
      const historyRes = await window.electronAPI.getKhataHistory(khataId, {
        dateRange: range,
        fromDate: from,
        toDate: to
      });

      const rawItems = historyRes.data || [];
      // Chronological order (oldest first) for top-to-bottom account statement flow
      const chronologicalItems = [...rawItems].reverse();

      let filterLabel = 'All History';
      if (range === 'TODAY') {
        const todayStr = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
        filterLabel = `Today (${todayStr})`;
      } else if (range === 'CUSTOM' && from && to) {
        filterLabel = `Custom Range (${from} to ${to})`;
      }

      const reportDateStr = new Date().toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });

      const customerReportData = {
        shopName: settings.shopName || 'Taimoor Akram & Brothers (Iron Merchants)',
        shopLogo: settings.shopLogo,
        shopAddress: settings.shopAddress,
        shopPhone: settings.shopPhone,
        customerName: activeKhata.customer.name,
        customerPhone: activeKhata.customer.phone,
        reportDateStr,
        filterLabel,
        totalCredit: activeKhata.customer.totalCredit || 0,
        totalPaid: activeKhata.customer.totalPaid || 0,
        outstandingBalance: activeKhata.customer.outstandingBalance || 0,
        historyItems: chronologicalItems.map(item => ({
          date: item.date,
          type: item.type,
          amount: item.amount,
          runningBalance: item.runningBalance,
          items: item.transaction?.items?.map((i: any) => ({
            itemName: i.itemName,
            quantity: i.quantity,
            unitPrice: i.unitPrice,
            total: i.total
          })),
          notes: item.payment?.notes || item.transaction?.notes
        }))
      };

      const res = await (window as any).electronAPI.exportCustomerReportPDF(customerReportData);
      if (res && res.success && res.data) {
        setToastMsg(`Khata PDF statement exported successfully!`);
        setTimeout(() => setToastMsg(null), 4000);
      }
    } catch (err: any) {
      console.error('Failed to export customer PDF statement:', err);
    } finally {
      setIsExportingPdf(false);
      setIsCustomPdfModalOpen(false);
    }
  };

  if (!selectedCustomerId) {
    return (
      <div className="p-12 text-center max-w-xl mx-auto space-y-4">
        <h2 className="text-xl font-bold text-slate-100">No Customer Selected</h2>
        <p className="text-slate-400 text-sm">Please select a customer from the customer directory to open their Khata ledger.</p>
        <button
          onClick={() => setSelectedCustomerId(null)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm rounded-lg shadow-sm transition cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Go to Customer Directory</span>
        </button>
      </div>
    );
  }

  if (!activeKhata || activeKhata.customer?.id !== selectedCustomerId) {
    return (
      <div className="p-16 text-center max-w-xl mx-auto space-y-4">
        <Loader2 className="w-8 h-8 text-emerald-400 animate-spin mx-auto" />
        <p className="text-slate-300 text-sm font-semibold">Opening customer Khata ledger...</p>
      </div>
    );
  }

  const { customer } = activeKhata;
  const isZeroOutstanding = customer.outstandingBalance <= 0;

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch (_) {
      return dateStr;
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      {/* Toast Feedback Banner */}
      {toastMsg && (
        <div className="bg-emerald-900/90 border border-emerald-500 text-emerald-100 px-4 py-3 rounded-xl shadow-lg flex items-center gap-3 animate-fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0" />
          <span className="text-sm font-semibold flex-1">{toastMsg}</span>
          <button onClick={() => setToastMsg(null)} className="text-emerald-300 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Top Customer Ledger Header & Summary Card */}
      <div className="bg-slate-900 rounded-xl border border-slate-800 p-6 shadow-md flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-1">
          <button
            onClick={() => {
              setSelectedCustomerId(null);
            }}
            className="text-xs font-semibold text-slate-400 hover:text-slate-200 inline-flex items-center gap-1 mb-1 cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>← Back to Customer Directory</span>
          </button>
          <h1 className="text-2xl font-bold text-slate-100">{customer.name}</h1>
          <div className="flex items-center gap-2 text-sm text-slate-400">
            <Phone className="w-4 h-4 text-slate-500" />
            <span>{customer.phone}</span>
          </div>
        </div>

        {/* Khata Summary - 3 Separate Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full md:w-auto">
          <div className="bg-slate-950/80 border border-slate-800 p-3.5 rounded-xl text-center min-w-[140px]">
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Total Credit</p>
            <h3 className="text-lg font-extrabold text-slate-100 mt-1">
              {formatMoney(customer.totalCredit)}
            </h3>
          </div>

          <div className="bg-slate-950/80 border border-slate-800 p-3.5 rounded-xl text-center min-w-[140px]">
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Total Paid</p>
            <h3 className="text-lg font-extrabold text-emerald-400 mt-1">
              {formatMoney(customer.totalPaid)}
            </h3>
          </div>

          <div className="bg-slate-950/80 border border-slate-800 p-3.5 rounded-xl text-center min-w-[140px]">
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Current Outstanding</p>
            <h3 className="text-lg font-extrabold text-rose-400 mt-1">
              {formatMoney(customer.outstandingBalance)}
            </h3>
          </div>
        </div>
      </div>

      {/* Action Buttons & History Filter Toolbar */}
      <div className="bg-slate-900 p-4 rounded-xl text-white shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-emerald-400" />
            <span className="font-bold text-sm tracking-wide">Customer Khata Actions</span>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Download PDF Dropdown Button */}
            <div className="relative" ref={dropdownRef}>
              <button
                disabled={isExportingPdf}
                onClick={() => setIsDownloadMenuOpen(!isDownloadMenuOpen)}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm rounded-lg shadow-sm transition cursor-pointer disabled:opacity-50"
              >
                {isExportingPdf ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                <span>Download PDF</span>
                <ChevronDown className="w-4 h-4 ml-0.5" />
              </button>

              {isDownloadMenuOpen && (
                <div className="absolute right-0 mt-2 w-52 bg-slate-950 border border-slate-800 rounded-xl shadow-xl z-50 py-1.5 overflow-hidden animate-fade-in">
                  <div className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-800">
                    Select PDF History Range
                  </div>

                  <button
                    onClick={() => handleDownloadPdf('ALL')}
                    className="w-full text-left px-4 py-2.5 text-xs font-semibold text-slate-200 hover:bg-slate-800 hover:text-emerald-400 transition flex items-center justify-between cursor-pointer"
                  >
                    <span>All History PDF</span>
                    <span className="text-[10px] bg-slate-800 px-2 py-0.5 rounded text-slate-400">All</span>
                  </button>

                  <button
                    onClick={() => handleDownloadPdf('TODAY')}
                    className="w-full text-left px-4 py-2.5 text-xs font-semibold text-slate-200 hover:bg-slate-800 hover:text-emerald-400 transition flex items-center justify-between cursor-pointer"
                  >
                    <span>Today's PDF</span>
                    <span className="text-[10px] bg-slate-800 px-2 py-0.5 rounded text-slate-400">Today</span>
                  </button>

                  <button
                    onClick={() => {
                      if (dateRange === 'CUSTOM' && fromDate && toDate) {
                        handleDownloadPdf('CUSTOM', fromDate, toDate);
                      } else {
                        handleDownloadPdf('CUSTOM');
                      }
                    }}
                    className="w-full text-left px-4 py-2.5 text-xs font-semibold text-slate-200 hover:bg-slate-800 hover:text-emerald-400 transition flex items-center justify-between cursor-pointer"
                  >
                    <span>Custom Range PDF...</span>
                    <span className="text-[10px] bg-slate-800 px-2 py-0.5 rounded text-slate-400">Custom</span>
                  </button>
                </div>
              )}
            </div>

            <button
              onClick={() => setAddTransactionOpen(true)}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm rounded-lg shadow-sm transition cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>+ Add Transaction</span>
            </button>

            <button
              disabled={isZeroOutstanding}
              onClick={() => setAddPaymentOpen(true)}
              title={isZeroOutstanding ? "No outstanding balance to pay" : "Record cash payment"}
              className="flex items-center gap-2 px-4 py-2 bg-teal-600 hover:bg-teal-500 text-white font-semibold text-sm rounded-lg shadow-sm transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <CreditCard className="w-4 h-4" />
              <span>+ Add Payment</span>
            </button>
          </div>
        </div>

        {/* Date Filter Pills Bar */}
        <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-slate-400 font-semibold uppercase tracking-wider">History Filter:</span>
            <div className="flex items-center gap-1.5 bg-slate-800 p-1 rounded-lg">
              <button
                onClick={() => handleFilterChange('ALL')}
                className={`px-3 py-1 rounded-md font-semibold transition cursor-pointer ${
                  dateRange === 'ALL' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'
                }`}
              >
                All History
              </button>
              <button
                onClick={() => handleFilterChange('TODAY')}
                className={`px-3 py-1 rounded-md font-semibold transition cursor-pointer ${
                  dateRange === 'TODAY' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'
                }`}
              >
                Today
              </button>
              <button
                onClick={() => handleFilterChange('CUSTOM')}
                className={`px-3 py-1 rounded-md font-semibold transition cursor-pointer ${
                  dateRange === 'CUSTOM' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'
                }`}
              >
                Custom Date Range
              </button>
            </div>
          </div>

          {dateRange === 'CUSTOM' && (
            <div className="flex items-center gap-2 animate-fade-in">
              <input
                type="date"
                value={fromDate}
                onChange={(e) => {
                  setFromDate(e.target.value);
                  handleFilterChange('CUSTOM', e.target.value, toDate);
                }}
                className="px-2.5 py-1 bg-slate-800 border border-slate-700 text-white rounded-md outline-none"
              />
              <span className="text-slate-400 font-semibold">to</span>
              <input
                type="date"
                value={toDate}
                onChange={(e) => {
                  setToDate(e.target.value);
                  handleFilterChange('CUSTOM', fromDate, e.target.value);
                }}
                className="px-2.5 py-1 bg-slate-800 border border-slate-700 text-white rounded-md outline-none"
              />
            </div>
          )}
        </div>
      </div>

      {/* Complete Chronological History Timeline */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-lg text-slate-100 flex items-center gap-2">
            <Layers className="w-5 h-5 text-emerald-500" />
            <span>Khata History Ledger</span>
          </h3>
          <span className="text-xs text-slate-400 font-semibold">
            {khataHistory.length} entry{khataHistory.length === 1 ? '' : 'ies'} listed (Newest First)
          </span>
        </div>

        {khataHistory.length === 0 ? (
          <div className="bg-slate-900 rounded-xl border border-slate-800 p-10 text-center">
            <p className="text-slate-400 text-sm font-medium">No Khata history recorded yet.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {khataHistory.map((item: KhataHistoryItem) => {
              const isExpanded = expandedTxIds[item.id] !== false;

              if (item.type === 'CREDIT' && item.transaction) {
                const tx = item.transaction;
                return (
                  <div
                    key={`history-credit-${item.id}`}
                    className="bg-slate-900 rounded-xl border border-slate-800 p-5 shadow-md hover:border-slate-700 transition space-y-3"
                  >
                    {/* Header */}
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
                      <div className="flex items-center gap-2 text-slate-100 font-bold text-sm">
                        <Calendar className="w-4 h-4 text-emerald-400" />
                        <span>{formatDate(tx.date)}</span>
                        <span className="text-xs font-semibold uppercase bg-emerald-950 text-emerald-300 px-2.5 py-0.5 rounded-md border border-emerald-800/80">
                          CREDIT
                        </span>
                      </div>

                      {/* Transaction Subtotal, Action Buttons & Running Balance Badges */}
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <span className="text-xs text-slate-400 font-medium">Transaction Total: </span>
                          <span className="font-bold text-slate-100 text-sm">{formatMoney(tx.subtotal)}</span>
                        </div>
                        <div className="bg-slate-950 text-emerald-400 border border-slate-800 px-3 py-1 rounded-lg text-xs font-extrabold shadow-2xs">
                          Running Balance: {formatMoney(item.runningBalance)}
                        </div>

                        {/* Action Buttons: Edit & Trash */}
                        <div className="flex items-center gap-1 border-l border-slate-800 pl-2">
                          <button
                            onClick={() => setEditingTransaction(tx)}
                            className="p-1.5 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded transition cursor-pointer"
                            title="Edit Transaction"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setDeletingTransaction(tx)}
                            className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-950/40 rounded transition cursor-pointer"
                            title="Delete Transaction"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => toggleExpand(item.id)}
                            className="p-1 text-slate-400 hover:text-slate-200 rounded transition cursor-pointer"
                          >
                            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Expandable Line Items Table */}
                    {isExpanded && (
                      <div className="overflow-x-auto pt-1 animate-fade-in">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead className="bg-slate-950/80 text-slate-400 font-semibold uppercase border-y border-slate-800">
                            <tr>
                              <th className="py-2 px-3">Item Name</th>
                              <th className="py-2 px-3 text-center">Quantity / Weight</th>
                              <th className="py-2 px-3 text-right">Unit Price</th>
                              <th className="py-2 px-3 text-right">Total</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/60 font-medium">
                            {(tx.items || []).map((lineItem, lIdx) => (
                              <tr key={lIdx} className="hover:bg-slate-800/40">
                                <td className="py-2.5 px-3 font-semibold text-slate-200 flex items-center gap-2">
                                  <Package className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                                  <span>{lineItem.itemName}</span>
                                </td>
                                <td className="py-2.5 px-3 text-center text-slate-300">{lineItem.quantity}</td>
                                <td className="py-2.5 px-3 text-right text-slate-300">{formatMoney(lineItem.unitPrice)}</td>
                                <td className="py-2.5 px-3 text-right font-bold text-slate-100">
                                  {formatMoney(lineItem.total)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {tx.notes && (
                      <p className="text-xs text-slate-400 italic pt-1">Note: {tx.notes}</p>
                    )}
                  </div>
                );
              }

              if (item.type === 'PAYMENT' && item.payment) {
                const pay = item.payment;
                return (
                  <div
                    key={`history-pay-${item.id}`}
                    className="bg-teal-950/40 rounded-xl border border-teal-900/60 p-4 shadow-md hover:border-teal-800 transition flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-teal-600 text-white rounded-lg flex items-center justify-center font-bold shadow-xs shrink-0">
                        <ArrowDownLeft className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-teal-200 text-sm">{formatDate(pay.date)}</h4>
                          <span className="text-xs font-bold uppercase bg-teal-900/80 text-teal-300 px-2 py-0.5 rounded border border-teal-700/80">
                            PAYMENT
                          </span>
                        </div>
                        <p className="text-xs text-teal-300/90 font-medium mt-0.5">
                          Paid: <strong className="text-teal-100">{formatMoney(pay.amount)}</strong>
                          {pay.notes ? ` • Note: ${pay.notes}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center">
                      <div className="bg-slate-950 text-emerald-400 border border-slate-800 px-3.5 py-1.5 rounded-lg text-xs font-extrabold shadow-2xs">
                        Running Balance: {formatMoney(item.runningBalance)}
                      </div>
                      <div className="flex items-center gap-1 border-l border-teal-900/80 pl-2">
                        <button
                          onClick={() => setEditingPayment(pay)}
                          className="p-1.5 text-teal-300/80 hover:text-teal-100 hover:bg-teal-900/40 rounded transition cursor-pointer"
                          title="Edit Payment"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeletingPayment(pay)}
                          className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-950/40 rounded transition cursor-pointer"
                          title="Delete Payment"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              }

              return null;
            })}
          </div>
        )}
      </div>

      {/* Custom Date Range PDF Selector Modal */}
      {isCustomPdfModalOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <Calendar className="w-5 h-5 text-indigo-400" />
                <h3 className="font-bold text-base text-slate-100">Export Custom Range PDF</h3>
              </div>
              <button
                onClick={() => setIsCustomPdfModalOpen(false)}
                className="text-slate-400 hover:text-slate-200 p-1 rounded cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Select the date range for <strong>{customer.name}</strong>'s Khata statement PDF export.
            </p>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-400">From Date</label>
                <input
                  type="date"
                  value={customPdfFrom}
                  onChange={(e) => setCustomPdfFrom(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-100 outline-none focus:border-indigo-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-400">To Date</label>
                <input
                  type="date"
                  value={customPdfTo}
                  onChange={(e) => setCustomPdfTo(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-100 outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setIsCustomPdfModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                disabled={!customPdfFrom || !customPdfTo || isExportingPdf}
                onClick={() => handleDownloadPdf('CUSTOM', customPdfFrom, customPdfTo)}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-lg shadow-sm transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isExportingPdf ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Generating PDF...</span>
                  </>
                ) : (
                  <>
                    <Download className="w-3.5 h-3.5" />
                    <span>Download PDF</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modals */}
      <DeleteTransactionModal
        isOpen={!!deletingTransaction}
        transaction={deletingTransaction}
        onClose={() => setDeletingTransaction(null)}
      />
      <DeletePaymentModal
        isOpen={!!deletingPayment}
        payment={deletingPayment}
        onClose={() => setDeletingPayment(null)}
      />
    </div>
  );
};

export default KhataDetailView;
