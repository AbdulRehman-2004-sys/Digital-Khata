# System Architecture - Khata Application (Phase 8)

## Process & Data Flow

```
React UI (BackupView)
       │
       ▼
Preload API (contextBridge - backup:create / backup:restore)
       │
       ▼
Secure Electron IPC (backup:* handlers)
       │
       ▼
BackupService (createBackup / validateBackup / restoreBackup)
       │
       ▼
SQLite Database & Filesystem (.db on USB / Local Storage)
```

- **Khata History Flow**:
  1. `KhataDetailView` invokes `khata:get-history` IPC channel passing `khataId` and optional `filter` (e.g. `ALL`, `TODAY`, `CUSTOM`).
  2. `KhataService.getKhataHistory` fetches all transactions and payments for that Khata ID from SQLite.
  3. Combines transactions and payments into a unified list of history items (`CREDIT` and `PAYMENT`).
  4. **Chronological Accumulation Engine**:
     - Sorts history items chronologically (oldest to newest: `date ASC, created_at ASC, id ASC`).
     - Steps through history from start to end in integer Paisa math (`rupeesToPaisa` / `paisaToRupees`).
     - For `CREDIT`: `balancePaisa += subtotalPaisa`
     - For `PAYMENT`: `balancePaisa -= paymentPaisa`
     - Attaches calculated `runningBalance` to each item.
  5. Applies optional date filtering on the accumulated history.
  6. Reverses history items (newest first) for UI timeline presentation.

## Phase 8 — Offline USB-Based Backup & Restore System

### 1. Backup Flow
1. **Target Selection**: User clicks `[ Create Backup ]`. Main process displays native Windows file save dialog allowing user to choose target USB drive/folder (e.g. `E:\khata-backup-2026-08-12-19-30-00.db`).
2. **Snapshot Creation**: `BackupService.createBackup(targetPath)` flushes active database changes to disk (`dbConn.saveToDisk()`).
3. **Metadata Update**: Stores `last_backup_at`, `last_backup_path`, and `last_backup_status` inside the `settings` table using local system time format (`12 Aug 2026, 07:30 PM`).
4. **Atomic Binary Export**: Exports consistent Uint8Array database binary buffer and writes to destination `.db` file atomically via temporary buffer file copy.
5. **Post-Backup Validation**: `BackupService.validateBackup` immediately verifies target `.db` file exists, opens as SQLite, passes `PRAGMA integrity_check;`, and contains expected schema/tables.

### 2. Validation Flow
Before displaying restore modal or confirming backup creation:
1. Verifies file existence and non-zero byte size.
2. Initializes temporary SQLite instance using `sql.js`.
3. Executes `PRAGMA integrity_check;` (must return `ok`).
4. Checks table structure for required tables (`customers`, `khatas`, `transactions`, `transaction_items`, `payments`, `settings`).
5. Audits schema column compatibility.
6. Computes customer count, total transactions, total payments, and total outstanding balance in Paisa/Rupees.

### 3. Restore Flow & Confirmation
1. **File Selection**: User clicks `[ Restore Backup ]` and selects `.db` backup file via native Windows open dialog.
2. **Validation & Metadata Extraction**: `BackupService.validateBackup` validates selected file and extracts metadata.
3. **Confirmation Screen**: UI displays backup summary (Date, DB version, Customers, Outstanding balance, Transactions, Payments, File path) with warning banner and `[ Cancel ]` / `[ Confirm Restore ]` buttons.
4. **Pre-Restore Safety Snapshot**: `BackupService` creates a safety backup of active database (`pre-restore-backup-YYYY-MM-DD-HH-mm-ss.db`) in application `userData/KhataData/backups/`.
5. **Database Replacement**: Closes active database connection, replaces active `.db` file with backup `.db` file, and re-initializes database connection.
6. **Integrity Check & Recovery**: Verifies restored database. If restoration fails, system automatically recovers using pre-restore safety snapshot and displays failure message: `"Restore failed. Your previous data has been preserved."`
7. **App Reload/Restart**: Upon successful restoration, UI triggers application state refresh and offers application restart.

### 4. USB Workflow & Safety
- Drive letter agnostic (supports any mounted USB drive letter E:, F:, G:, etc.).
- Never formats USB drives, deletes existing backups, or performs recursive folder cleanup.

## Phase 9 — Settings Architecture

