import React, { useState } from 'react';
import { useKhataStore } from '../../store/khataStore';
import { BarChart3, PieChart, TrendingUp } from 'lucide-react';

export const DashboardCharts: React.FC = () => {
  const { customers, dashboardStats, formatMoney } = useKhataStore();
  const [barView, setBarView] = useState<'metrics' | 'topCustomers'>('metrics');
  const [hoveredBarIndex, setHoveredBarIndex] = useState<number | null>(null);
  const [hoveredPieIndex, setHoveredPieIndex] = useState<number | null>(null);

  // Compute key totals from store
  const totalCredit = customers.reduce((sum, c) => sum + (c.totalCredit || 0), 0);
  const totalPaid = customers.reduce((sum, c) => sum + (c.totalPaid || 0), 0);
  const totalOutstanding = dashboardStats?.totalOutstanding ?? customers.reduce((sum, c) => sum + (c.outstandingBalance || 0), 0);
  const todaySales = dashboardStats?.todayTransactionsSubtotal ?? 0;
  const todayPayments = dashboardStats?.todayPaymentsAmount ?? 0;

  // --- Bar Chart Data ---
  const metricsBarData = [
    { label: 'Total Credit', value: totalCredit, color: 'bg-emerald-500', hoverColor: 'hover:bg-emerald-400', fillHex: '#10b981' },
    { label: 'Total Paid', value: totalPaid, color: 'bg-teal-500', hoverColor: 'hover:bg-teal-400', fillHex: '#14b8a6' },
    { label: 'Outstanding', value: totalOutstanding, color: 'bg-rose-500', hoverColor: 'hover:bg-rose-400', fillHex: '#f43f5e' },
    { label: "Today's Sales", value: todaySales, color: 'bg-sky-500', hoverColor: 'hover:bg-sky-400', fillHex: '#38bdf8' },
    { label: "Today's Paid", value: todayPayments, color: 'bg-amber-500', hoverColor: 'hover:bg-amber-400', fillHex: '#f59e0b' }
  ];

  const topCustomersData = [...customers]
    .sort((a, b) => (b.outstandingBalance || 0) - (a.outstandingBalance || 0))
    .slice(0, 5)
    .map(c => ({
      label: c.name,
      value: c.outstandingBalance || 0,
      color: 'bg-indigo-500',
      hoverColor: 'hover:bg-indigo-400',
      fillHex: '#6366f1'
    }));

  const activeBarData = barView === 'metrics' ? metricsBarData : topCustomersData;
  const maxBarValue = Math.max(...activeBarData.map(d => d.value), 1);

  // --- Pie / Donut Chart Data ---
  const pieSlices = [
    { label: 'Cash Payments Received', value: totalPaid, color: '#10b981', bgTailwind: 'bg-emerald-500' },
    { label: 'Outstanding Balance', value: totalOutstanding, color: '#f43f5e', bgTailwind: 'bg-rose-500' },
    { label: "Today's Credit Sales", value: todaySales, color: '#38bdf8', bgTailwind: 'bg-sky-500' }
  ];

  const pieTotal = pieSlices.reduce((sum, slice) => sum + slice.value, 0);

  // SVG Donut Math
  const radius = 65;
  const circumference = 2 * Math.PI * radius;
  let accumulatedPercent = 0;

  const sliceSegments = pieSlices.map((slice, idx) => {
    const percent = pieTotal > 0 ? slice.value / pieTotal : 0;
    const strokeDasharray = `${percent * circumference} ${circumference}`;
    const strokeDashoffset = -accumulatedPercent * circumference;
    accumulatedPercent += percent;
    return {
      ...slice,
      percent,
      strokeDasharray,
      strokeDashoffset,
      index: idx
    };
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 h-full">
      {/* LEFT COLUMN: BAR CHART */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col justify-between h-full">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-950/80 border border-emerald-800/80 rounded-xl text-emerald-400">
              <BarChart3 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-100 tracking-tight">
                {barView === 'metrics' ? 'Financial Overview' : 'Top Outstanding Customers'}
              </h2>
              <p className="text-[11px] text-slate-400 font-medium">
                {barView === 'metrics' ? 'Credit sales vs payments & balance' : 'Top 5 accounts by balance'}
              </p>
            </div>
          </div>

          {/* Toggle View Buttons */}
          <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800/80 text-[11px] font-semibold">
            <button
              onClick={() => setBarView('metrics')}
              className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                barView === 'metrics'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Metrics
            </button>
            <button
              onClick={() => setBarView('topCustomers')}
              className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                barView === 'topCustomers'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Top Accounts
            </button>
          </div>
        </div>

        {/* Bar Chart Graphics */}
        <div className="h-44 relative flex items-end justify-between gap-3 pt-6 pb-4 px-2 border-b border-slate-800/80">
          {/* Background Grid Lines */}
          <div className="absolute inset-0 flex flex-col justify-between pointer-events-none opacity-20">
            <div className="border-b border-slate-700 w-full" />
            <div className="border-b border-slate-700 w-full" />
            <div className="border-b border-slate-700 w-full" />
            <div className="border-b border-slate-700 w-full" />
          </div>

          {activeBarData.length === 0 || maxBarValue === 0 ? (
            <div className="w-full h-full flex flex-col items-center justify-center text-slate-500 text-xs">
              <TrendingUp className="w-7 h-7 text-slate-600 mb-1.5 opacity-50" />
              <span>No ledger activity recorded yet</span>
            </div>
          ) : (
            activeBarData.map((bar, idx) => {
              const heightPercent = maxBarValue > 0 ? Math.max((bar.value / maxBarValue) * 100, 6) : 6;
              const isHovered = hoveredBarIndex === idx;

              return (
                <div
                  key={idx}
                  className="flex-1 flex flex-col items-center h-full justify-end group relative z-10"
                  onMouseEnter={() => setHoveredBarIndex(idx)}
                  onMouseLeave={() => setHoveredBarIndex(null)}
                >
                  {/* Tooltip on Hover */}
                  {isHovered && (
                    <div className="absolute -top-9 bg-slate-950 border border-slate-700 text-slate-100 text-[10px] font-bold py-0.5 px-2 rounded-lg shadow-xl whitespace-nowrap animate-in fade-in zoom-in-95 z-20 pointer-events-none">
                      {bar.label}: <span className="text-emerald-400">{formatMoney(bar.value)}</span>
                    </div>
                  )}

                  {/* Value label above bar */}
                  <span className="text-[10px] font-bold text-slate-400 mb-1 tracking-tight truncate max-w-full">
                    {bar.value > 0 ? (bar.value >= 1000 ? `${(bar.value / 1000).toFixed(1)}k` : bar.value) : '0'}
                  </span>

                  {/* Bar pillar */}
                  <div className="w-full max-w-[40px] bg-slate-950/80 rounded-t-xl overflow-hidden p-0.5 border border-slate-800 flex items-end h-full">
                    <div
                      style={{ height: `${heightPercent}%` }}
                      className={`w-full ${bar.color} ${bar.hoverColor} rounded-t-lg transition-all duration-500 ease-out shadow-lg cursor-pointer ${
                        isHovered ? 'brightness-125 scale-105' : ''
                      }`}
                    />
                  </div>

                  {/* X Axis Label */}
                  <span className="text-[10px] font-semibold text-slate-400 mt-1.5 truncate max-w-full text-center">
                    {bar.label}
                  </span>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Summary */}
        <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-400 font-medium">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
            Dynamic Daily Ledger Feed
          </span>
          <span className="text-slate-300 font-semibold">
            Total Credit: {formatMoney(totalCredit)}
          </span>
        </div>
      </div>

      {/* RIGHT COLUMN: PIE / DONUT CHART */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col justify-between h-full">
        {/* Header */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-teal-950/80 border border-teal-800/80 rounded-xl text-teal-400">
              <PieChart className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-100 tracking-tight">
                Ledger Balance Distribution
              </h2>
              <p className="text-[11px] text-slate-400 font-medium">
                Proportion of payments, outstanding & sales
              </p>
            </div>
          </div>
        </div>

        {/* Donut Chart Graphics & Legend */}
        <div className="flex flex-col sm:flex-row items-center justify-around gap-4 py-1 border-b border-slate-800/80">
          {/* SVG Donut */}
          <div className="relative w-40 h-40 flex items-center justify-center shrink-0">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 160 160">
              <circle
                cx="80"
                cy="80"
                r={radius}
                className="stroke-slate-800"
                strokeWidth="18"
                fill="transparent"
              />
              {pieTotal > 0 ? (
                sliceSegments.map((slice) => {
                  const isHovered = hoveredPieIndex === slice.index;
                  return (
                    <circle
                      key={slice.index}
                      cx="80"
                      cy="80"
                      r={radius}
                      stroke={slice.color}
                      strokeWidth={isHovered ? 22 : 18}
                      strokeDasharray={slice.strokeDasharray}
                      strokeDashoffset={slice.strokeDashoffset}
                      fill="transparent"
                      className="transition-all duration-300 cursor-pointer"
                      onMouseEnter={() => setHoveredPieIndex(slice.index)}
                      onMouseLeave={() => setHoveredPieIndex(null)}
                    />
                  );
                })
              ) : (
                <circle
                  cx="80"
                  cy="80"
                  r={radius}
                  stroke="#334155"
                  strokeWidth="18"
                  fill="transparent"
                />
              )}
            </svg>

            {/* Inner Center Text */}
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none p-3">
              <span className="text-[9px] uppercase font-bold tracking-wider text-slate-400">
                {hoveredPieIndex !== null ? pieSlices[hoveredPieIndex].label : 'Total Ledger'}
              </span>
              <span className="text-xs font-extrabold text-slate-100 mt-0.5">
                {hoveredPieIndex !== null
                  ? formatMoney(pieSlices[hoveredPieIndex].value)
                  : formatMoney(pieTotal)}
              </span>
              {hoveredPieIndex !== null && pieTotal > 0 && (
                <span className="text-[9px] font-bold text-emerald-400">
                  {((pieSlices[hoveredPieIndex].value / pieTotal) * 100).toFixed(1)}%
                </span>
              )}
            </div>
          </div>

          {/* Interactive Legend List */}
          <div className="space-y-2.5 w-full max-w-xs">
            {pieSlices.map((slice, idx) => {
              const percent = pieTotal > 0 ? ((slice.value / pieTotal) * 100).toFixed(1) : '0.0';
              const isHovered = hoveredPieIndex === idx;

              return (
                <div
                  key={idx}
                  onMouseEnter={() => setHoveredPieIndex(idx)}
                  onMouseLeave={() => setHoveredPieIndex(null)}
                  className={`p-2 rounded-xl border transition cursor-pointer flex items-center justify-between ${
                    isHovered
                      ? 'bg-slate-800 border-slate-700 shadow-md scale-[1.02]'
                      : 'bg-slate-950/60 border-slate-800/80 hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full ${slice.bgTailwind} shrink-0`} />
                    <span className="text-[11px] font-semibold text-slate-200">{slice.label}</span>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] font-bold text-slate-100">{formatMoney(slice.value)}</div>
                    <div className="text-[9px] font-medium text-slate-400">{percent}%</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer Summary */}
        <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-400 font-medium">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-rose-500 inline-block" />
            Outstanding Ratio: {pieTotal > 0 ? ((totalOutstanding / pieTotal) * 100).toFixed(1) : 0}%
          </span>
          <span className="text-slate-300 font-semibold">
            Accounts Ratio Active
          </span>
        </div>
      </div>
    </div>
  );
};
