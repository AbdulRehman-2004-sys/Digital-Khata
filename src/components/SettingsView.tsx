import React, { useState, useEffect } from 'react';
import { useKhataStore } from '../store/khataStore';
import {
  Store,
  Coins,
  Printer,
  HardDrive,
  FolderOpen,
  Save,
  RotateCcw,
  AlertTriangle,
  Info,
  CheckCircle,
  Loader2,
  X
} from 'lucide-react';

export const SettingsView: React.FC = () => {
  const {
    settings,
    fetchSettings,
    saveSettings,
    resetSettings,
    selectDefaultBackupLocation,
    dbPath,
    changeDbPath,
    changeLogo,
    resetLogoToDefault,
    isLoading
  } = useKhataStore();

  // Local state for settings form
  const [shopName, setShopName] = useState('');
  const [shopAddress, setShopAddress] = useState('');
  const [shopPhone, setShopPhone] = useState('');
  const [shopLogo, setShopLogo] = useState('');

  const [currencyCode, setCurrencyCode] = useState('PKR');
  const [currencySymbol, setCurrencySymbol] = useState('Rs.');

  const [printerType, setPrinterType] = useState('None');
  const [printerName, setPrinterName] = useState('');
  const [paperSize, setPaperSize] = useState('80mm');

  const [backupLocation, setBackupLocation] = useState('');
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  useEffect(() => {
    if (settings) {
      setShopName(settings.shopName || '');
      setShopAddress(settings.shopAddress || '');
      setShopPhone(settings.shopPhone || '');
      setShopLogo(settings.shopLogo || '');
      setCurrencyCode(settings.currencyCode || 'PKR');
      setCurrencySymbol(settings.currencySymbol || 'Rs.');
      setPrinterType(settings.printerType || 'None');
      setPrinterName(settings.printerName || '');
      setPaperSize(settings.paperSize || '80mm');
      setBackupLocation(settings.backupLocation || '');
    }
  }, [settings]);

  const handleCancel = () => {
    setValidationError(null);
    setToastMessage(null);
    if (settings) {
      setShopName(settings.shopName || '');
      setShopAddress(settings.shopAddress || '');
      setShopPhone(settings.shopPhone || '');
      setShopLogo(settings.shopLogo || '');
      setCurrencyCode(settings.currencyCode || 'PKR');
      setCurrencySymbol(settings.currencySymbol || 'Rs.');
      setPrinterType(settings.printerType || 'None');
      setPrinterName(settings.printerName || '');
      setPaperSize(settings.paperSize || '80mm');
      setBackupLocation(settings.backupLocation || '');
    }
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        setValidationError('Shop logo image must be under 2MB.');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setShopLogo(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveChanges = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isSaving) return;

    setValidationError(null);
    setToastMessage(null);

    const trimmedShopName = shopName.trim();
    if (!trimmedShopName) {
      setValidationError('Shop Name is required.');
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        shopName: trimmedShopName,
        shopAddress: shopAddress.trim(),
        shopPhone: shopPhone.trim(),
        shopLogo: shopLogo,
        currencyCode: currencyCode.trim() || 'PKR',
        currencySymbol: currencySymbol.trim() || 'Rs.',
        printerType,
        printerName: printerName.trim(),
        paperSize,
        backupLocation: backupLocation.trim()
      };

      const success = await saveSettings(payload);
      if (success !== false) {
        setToastMessage('Settings saved successfully!');
        setTimeout(() => setToastMessage(null), 3500);
      }
    } catch (err: any) {
      setValidationError(err.message || 'Failed to save settings.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetSettings = async () => {
    setIsResetModalOpen(false);
    await resetSettings();
    setToastMessage('Settings reset to default values.');
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleChangeDbLocation = async () => {
    try {
      const selectRes = await window.electronAPI.selectDbLocation();
      if (selectRes.success && selectRes.data) {
        await changeDbPath(selectRes.data);
      }
    } catch (e: any) {
      console.error('Failed to change database location:', e);
    }
  };

  const handleChangeBackupLocation = async () => {
    try {
      const folder = await selectDefaultBackupLocation();
      if (folder) {
        setBackupLocation(folder);
      }
    } catch (e: any) {
      console.error('Failed to select backup location:', e);
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto pb-16">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-100">Settings</h1>
        <p className="text-sm text-slate-400 mt-1">
          Configure shop information, currency, logo, and storage locations.
        </p>
      </div>

      {toastMessage && (
        <div className="bg-emerald-950/80 border border-emerald-800 text-emerald-300 px-4 py-3 rounded-xl flex items-center justify-between text-sm shadow-md animate-in fade-in zoom-in-95">
          <div className="flex items-center gap-2 font-bold">
            <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{toastMessage}</span>
          </div>
          <button onClick={() => setToastMessage(null)} className="text-emerald-400 hover:text-emerald-200 font-bold cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {validationError && (
        <div className="bg-rose-950/60 border border-rose-900/60 text-rose-300 px-4 py-3 rounded-xl flex items-center justify-between text-sm animate-in fade-in">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span className="font-semibold">{validationError}</span>
          </div>
          <button onClick={() => setValidationError(null)} className="text-rose-400 hover:text-rose-200 font-bold cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <form onSubmit={handleSaveChanges} className="space-y-6">
        {/* Section 1: Shop Information */}
        <div className="bg-slate-900 p-6 rounded-xl border border-slate-800 shadow-md space-y-5">
          <div className="flex items-center gap-2 font-bold text-slate-100 text-lg border-b border-slate-800 pb-3">
            <Store className="w-5 h-5 text-emerald-400" />
            <span>Shop Information</span>
          </div>

          {/* Logo Upload & Central Branding Controls */}
          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wide mb-2">
              Shop Logo (Centralized Single Source of Truth)
            </label>
            <div className="flex flex-wrap items-center gap-4">
              {settings.shopLogo ? (
                <div className="relative group">
                  <img
                    src={settings.shopLogo}
                    alt="Shop Logo Preview"
                    className="w-14 h-14 rounded-xl object-cover border border-slate-700 shadow-sm bg-slate-950"
                  />
                </div>
              ) : (
                <div className="w-14 h-14 bg-slate-950 border border-dashed border-slate-800 rounded-xl flex items-center justify-center text-emerald-500 font-extrabold text-xl shadow-xs">
                  {(shopName || 'K').charAt(0).toUpperCase()}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => changeLogo()}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs rounded-lg transition border border-slate-700 cursor-pointer"
                >
                  {settings.shopLogo ? 'Change Logo' : 'Upload Logo'}
                </button>

                {settings.shopLogo && (
                  <button
                    type="button"
                    onClick={() => resetLogoToDefault()}
                    className="px-3.5 py-2 bg-slate-800 hover:bg-rose-950/80 hover:text-rose-300 text-slate-400 font-semibold text-xs rounded-lg transition border border-slate-700/80 cursor-pointer"
                  >
                    Reset to Default Logo
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wide mb-1.5">
                Shop Name *
              </label>
              <input
                type="text"
                required
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                placeholder="e.g. Taimoor Akram & Brothers"
                className="w-full px-3.5 py-2.5 bg-slate-800/90 border border-slate-700/80 rounded-lg text-sm text-slate-100 placeholder-slate-500 outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wide mb-1.5">
                Phone Number
              </label>
              <input
                type="text"
                value={shopPhone}
                onChange={(e) => setShopPhone(e.target.value)}
                placeholder="e.g. 03001234567"
                className="w-full px-3.5 py-2.5 bg-slate-800/90 border border-slate-700/80 rounded-lg text-sm text-slate-100 placeholder-slate-500 outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wide mb-1.5">
              Shop Address
            </label>
            <input
              type="text"
              value={shopAddress}
              onChange={(e) => setShopAddress(e.target.value)}
              placeholder="e.g. Main Bazar, Rahim Yar Khan"
              className="w-full px-3.5 py-2.5 bg-slate-800/90 border border-slate-700/80 rounded-lg text-sm text-slate-100 placeholder-slate-500 outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition"
            />
          </div>
        </div>

        {/* Section 2: Currency */}
        <div className="bg-slate-900 p-6 rounded-xl border border-slate-800 shadow-md space-y-4">
          <div className="flex items-center gap-2 font-bold text-slate-100 text-lg border-b border-slate-800 pb-3">
            <Coins className="w-5 h-5 text-emerald-400" />
            <span>Currency</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wide mb-1.5">
                Currency Code
              </label>
              <select
                value={currencyCode}
                onChange={(e) => {
                  setCurrencyCode(e.target.value);
                  if (e.target.value === 'PKR') setCurrencySymbol('Rs.');
                  if (e.target.value === 'USD') setCurrencySymbol('$');
                  if (e.target.value === 'EUR') setCurrencySymbol('€');
                  if (e.target.value === 'GBP') setCurrencySymbol('£');
                  if (e.target.value === 'AED') setCurrencySymbol('AED');
                  if (e.target.value === 'SAR') setCurrencySymbol('SAR');
                }}
                className="w-full px-3.5 py-2.5 bg-slate-800/90 border border-slate-700/80 rounded-lg text-sm text-slate-100 outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition"
              >
                <option value="PKR" className="bg-slate-900">PKR — Pakistani Rupee (Rs.)</option>
                <option value="USD" className="bg-slate-900">USD — US Dollar ($)</option>
                <option value="EUR" className="bg-slate-900">EUR — Euro (€)</option>
                <option value="GBP" className="bg-slate-900">GBP — British Pound (£)</option>
                <option value="AED" className="bg-slate-900">AED — UAE Dirham (AED)</option>
                <option value="SAR" className="bg-slate-900">SAR — Saudi Riyal (SAR)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wide mb-1.5">
                Currency Symbol
              </label>
              <input
                type="text"
                value={currencySymbol}
                onChange={(e) => setCurrencySymbol(e.target.value)}
                placeholder="e.g. Rs."
                className="w-full px-3.5 py-2.5 bg-slate-800/90 border border-slate-700/80 rounded-lg text-sm text-slate-100 outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition font-semibold"
              />
            </div>
          </div>

          <div className="bg-slate-950/80 p-3 rounded-lg border border-slate-800 flex items-start gap-2.5 text-xs text-slate-400">
            <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Changing the currency symbol affects display formatting only. Existing transaction and payment amounts in the database will remain unchanged.
            </p>
          </div>
        </div>

        {/* Section 3: Printer Settings */}
        <div className="bg-slate-900 p-6 rounded-xl border border-slate-800 shadow-md space-y-4">
          <div className="flex items-center gap-2 font-bold text-slate-100 text-lg border-b border-slate-800 pb-3">
            <Printer className="w-5 h-5 text-emerald-400" />
            <span>Printer Settings</span>
          </div>

          <p className="text-xs text-slate-400">
            Printer configuration for future receipt printing phases.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wide mb-1.5">
                Printer Type
              </label>
              <select
                value={printerType}
                onChange={(e) => setPrinterType(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-800/90 border border-slate-700/80 rounded-lg text-sm text-slate-100 outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition"
              >
                <option value="None" className="bg-slate-900">None</option>
                <option value="Thermal" className="bg-slate-900">Thermal Printer</option>
                <option value="Normal" className="bg-slate-900">Normal / Laser Printer</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wide mb-1.5">
                Printer Name (Optional)
              </label>
              <input
                type="text"
                value={printerName}
                onChange={(e) => setPrinterName(e.target.value)}
                placeholder="e.g. POS-80 Thermal Printer"
                className="w-full px-3.5 py-2.5 bg-slate-800/90 border border-slate-700/80 rounded-lg text-sm text-slate-100 placeholder-slate-500 outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wide mb-1.5">
                Paper Size
              </label>
              <select
                value={paperSize}
                onChange={(e) => setPaperSize(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-800/90 border border-slate-700/80 rounded-lg text-sm text-slate-100 outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition"
              >
                <option value="80mm" className="bg-slate-900">80mm (Standard Receipt)</option>
                <option value="58mm" className="bg-slate-900">58mm (Mini Receipt)</option>
                <option value="A4" className="bg-slate-900">A4 (Standard Page)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Section 4: Storage */}
        <div className="bg-slate-900 p-6 rounded-xl border border-slate-800 shadow-md space-y-5">
          <div className="flex items-center gap-2 font-bold text-slate-100 text-lg border-b border-slate-800 pb-3">
            <HardDrive className="w-5 h-5 text-emerald-400" />
            <span>Storage</span>
          </div>

          {/* Database Location */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wide">
              Database Location
            </label>
            <div className="flex flex-col sm:flex-row items-center gap-3">
              <input
                type="text"
                readOnly
                value={dbPath || 'khata.db'}
                className="w-full px-3.5 py-2.5 bg-slate-950/80 border border-slate-800 rounded-lg text-xs font-mono text-slate-300 outline-none"
              />
              <button
                type="button"
                onClick={handleChangeDbLocation}
                className="shrink-0 flex items-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs rounded-lg shadow-sm transition border border-slate-700"
              >
                <FolderOpen className="w-3.5 h-3.5" />
                <span>Change Location</span>
              </button>
            </div>
          </div>

          {/* Backup Location */}
          <div className="space-y-2 pt-2 border-t border-slate-800">
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wide">
              Default Backup Location
            </label>
            <div className="flex flex-col sm:flex-row items-center gap-3">
              <input
                type="text"
                readOnly
                value={backupLocation || 'Not configured'}
                className="w-full px-3.5 py-2.5 bg-slate-950/80 border border-slate-800 rounded-lg text-xs font-mono text-slate-300 outline-none"
              />
              <button
                type="button"
                onClick={handleChangeBackupLocation}
                className="shrink-0 flex items-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs rounded-lg shadow-sm transition border border-slate-700"
              >
                <FolderOpen className="w-3.5 h-3.5" />
                <span>Change Location</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-400">
              Phase 8 manual backups will use this folder as the default save location.
            </p>
          </div>
        </div>

        {/* Action Controls Bar */}
        <div className="bg-slate-950 p-4 rounded-xl flex items-center justify-between shadow-md border border-slate-800">
          <button
            type="button"
            onClick={() => setIsResetModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-rose-950/80 text-rose-400 hover:text-rose-300 font-semibold text-xs rounded-lg transition border border-slate-800"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset to Defaults</span>
          </button>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleCancel}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs rounded-lg transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading || isSaving}
              className="flex items-center gap-2 px-5 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold text-xs rounded-lg shadow transition cursor-pointer disabled:cursor-not-allowed"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Saving Changes...</span>
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Changes</span>
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      {/* Reset Confirmation Modal (Requirement 14) */}
      {isResetModalOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 rounded-xl shadow-2xl border border-slate-800 w-full max-w-md p-6 space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center gap-3 text-rose-400 border-b border-slate-800 pb-3">
              <AlertTriangle className="w-7 h-7 shrink-0 text-rose-400" />
              <div>
                <h3 className="font-bold text-lg text-slate-100">Reset Settings to Defaults</h3>
                <p className="text-xs text-slate-400">Confirm Reset Operation</p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              This will reset Shop Information, Currency (PKR / Rs.), Printer configuration, and Default Backup Location to factory defaults. Your database data (customers, transactions, payments) will remain completely untouched.
            </p>

            <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-800">
              <button
                onClick={() => setIsResetModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-400 hover:bg-slate-800 rounded-lg transition"
              >
                Cancel
              </button>
              <button
                onClick={handleResetSettings}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs rounded-lg shadow-sm transition"
              >
                Reset Settings
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
