import React from 'react';
import { LucideIcon } from 'lucide-react';

interface SummaryCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  iconBgColor?: string;
  iconColor?: string;
  valueColor?: string;
  isLoading?: boolean;
}

export const SummaryCard: React.FC<SummaryCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  iconBgColor = 'bg-slate-800',
  iconColor = 'text-slate-300',
  valueColor = 'text-slate-100',
  isLoading = false
}) => {
  return (
    <div className="bg-slate-900 p-5 rounded-xl border border-slate-800 shadow-lg flex items-center justify-between transition hover:border-slate-700">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{title}</p>
        {isLoading ? (
          <div className="h-8 w-28 bg-slate-800 animate-pulse rounded mt-2"></div>
        ) : (
          <h3 className={`text-2xl font-bold mt-1 ${valueColor}`}>
            {typeof value === 'number' ? value.toLocaleString() : value}
          </h3>
        )}
        {subtitle && !isLoading && (
          <p className="text-xs text-slate-400 mt-1 font-medium">{subtitle}</p>
        )}
      </div>
      <div className={`w-12 h-12 ${iconBgColor} rounded-lg flex items-center justify-center ${iconColor} shrink-0`}>
        <Icon className="w-6 h-6" />
      </div>
    </div>
  );
};