### 1. Process & Settings IPC Flow
```
React UI (SettingsView)
       │
       ▼
Preload API (contextBridge - settings:get / settings:save / settings:reset)
       │
       ▼
Secure Electron IPC (settings:* handlers)
       │
       ▼
SettingsService (getSettings / saveSettings / resetSettings)
       │
       ▼
SQLite Database (settings table key-value pairs)
```

### 2. Settings Storage & Persistence
- All application settings are persisted locally inside the SQLite database `settings` table (`key TEXT PRIMARY KEY, value TEXT NOT NULL`).
- **Keys**: `shopName`, `shopAddress`, `shopPhone`, `currencyCode`, `currencySymbol`, `printerType`, `printerName`, `paperSize`, `backupLocation`.
- `databaseLocation` is dynamically read from `DatabaseConnection.getDbPath()`.

### 3. Centralized Money Formatting
- `formatCurrency(amount, symbol)` formats monetary values throughout the UI based on `settings.currencySymbol`.
- Changing currency symbol updates display formatting only without altering historical database figures.

### 4. Storage Locations Integration
- **Database Location**: Displays the active SQLite database path. Relocation executes safe backup, database copy, integrity validation, and configuration update.
## Phase 10 — Security & Data Protection Architecture

### 1. Safety Backup Flow
```
Destructive Operation (Delete Tx / Delete Payment / Restore / Relocate DB)
       │
       ▼
createSafetyBackupBeforeDestructiveOp(operationName)
       │
       ▼
BackupService.createBackup(safetyPath)
       │
       ▼
BackupService.validateBackup(safetyPath)
       │
 ┌─────┴────────────────────────────────┐
 │ Is Valid?                             │
 ├─────────────────────────┬────────────┤
 │ YES                     │ NO         │
 ▼                         ▼            │
Execute Operation          Block Operation & Return Error
                           ("Operation cancelled because a safety backup could not be created.")
```

### 2. Database Integrity Checks
- **Startup & Initialization**: `DatabaseConnection.initialize()` executes `PRAGMA integrity_check;` and `validateStructure()` (verifying table existence: `customers`, `khatas`, `transactions`, `transaction_items`, `payments`, `settings`).
- **Restoration & Relocation**: Pre- and post-restoration integrity checks ensure the restored/moved database is healthy before switching connection.
- **Corruption Safeguard**: If `PRAGMA integrity_check;` fails or schema tables are missing, the application halts normal operations and displays: `"The database may be corrupted. Please create/use a backup or contact support."`

### 3. Error Handling & Local File Logger
- **Local Logger Service**: `LoggerService` writes timestamped technical context to local application log file (`userData/KhataData/logs/app.log`).
- **Sanitized UI Exceptions**: Technical errors and raw SQL syntax exceptions are caught by IPC handlers and sanitized into user-friendly messages (e.g. `"Unable to save the transaction. Your data has not been changed."`). Raw SQL or stack traces are never rendered to the shopkeeper.
- **Global Error Handlers**: Main process catches `uncaughtException` and `unhandledRejection` without crashing the application.

### 4. Destructive Operation Flow
- All destructive actions (Deleting Transaction, Deleting Payment, Deleting Customer) require explicit user confirmation with **Cancel** set as the default/focused action.
- Transaction and Payment deletion trigger automatic safety backup creation prior to database mutation.
- Balances are recalculated atomically from actual database records (`SUM(transactions.subtotal) - SUM(payments.amount)`). No stored balance is manually edited.

### 5. Secure IPC Architecture
- Strict isolation maintained (`contextBridge.exposeInMainWorld`).
- No direct Node.js API access or arbitrary shell execution exposed to the renderer process.
- All file operations validate destination paths and operate exclusively through dedicated IPC methods.

## Phase 11 — UI Polish, Indexing & Final QA Architecture

### 1. Database Composite Indexing
- Composite indexes added to SQLite schema:
  - `idx_customers_name` on `customers(name)`
  - `idx_customers_phone` on `customers(phone)`
  - `idx_transactions_khata_date` on `transactions(khata_id, date)`
  - `idx_payments_khata_date` on `payments(khata_id, date)`
- Optimizes partial match customer queries (`LIKE '%query%'`) and history chronological lookups.

