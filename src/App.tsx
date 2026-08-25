import React, { useEffect } from 'react';
import { useKhataStore } from './store/khataStore';
import { SplashPreloader } from './components/SplashPreloader';
import { LoginView } from './components/LoginView';
import { NavigationSidebar } from './components/NavigationSidebar';
import { Header } from './components/Header';
import { DashboardView } from './components/DashboardView';
import { CustomersView } from './components/CustomersView';
import { ReportsView } from './components/ReportsView';
import { BackupView } from './components/BackupView';
import { SettingsView } from './components/SettingsView';

import { AddCustomerModal } from './components/modals/AddCustomerModal';
import { AddTransactionModal } from './components/modals/AddTransactionModal';
import { AddPaymentModal } from './components/modals/AddPaymentModal';

export const App: React.FC = () => {
  const {
    activeTab,
    isSplashLoading,
    setSplashLoading,
    isAuthenticated,
    checkSession,
    fetchDbPath,
    fetchSettings
  } = useKhataStore();

  useEffect(() => {
    const initApp = async () => {
      try {
        await fetchDbPath();
        await fetchSettings();
        await checkSession();
      } catch (e) {
        console.error('Initialization error:', e);
      } finally {
        setTimeout(() => {
          setSplashLoading(false);
        }, 1500);
      }
    };
    initApp();
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isAuthenticated) return;

      // Ctrl+K -> Focus customer search
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        const searchInput = document.getElementById('global-customer-search-input');
        if (searchInput) {
          (searchInput as HTMLInputElement).focus();
        }
        return;
      }

      // Ctrl+N -> Primary action based on context (when not typing in form)
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n') {
        const activeElem = document.activeElement;
        const isTyping = activeElem && (activeElem.tagName === 'INPUT' || activeElem.tagName === 'TEXTAREA' || activeElem.tagName === 'SELECT');
        if (!isTyping) {
          e.preventDefault();
          const { activeTab, setAddCustomerOpen, setAddTransactionOpen } = useKhataStore.getState();
          if (activeTab === 'customers') {
            setAddCustomerOpen(true);
          } else {
            setAddTransactionOpen(true);
          }
        }
        return;
      }

      // Escape -> Close active modals
      if (e.key === 'Escape') {
        const {
          isAddCustomerOpen,
          setAddCustomerOpen,
          isAddTransactionOpen,
          setAddTransactionOpen,
          isAddPaymentOpen,
          setAddPaymentOpen,
          setEditingCustomer
        } = useKhataStore.getState();

        if (isAddCustomerOpen) { setAddCustomerOpen(false); setEditingCustomer(null); }
        if (isAddTransactionOpen) setAddTransactionOpen(false);
        if (isAddPaymentOpen) setAddPaymentOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAuthenticated]);

  if (isSplashLoading) {
    return <SplashPreloader />;
  }

  if (!isAuthenticated) {
    return <LoginView />;
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#0B0F17] text-slate-100">
      {/* Navigation Sidebar */}
      <NavigationSidebar />

      {/* Main Workspace Area */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden bg-[#0B0F17]">
        {activeTab === 'dashboard' && <Header />}

        <main className="flex-1 overflow-y-auto bg-[#0B0F17]">
          {activeTab === 'dashboard' && <DashboardView />}
          {(activeTab === 'customers' || activeTab === 'khata') && <CustomersView />}
          {activeTab === 'reports' && <ReportsView />}
          {activeTab === 'backup' && <BackupView />}
          {activeTab === 'settings' && <SettingsView />}
        </main>
      </div>

      {/* Modals */}
      <AddCustomerModal />
      <AddTransactionModal />
      <AddPaymentModal />
    </div>
  );
};

export default App;
