import React, { useEffect } from 'react';
import { useKhataStore } from '../store/khataStore';
import { Users, AlertTriangle, TrendingUp, ArrowDownLeft } from 'lucide-react';
import { SummaryCard } from './dashboard/SummaryCard';
import { DashboardCharts } from './dashboard/DashboardCharts';

export const DashboardView: React.FC = () => {
  const {
    dashboardStats,
    fetchDashboardStats,
    customers,
    fetchCustomers,
    isLoading,
    isDbConnected,
    dbError,
    formatMoney
  } = useKhataStore();

  useEffect(() => {
    fetchDashboardStats();
    fetchCustomers();
  }, []);

  const totalCustomers = dashboardStats?.totalCustomers ?? customers.length ?? 0;
  const totalOutstanding = dashboardStats?.totalOutstanding ?? 0;
  const todayTxCount = dashboardStats?.todayTransactionsCount ?? 0;
  const todayTxSubtotal = dashboardStats?.todayTransactionsSubtotal ?? 0;
  const todayPayCount = dashboardStats?.todayPaymentsCount ?? 0;
  const todayPayAmount = dashboardStats?.todayPaymentsAmount ?? 0;

  return (
    <div className="p-6 space-y-4 max-w-7xl mx-auto flex flex-col h-[calc(100vh-65px)] overflow-hidden">
      {(!isDbConnected || (dbError && !dashboardStats)) && (
        <div className="p-3 bg-rose-950/80 border border-rose-800 text-rose-200 rounded-xl text-xs font-semibold flex items-center justify-between shrink-0">
          <span>Unable to load dashboard data. Please check SQLite connection.</span>
          <button
            onClick={() => {
              fetchDashboardStats();
              fetchCustomers();
            }}
            className="px-3 py-1 bg-rose-600 text-white rounded-md text-xs hover:bg-rose-500 transition cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Summary Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 shrink-0">
        <SummaryCard
          title="Total Customers"
          value={totalCustomers}
          icon={Users}
          iconBgColor="bg-slate-800"
          iconColor="text-slate-300"
          valueColor="text-slate-100"
          isLoading={isLoading && !dashboardStats}
        />

        <SummaryCard
          title="Total Outstanding"
          value={formatMoney(totalOutstanding)}
          icon={AlertTriangle}
          iconBgColor="bg-rose-950/60"
          iconColor="text-rose-400"
          valueColor="text-rose-400"
          isLoading={isLoading && !dashboardStats}
        />

        <SummaryCard
          title="Today's Transactions"
          value={todayTxCount}
          subtitle={`${formatMoney(todayTxSubtotal)} total sales`}
          icon={TrendingUp}
          iconBgColor="bg-emerald-950/60"
          iconColor="text-emerald-400"
          valueColor="text-slate-100"
          isLoading={isLoading && !dashboardStats}
        />

        <SummaryCard
          title="Today's Payments"
          value={formatMoney(todayPayAmount)}
          subtitle={`${todayPayCount} payments recorded`}
          icon={ArrowDownLeft}
          iconBgColor="bg-teal-950/60"
          iconColor="text-teal-400"
          valueColor="text-teal-400"
          isLoading={isLoading && !dashboardStats}
        />
      </div>

      {/* Dynamic Charts (Left Bar Chart & Right Pie Chart) */}
      <div className="flex-1 min-h-0">
        <DashboardCharts />
      </div>
    </div>
  );
};