### 2. Global Keyboard Shortcuts Architecture
- Keyboard listener registered at root `App.tsx` level:
  - `Ctrl + K`: Focuses global customer search input (`#global-customer-search-input`).
  - `Ctrl + N`: Triggers primary view action (`setAddCustomerOpen` in Customer Directory, `setAddTransactionOpen` in Khatas/Dashboard) when focus is not inside form input elements.
  - `Escape`: Closes active modal dialogs and clears editing state.
  - `Enter`: Submits active modal forms when focused inside form controls.

### 3. Comprehensive QA Test Architecture
- Complete calculation test suite (`scratch/run_phase11_tests.js`) verifying 15 financial calculation scenarios (A to O), chronological running balance engines, overpayment safeguards, and decimal quantity math.

## Phase 12 — Production Build & Deployment Architecture

### 1. Production Build & Packaging Pipeline
- `electron-builder` config in `package.json` packages the application into a standalone Windows NSIS Installer (`Khata System Setup 1.0.0.exe`).
- Production bundles include:
  - Compiled Vite React frontend (`dist/`)
  - Compiled Electron Main & Preload JS (`dist-electron/`)
  - SQLite WASM binary resource (`extraResources`: `sql-wasm.wasm`)

### 2. User Data Separation & Uninstall Safety
- Application binary installed into `%LOCALAPPDATA%\Programs\Khata System\`.
- Active SQLite database stored in user space: `%APPDATA%\KhataData\khata.db` (or custom user location).
- `deleteAppDataOnUninstall: false` ensures uninstalling or updating Khata System preserves all customer financial data and USB backup archives.

### 3. Production SQLite WASM Resolution
- `DatabaseConnection` locates `sql-wasm.wasm` dynamically:
  1. `dist-electron/sql-wasm.wasm`
  2. `process.resourcesPath/sql-wasm.wasm` (packaged app)
  3. `node_modules/sql.js/dist/sql-wasm.wasm` (dev mode)
- Guarantees 100% offline standalone execution on client PCs without Node.js or npm installed.

## Phase 11.5 — Application Splash, Login & Branding System Architecture

### 1. Startup & Authentication Flow
```
Application Launch
       │
       ▼
Splash / Preloader (SplashPreloader.tsx)
[Central Logo + Shop Name ("Taimoor Akram & Brother") + Loading...]
       │ (1.5s store initialization)
       ▼
Auth Check (auth:check-session)
       │
 ┌─────┴────────────────────────────────┐
 │ Is Authenticated?                     │
 ├─────────────────────────┬────────────┤
 │ YES                     │ NO         │
 ▼                         ▼            │
Dashboard & Protected     Login View    │
Views (App.tsx)           (LoginView.tsx)
                           │
                           ▼
                  Valid Credentials?
                  [admin@example.com / Admin@123]
                           │
                 ┌─────────┴─────────┐
                 │ YES               │ NO
                 ▼                   ▼
            Grant Session        Show "Invalid email or password."
```

### 2. Centralized Branding Single Source of Truth
- **Centralized Source**: `branding` derived state in `useKhataStore` sourced directly from `settings.shopName` and `settings.shopLogo`.
- **Default Fallback**: `shopName` defaults to `'Taimoor Akram & Brother'`.
- **Synchronized UI Views**:
  1. Preloader Screen (`SplashPreloader.tsx`)
  2. Login Screen (`LoginView.tsx`)
  3. Navigation Sidebar (`NavigationSidebar.tsx`)
  4. Settings Preview (`SettingsView.tsx`)
  5. PDF Reports Header (`ReportsView.tsx`)
- Changing shop name or uploading a new logo instantly updates all 5 UI locations simultaneously without component duplication.

### 3. Main Process Authentication Security
- Authentication occurs strictly inside the Electron Main process via `AuthService` (`src/main/services/authService.ts`).
- Credentials are not stored in plaintext inside React renderer source files. Passwords are validated using salted PBKDF2 hashes in Node environment.
- IPC API exposed via contextBridge:
  - `electronAPI.login(email, password)` -> IPC channel `auth:login`
  - `electronAPI.logout()` -> IPC channel `auth:logout`
  - `electronAPI.checkSession()` -> IPC channel `auth:check-session`

### 4. Logo Storage & Persistence
- Uploaded logos (`.png`, `.jpg`, `.jpeg`, `.webp`) are validated (< 5MB) and copied to writable app data folder (`%APPDATA%/KhataData/branding/`).
- Setting `shopLogo` stores base64 data URI or local path to guarantee persistence across app restarts and updates.
- Reset logo (`branding:reset-logo`) clears custom path and restores default logo.


