# Core Business & Data Rules - Khata Application (Phase 11)

## 1. Khata History & Running Balance Rules
- **Formula**:
  - `New Balance (Credit) = Previous Balance + Credit Amount`
  - `New Balance (Payment) = Previous Balance - Payment Amount`
- **Chronological Calculation Principle**: Running balances are calculated in **chronological event order** (oldest first), regardless of how entries are sorted in the UI.
- **Event Date Primary Ordering**: Sorting uses event date (`date`) as primary key, with `created_at` and `id` as deterministic tie-breakers for entries on the same date (`date ASC, created_at ASC, id ASC`).
- **Mathematical Identity**: The final running balance of the newest history entry **MUST ALWAYS BE IDENTICAL** to the `Current Outstanding Balance` (`SUM(transactions.subtotal) - SUM(payments.amount)`).
- **Non-Destructive Date Filtering**: Date filtering (e.g. `Today`, `Custom Date Range`) filters displayed entries in the UI timeline without recalculating or corrupting the customer's true running balances or overall outstanding total.

## 2. Backup & Restore Rules (Phase 8)
- **Offline USB-Based Rule**: No cloud backup, online synchronization, Google Drive, Dropbox, printing, PDF export, or Excel export. All backups are strictly offline SQLite `.db` files saved to user-selected locations.
- **Backup Validation Rule**: Every backup file must pass 7-point validation (File exists, non-empty, valid SQLite binary, `PRAGMA integrity_check;` passes, required tables exist, column structure matches schema, data structure readable) before being reported as safe or loaded for restoration.
- **Restore Confirmation Rule**: Restoring a backup always opens a confirmation screen displaying backup metadata (Backup Date, DB version, Customers count, Total Outstanding, Transactions count, Payments count, File path) with warning banner requiring explicit user confirmation.
- **Pre-Restore Safety Snapshot Rule**: Before restoring any backup, Khata automatically creates an emergency safety copy of the active database (`pre-restore-backup-YYYY-MM-DD-HH-mm-ss.db`) in local application storage. If restoration fails, the application automatically recovers from this safety backup.
- **Data Replacement Rule**: Restoring a backup completely replaces the current database state with the selected backup data. No merging is performed.

## 3. Settings Rules (Phase 9)
- **Currency Display Rule**: Changing the currency symbol (e.g., PKR -> USD, `Rs.` -> `$`) affects UI display formatting only. Historical database values and underlying transaction figures are NEVER converted or altered.
- **Centralized Formatter Rule**: All monetary values rendered in UI components must use the centralized `formatCurrency(amount, symbol)` utility instead of hardcoding currency symbols.
- **Printer Configuration Rule**: Printer preferences (`printerType`, `printerName`, `paperSize`) are saved as configuration ONLY. Printing execution, thermal driver commands, receipt generation, and PDF output are strictly excluded in this phase.
- **Database Location Safety Rule**: Displayed database path must reflect the actual active SQLite database. Relocation requires safety backup, file copy, schema validation, and config update before switching connection.
- **Backup Location Integration Rule**: Configuring a default backup location updates the default save directory for Phase 8 manual backups without restricting manual USB destination selection.

## 4. Security & Data Protection Rules (Phase 10)
- **Accidental Deletion & Focused Cancel Rule**: All destructive operations (deleting transaction, payment, customer) require explicit confirmation dialogs. The default keyboard-focused button MUST be `[ Cancel ]`, never `[ Delete ]`.
- **Customer Deletion History Protection Rule**: Customers with financial history (transactions, payments, or outstanding balance) cannot be deleted. Deletion is blocked to prevent silent cascading data loss.
- **Backup-Before-Destructive-Operation Rule**: A validated safety backup must be created before executing any destructive operation. If the safety backup fails, the destructive operation is immediately blocked and cancelled.
- **Database Integrity & Validation Rule**: `PRAGMA integrity_check;` and structural table checks are executed at startup, before/after backup restore, and after database relocation.
- **Atomic Operation & Balance Safety Rule**: Financial mutations execute within SQLite transactions (`BEGIN TRANSACTION; ... COMMIT;`). Customer outstanding balances are always derived atomically from raw transaction and payment records (`SUM(subtotal) - SUM(amount)`).
- **Error Sanitization & Local Logging Rule**: Technical errors and raw SQL syntax exceptions are never rendered in the UI. Detailed technical logs are appended locally to `userData/KhataData/logs/app.log`.

## 5. UI Polish & QA Rules (Phase 11)
- **Integer Paisa Math Rule**: All monetary arithmetic operates in integer Paisa (1 Rupee = 100 Paisa). Quantities support decimal precision (e.g., 2.5 × Rs.400 = Rs.1,000) calculated rounded to the nearest Paisa without floating-point drift.
- **Overpayment Safeguard Rule**: Payments exceeding the customer's current outstanding balance are strictly rejected.
- **Keyboard Navigation Rule**: Shortcuts (`Ctrl+K` for search, `Ctrl+N` for new record, `Escape` to close dialog, `Enter` to submit form) enhance desktop productivity without interfering with text inputs.
- **Database Search Indexing Rule**: Customer search queries trim whitespace, use index scans (`idx_customers_name`, `idx_customers_phone`), and execute partial matching without loading unnecessary datasets into React state.

## 6. Production Build & Deployment Rules (Phase 12)
- **Zero-Dependency Client PC Rule**: The client PC requires NO Node.js, npm, Vite, VS Code, Git, or SQLite CLI. The application runs 100% offline from the installed `.exe`.
- **User Data Preservation Rule**: Uninstalling or updating the application MUST NOT delete or overwrite user databases (`khata.db`) or backup files.
- **First-Run Initialization Rule**: On clean PCs, the app automatically checks for database existence at `%APPDATA%\KhataData\khata.db` (or custom user location), runs table schema migrations, creates composite indexes, verifies `PRAGMA integrity_check;`, and initializes default settings.
- **Absolute Path Prohibition Rule**: No hardcoded developer machine drive letters (`E:\`), usernames, or source paths exist in production logic. All storage paths dynamically resolve relative to user app data or user-selected paths.

## 7. Splash, Authentication & Branding Rules (Phase 11.5)
- **Preloader Startup Rule**: Application launch always displays the splash/preloader screen (`SplashPreloader.tsx`) displaying centralized logo, shop name (*Taimoor Akram & Brother*), subtitle (*Iron Merchants*), and loading status.
- **Authentication Gate Rule**: The application UI is protected behind a local authentication barrier (`LoginView.tsx`). Unauthenticated users cannot view or access Dashboard, Customers, Khata, Backup, Settings, or Reports.
- **Predefined Credentials Rule**: Default admin login email is `admin@example.com` and password is `Admin@123`. Passwords are authenticated in Node/Electron main process using salted PBKDF2 hashes.
- **Session Lifecyle Rule**: Active session persists while the desktop application remains open. Completely closing the desktop app terminates the session, requiring login on next launch.
- **Logout Cleanliness Rule**: Clicking Logout clears local session state in React and Electron main process, returning the user to the Login screen.
- **Branding Single Source of Truth Rule**: `branding.shopName` and `branding.shopLogo` are managed from a single centralized source in store/settings (`settings.shopName` & `settings.shopLogo`). Preloader, Login, Sidebar, Settings, and PDF Exports automatically update simultaneously upon logo/name change.
- **Logo Storage & Reset Rule**: Custom uploaded logos are stored safely in `%APPDATA%/KhataData/branding/` as base64 data URIs or persistent file paths. Clicking "Reset to Default Logo" clears custom logo and restores the developer default logo without deleting default assets.
