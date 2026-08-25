# Production Build & Deployment Guide — Khata System

This guide documents the procedures for packaging, distributing, installing, and deploying the **Khata System** desktop application on a client's Windows PC.

---

## 1. Overview & Requirements

The Khata System is a 100% offline desktop application. Clients installing the production application **DO NOT NEED**:
- Node.js
- npm
- Vite
- VS Code
- Git / Python
- SQLite CLI
- Internet / Cloud services

The client only needs to run the Windows installer (`Khata System Setup 1.0.0.exe`).

---

## 2. Production Build Command

To generate the production Windows installer from source code:

```bash
# Clean production build & NSIS installer generation
npm run build
```

### Build Pipeline Stages:
1. `tsc`: Compiles React TypeScript components.
2. `vite build`: Packages UI assets into `dist/`.
3. `tsc -p electron/tsconfig.json`: Compiles Electron main & preload scripts into `dist-electron/`.
4. `electron-builder`: Bundles `dist/`, `dist-electron/`, and `sql-wasm.wasm` extraResources into a single Windows NSIS installer executable.

---

## 3. Output Assets

Build artifacts are generated in the `release/` directory:

```
release/
  ├── Khata System Setup 1.0.0.exe      (Windows NSIS Installer)
  ├── Khata System Setup 1.0.0.exe.blockmap
  └── win-unpacked/                      (Unpacked Portable Distribution)
```

---

## 4. First-Run Database Setup & Storage Paths

### User Data Storage Architecture
- **Application Files**: Installed system-wide into `%ProgramFiles%\Khata System\` (or `C:\Program Files (x86)\Khata System\` on 32-bit systems) by the NSIS installer.
- **User Data Database**: Stored in a writable user directory at `%APPDATA%\KhataData\khata.db` (or custom user-selected location e.g. `D:\KhataData\khata.db`).
- **Logs**: Saved to `%APPDATA%\KhataData\logs\app.log`.
- **Backups**: Saved to `%APPDATA%\KhataData\backups\` (or user-selected USB drive path e.g. `E:\`, `F:\`).

### First-Run Sequence:
1. Client launches **Khata System**.
2. Application checks if `%APPDATA%\KhataData\khata.db` exists.
3. If database does NOT exist:
   - Automatically initializes SQLite WASM engine.
   - Executes table migrations (`customers`, `khatas`, `transactions`, `transaction_items`, `payments`, `settings`).
   - Creates composite search indexes (`idx_customers_name`, `idx_customers_phone`, `idx_transactions_khata_date`, `idx_payments_khata_date`).
   - Runs `PRAGMA integrity_check;`.
4. If database exists:
   - Validates schema compatibility and executes `PRAGMA integrity_check;`.
   - Opens application normally without overwriting existing data.

---

## 5. Uninstallation Safety Guarantee

The installer configuration (`deleteAppDataOnUninstall: false`) guarantees that uninstalling or updating the **Khata System** application:
- Removes application program files cleanly from `%LOCALAPPDATA%\Programs\Khata System\`.
- **NEVER** deletes customer database files (`khata.db`) or backup `.db` files in `%APPDATA%\KhataData\`.

---

## 6. Testing on a Clean Windows PC

To test deployment on another Windows machine:
1. Copy `release/Khata System Setup 1.0.0.exe` to a USB drive or client machine.
2. Double-click `Khata System Setup 1.0.0.exe` to install.
3. Launch **Khata System** from Desktop or Start Menu.
4. Verify first-run database initialization, transaction recording, payment entry, USB backup creation, and backup restoration.
