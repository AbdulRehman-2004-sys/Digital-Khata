import React, { useEffect } from 'react';
import { useKhataStore } from '../store/khataStore';
import { HardDrive, Download, Upload, AlertTriangle, ShieldCheck, RefreshCw, CheckCircle, Info, Database } from 'lucide-react';

export const BackupView: React.FC = () => {
  const {
    dbPath,
    isLoading,
    lastBackupInfo,
    pendingRestoreMetadata,
    pendingRestoreFilePath,
    isRestoreModalOpen,
    setRestoreModalOpen,
    fetchLastBackupInfo,
    backupDatabase,
    selectRestoreFileAndValidate,
    confirmRestore,
    relaunchApp,
    formatMoney,
    successMessage,
    error
  } = useKhataStore();

  useEffect(() => {
    fetchLastBackupInfo();
  }, [fetchLastBackupInfo]);

  const handleCreateBackup = async () => {
    await backupDatabase();
  };

  const handleSelectRestore = async () => {
    await selectRestoreFileAndValidate();
  };

  const handleConfirmRestore = async () => {
    await confirmRestore();
  };

  const handleCancelRestore = () => {
    setRestoreModalOpen(false);
  };

  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-100">BACKUP & RESTORE</h1>
        <p className="text-sm text-slate-400 mt-1">
          Protect your shopkeeper financial records with offline USB-based database backups.
        </p>
      </div>

      {/* Active Database Location Card */}
      <div className="bg-slate-900 p-5 rounded-xl border border-slate-800 shadow-md space-y-2">
        <div className="flex items-center gap-2 text-slate-200 font-bold text-sm">
          <HardDrive className="w-4 h-4 text-emerald-400" />
          <span>Active Khata Database File</span>
        </div>
        <p className="text-xs text-slate-300 font-mono bg-slate-950/80 p-2.5 rounded-lg border border-slate-800 break-all">
          {dbPath || 'khata.db'}
        </p>
      </div>

      {/* Main Backup & Restore Section Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Create Backup Card */}
        <div className="bg-slate-900 p-6 rounded-xl border border-slate-800 shadow-md flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="w-12 h-12 bg-emerald-950/60 border border-emerald-800/60 rounded-xl flex items-center justify-center text-emerald-400">
              <Download className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-100">Create Backup</h2>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Protect your Khata data by saving a copy to a USB drive.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <div className="bg-slate-950/80 p-3 rounded-lg border border-slate-800">
              <div className="text-xs font-medium text-slate-400">Last Backup:</div>
              <div className="text-sm font-semibold text-slate-200 mt-0.5">
                {lastBackupInfo?.date || 'No backup recorded yet'}
              </div>
            </div>

            <button
              onClick={handleCreateBackup}
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-2 py-3 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold text-sm rounded-lg shadow-sm transition"
            >
              {isLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              <span>Create Backup</span>
            </button>
          </div>
        </div>

        {/* Restore Backup Card */}
        <div className="bg-slate-900 p-6 rounded-xl border border-slate-800 shadow-md flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="w-12 h-12 bg-amber-950/60 border border-amber-800/60 rounded-xl flex items-center justify-center text-amber-400">
              <Upload className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-100">Restore Backup</h2>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Restore your Khata data from a previous backup.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <div className="bg-amber-950/30 p-3 rounded-lg border border-amber-900/50 text-xs text-amber-300 space-y-1">
              <div className="font-semibold flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                <span>Restoration Warning</span>
              </div>
              <p className="text-[11px] leading-tight text-amber-300/80">
                Restoring will replace current data with the backup file. Pre-restore safety backup is created automatically.
              </p>
            </div>

            <button
              onClick={handleSelectRestore}
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-2 py-3 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white font-semibold text-sm rounded-lg shadow-sm transition"
            >
              {isLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
              <span>Restore Backup</span>
            </button>
          </div>
        </div>
      </div>

      {/* Backup Information Panel */}
      <div className="bg-slate-900 p-6 rounded-xl border border-slate-800 shadow-md space-y-4">
        <div className="flex items-center gap-2 text-slate-100 font-bold border-b border-slate-800 pb-3">
          <Info className="w-5 h-5 text-blue-400" />
          <h2>Backup Information</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="p-3 bg-slate-950/80 rounded-lg border border-slate-800 space-y-1">
            <div className="text-slate-400 font-medium uppercase tracking-wider text-[10px]">Last backup date/time</div>
            <div className="font-bold text-slate-200 text-sm">{lastBackupInfo?.date || 'Never'}</div>
          </div>

          <div className="p-3 bg-slate-950/80 rounded-lg border border-slate-800 space-y-1">
            <div className="text-slate-400 font-medium uppercase tracking-wider text-[10px]">Backup status</div>
            <div className="font-bold text-sm flex items-center gap-1.5">
              {lastBackupInfo?.status === 'SUCCESS' ? (
                <>
                  <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="text-emerald-400">Verified & Safe</span>
                </>
              ) : lastBackupInfo?.status === 'FAILED' ? (
                <>
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span className="text-rose-400">Validation Failed</span>
                </>
              ) : (
                <span className="text-slate-400">No backup performed</span>
              )}
            </div>
          </div>

          <div className="p-3 bg-slate-950/80 rounded-lg border border-slate-800 space-y-1">
            <div className="text-slate-400 font-medium uppercase tracking-wider text-[10px]">Backup location</div>
            <div className="font-mono text-slate-300 text-[11px] truncate" title={lastBackupInfo?.location || 'N/A'}>
              {lastBackupInfo?.location || 'N/A'}
            </div>
          </div>
        </div>
      </div>

      {/* USB Safety Guarantee Banner */}
      <div className="bg-slate-950 text-slate-200 p-5 rounded-xl border border-slate-800 flex items-start gap-4 shadow-sm">
        <ShieldCheck className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
        <div className="text-xs space-y-1">
          <h3 className="font-bold text-sm text-white">Offline USB Security</h3>
          <p className="text-slate-400 leading-relaxed">
            All backups remain completely offline on your local computer or USB drive. Khata never uploads your financial ledger to the internet or cloud.
          </p>
        </div>
      </div>

      {/* Restore Confirmation Modal (Requirement 11) */}
      {isRestoreModalOpen && pendingRestoreMetadata && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 rounded-xl shadow-2xl border border-slate-800 w-full max-w-lg p-6 space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center gap-3 text-amber-400 border-b border-slate-800 pb-3">
              <Database className="w-7 h-7 shrink-0 text-amber-400" />
              <div>
                <h3 className="font-bold text-lg text-slate-100">Backup Information</h3>
                <p className="text-xs text-slate-400">Inspect backup details before confirming restore</p>
              </div>
            </div>

            {/* Backup Information Grid */}
            <div className="bg-slate-950/80 p-4 rounded-xl border border-slate-800 text-xs space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-slate-400 font-medium block">Backup Date:</span>
                  <span className="font-bold text-slate-200 text-sm">{pendingRestoreMetadata.createdAt}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-medium block">Database Version:</span>
                  <span className="font-bold text-slate-200 text-sm">{pendingRestoreMetadata.schemaVersion || '1.0'}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-800">
                <div>
                  <span className="text-slate-400 font-medium block">Customers:</span>
                  <span className="font-bold text-slate-200 text-sm">{pendingRestoreMetadata.totalCustomers}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-medium block">Outstanding:</span>
                  <span className="font-bold text-emerald-400 text-sm">
                    {formatMoney(pendingRestoreMetadata.totalOutstanding)}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-800">
                <div>
                  <span className="text-slate-400 font-medium block">Transactions:</span>
                  <span className="font-bold text-slate-200 text-sm">{pendingRestoreMetadata.totalTransactions}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-medium block">Payments:</span>
                  <span className="font-bold text-slate-200 text-sm">{pendingRestoreMetadata.totalPayments}</span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-800">
                <span className="text-slate-400 font-medium block">File:</span>
                <span className="font-mono text-slate-300 text-[11px] break-all">
                  {pendingRestoreFilePath ? pendingRestoreFilePath.split(/[/\\]/).pop() : 'backup.db'}
                </span>
              </div>
            </div>

            {/* Warning Text */}
            <div className="bg-rose-950/40 border border-rose-900/60 rounded-lg p-3 text-xs text-rose-300 font-medium space-y-1">
              <div className="font-bold flex items-center gap-1.5 text-rose-300">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>WARNING:</span>
              </div>
              <p>
                Restoring this backup will replace the current Khata database with the selected backup.
              </p>
            </div>

            {/* Modal Buttons */}
            <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-800">
              <button
                onClick={handleCancelRestore}
                disabled={isLoading}
                className="px-4 py-2.5 text-xs font-semibold text-slate-400 hover:bg-slate-800 rounded-lg transition"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmRestore}
                disabled={isLoading}
                className="px-5 py-2.5 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white font-semibold text-xs rounded-lg shadow-sm transition flex items-center gap-2"
              >
                {isLoading && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                <span>Confirm Restore</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Relaunch Prompt Banner if Restore Succeeded */}
      {successMessage && successMessage.includes('restart') && (
        <div className="bg-emerald-900 text-emerald-100 p-4 rounded-xl flex items-center justify-between shadow-lg animate-in fade-in">
          <div className="flex items-center gap-3">
            <CheckCircle className="w-6 h-6 text-emerald-400 shrink-0" />
            <div className="text-xs">
              <div className="font-bold text-sm text-white">Restore Complete!</div>
              <p className="text-emerald-200 mt-0.5">{successMessage}</p>
            </div>
          </div>
          <button
            onClick={() => relaunchApp()}
            className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-lg transition shadow"
          >
            Restart Now
          </button>
        </div>
      )}
    </div>
  );
};
