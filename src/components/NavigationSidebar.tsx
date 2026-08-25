import React from 'react';
import { useKhataStore, ActiveTab } from '../store/khataStore';
import {
  LayoutDashboard,
  Users,
  BookOpen,
  FileText,
  Database,
  Settings,
  HardDrive,
  CheckCircle2,
  AlertCircle,
  LogOut
} from 'lucide-react';

export const NavigationSidebar: React.FC = () => {
  const { activeTab, setActiveTab, dbPath, isDbConnected, settings } = useKhataStore();

  const navItems: { id: ActiveTab; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
    { id: 'customers', label: 'Customers', icon: <Users className="w-5 h-5" /> },
    { id: 'backup', label: 'Backup & Restore', icon: <HardDrive className="w-5 h-5" /> },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-5 h-5" /> },
    { id: 'reports', label: 'Reports', icon: <FileText className="w-5 h-5" /> },
  ];

  return (
    <aside className="w-64 bg-slate-900 text-slate-100 flex flex-col h-screen border-r border-slate-800 select-none">
      {/* Brand Header */}
      <div className="p-5 border-b border-slate-800 flex items-start gap-3">
        {settings.shopLogo ? (
          <img
            src={settings.shopLogo}
            alt="Shop Logo"
            className="w-10 h-10 rounded-lg object-cover border border-slate-700 shadow-md shrink-0 mt-0.5"
          />
        ) : (
          <div className="w-10 h-10 rounded-lg bg-emerald-600 flex items-center justify-center font-bold text-xl text-white shadow-md shrink-0 mt-0.5">
            {settings.shopName ? settings.shopName.charAt(0).toUpperCase() : 'K'}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="font-bold text-sm leading-snug text-white break-words" title={settings.shopName || 'KHATA'}>
            {settings.shopName || 'KHATA'}
          </h1>
          <p className="text-xs text-emerald-400 font-semibold truncate mt-0.5">
            Iron Merchants {settings.shopPhone ? `• ${settings.shopPhone}` : ''}
          </p>
        </div>
      </div>

      {/* Nav Menu */}
      <nav className="flex-1 px-3 py-6 space-y-1.5 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-lg text-sm font-semibold transition-all duration-150 ${
                isActive
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* DB Connection Status, Logout & Developer Credit */}
      <div className="p-4 border-t border-slate-800 bg-slate-950/60 space-y-3">
        <div className="flex items-center gap-2">
          {isDbConnected ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          )}
          <span className="text-xs font-semibold tracking-wide text-slate-300">
            {isDbConnected ? 'Offline SQLite Active' : 'Database Error'}
          </span>
        </div>

        <button
          onClick={() => useKhataStore.getState().logout()}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-slate-800 hover:bg-rose-950/60 hover:text-rose-300 text-slate-300 text-xs font-semibold rounded-lg border border-slate-700/80 transition"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Logout</span>
        </button>

        <div className="pt-2 border-t border-slate-800/80 flex flex-col">
          <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Developed By</span>
          <span className="text-xs font-bold text-emerald-400">Abdul Rehman</span>
        </div>
      </div>
    </aside>
  );
};
