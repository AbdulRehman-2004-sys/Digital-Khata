import React, { useEffect, useState } from 'react';
import { useKhataStore } from '../store/khataStore';
import { FileText, Download, BookOpen, Loader2 } from 'lucide-react';

export const ReportsView: React.FC = () => {
  const { customers, fetchCustomers, setSelectedCustomerId, settings, formatMoney } = useKhataStore();
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    fetchCustomers();
  }, []);

  const totalCreditSales = customers.reduce((sum, c) => sum + (c.totalCredit || 0), 0);
  const totalCashReceived = customers.reduce((sum, c) => sum + (c.totalPaid || 0), 0);
  const totalOutstanding = customers.reduce((sum, c) => sum + (c.outstandingBalance || 0), 0);

  const handleExportPDF = async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      const reportDateStr = new Date().toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });

      const reportData = {
        shopName: settings.shopName || 'Taimoor Akram & Brothers (Iron Merchants)',
        shopLogo: settings.shopLogo,
        shopAddress: settings.shopAddress,
        shopPhone: settings.shopPhone,
        reportDateStr,
        totalCustomers: customers.length,
        totalCreditSales,
        totalCashReceived,
        totalOutstanding,
        customers: customers.map((c) => ({
          name: c.name,
          phone: c.phone,
          totalCredit: c.totalCredit || 0,
          totalPaid: c.totalPaid || 0,
          outstandingBalance: c.outstandingBalance || 0
        }))
      };

      if ((window as any).electronAPI?.exportReportPDF) {
        await (window as any).electronAPI.exportReportPDF(reportData);
      } else {
        window.print();
      }
    } catch (err) {
      console.error('PDF export failed:', err);
    } finally {
      setIsExporting(false);
    }
  };

  const reportDateStr = new Date().toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto print:p-8 print:bg-white print:max-w-none">
      {/* Print-Only Header with Shop Name & Logo */}
      <div className="hidden print:flex items-center justify-between border-b-2 border-slate-900 pb-4 mb-6">
        <div className="flex items-center gap-4">
          {settings.shopLogo ? (
            <img src={settings.shopLogo} alt="Shop Logo" className="w-16 h-16 rounded-xl object-cover border border-slate-300" />
          ) : (
            <div className="w-16 h-16 rounded-xl bg-emerald-600 text-white font-bold text-2xl flex items-center justify-center">
              {settings.shopName ? settings.shopName.charAt(0).toUpperCase() : 'K'}
            </div>
          )}
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">{settings.shopName || 'Khata Customer Ledger'}</h1>
            {settings.shopAddress && <p className="text-xs text-slate-600 font-medium">{settings.shopAddress}</p>}
            {settings.shopPhone && <p className="text-xs text-slate-600 font-medium">Phone: {settings.shopPhone}</p>}
          </div>
        </div>
        <div className="text-right">
          <h2 className="text-lg font-bold text-slate-800 uppercase tracking-wide">Summary Report</h2>
          <p className="text-xs text-slate-500 font-medium mt-1">Generated: {reportDateStr}</p>
        </div>
      </div>

      {/* Screen Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Ledger & Financial Reports</h1>
          <p className="text-sm text-slate-400">Comprehensive customer credit ledger balances and report statement</p>
        </div>

        <button
          disabled={isExporting}
          onClick={handleExportPDF}
          className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm rounded-lg shadow-sm transition cursor-pointer disabled:opacity-50"
        >
          {isExporting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Generating PDF...</span>
            </>
          ) : (
            <>
              <FileText className="w-4 h-4" />
              <span>Export PDF Summary Report</span>
            </>
          )}
        </button>
      </div>

      {/* Summary Cards Row - Dark Theme */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 print:grid-cols-4 print:gap-4 print:mb-6">
        <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 shadow-md print:bg-white print:border-slate-300">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wide print:text-slate-500">Total Customers</span>
          <h3 className="text-2xl font-extrabold text-slate-100 mt-1 print:text-slate-900">{customers.length}</h3>
        </div>

        <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 shadow-md print:bg-white print:border-slate-300">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wide print:text-slate-500">Total Credit Sales</span>
          <h3 className="text-2xl font-extrabold text-slate-100 mt-1 print:text-slate-900">{formatMoney(totalCreditSales)}</h3>
        </div>

        <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 shadow-md print:bg-white print:border-slate-300">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wide print:text-slate-500">Total Cash Received</span>
          <h3 className="text-2xl font-extrabold text-emerald-400 mt-1 print:text-emerald-600">{formatMoney(totalCashReceived)}</h3>
        </div>

        <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 shadow-md print:bg-white print:border-slate-300">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wide print:text-slate-500">Total Outstanding</span>
          <h3 className="text-2xl font-extrabold text-rose-400 mt-1 print:text-rose-600">{formatMoney(totalOutstanding)}</h3>
        </div>
      </div>

      {/* Report Table - Dark Theme */}
      <div className="bg-slate-900 rounded-xl border border-slate-800 shadow-md overflow-hidden print:bg-white print:border-slate-300 print:shadow-none">
        <table className="w-full text-left border-collapse text-sm">
          <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 uppercase text-[11px] font-bold tracking-wider print:bg-slate-100 print:text-slate-600">
            <tr>
              <th className="py-3.5 px-6">Customer Name</th>
              <th className="py-3.5 px-6">Phone Number</th>
              <th className="py-3.5 px-6 text-right">Total Credit Sales</th>
              <th className="py-3.5 px-6 text-right">Total Cash Received</th>
              <th className="py-3.5 px-6 text-right">Outstanding Balance</th>
              <th className="py-3.5 px-6 text-center print:hidden">Khata</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 font-medium print:divide-slate-200">
            {customers.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-slate-500">
                  No customers found in ledger.
                </td>
              </tr>
            ) : (
              customers.map((c) => (
                <tr key={c.id} className="hover:bg-slate-800/50 transition">
                  <td className="py-3.5 px-6 font-bold text-slate-100 print:text-slate-900">{c.name}</td>
                  <td className="py-3.5 px-6 text-slate-400 print:text-slate-600">{c.phone}</td>
                  <td className="py-3.5 px-6 text-right text-slate-300 print:text-slate-700">{formatMoney(c.totalCredit)}</td>
                  <td className="py-3.5 px-6 text-right text-emerald-400 print:text-emerald-600">{formatMoney(c.totalPaid)}</td>
                  <td className="py-3.5 px-6 text-right font-bold text-rose-400 print:text-rose-600">
                    {formatMoney(c.outstandingBalance)}
                  </td>
                  <td className="py-3.5 px-6 text-center print:hidden">
                    <button
                      onClick={() => {
                        setSelectedCustomerId(c.id);
                      }}
                      className="p-1.5 text-slate-400 hover:text-emerald-400 hover:bg-slate-800 rounded-md transition cursor-pointer"
                      title="Open Khata Detail"
                    >
                      <BookOpen className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Print Footer Notice */}
      <div className="hidden print:block text-center text-xs text-slate-400 font-medium pt-6 border-t border-slate-200">
        Khata Customer Ledger System • Developed By Abdul Rehman
      </div>
    </div>
  );
};
