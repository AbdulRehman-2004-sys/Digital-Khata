# Project Memory & Architecture Log

## Architectural Decisions
- **Desktop Application Framework**: Electron with secure IPC (`contextIsolation: true`, `nodeIntegration: false`, `sandbox: false`).
- **Stack**: React 18 + TypeScript + Vite 6 + Tailwind CSS + SQLite (`sql.js` WASM engine) + Zustand + Zod.
- **Data Model**: Customers, Khatas, Transactions, TransactionItems, Payments, Settings. Dynamic calculated outstanding balance (`SUM(Transaction.subtotal) - SUM(Payment.amount)`) via SQL query to guarantee single source of truth.
- **Money Representation**: Integer Paisa storage (1 PKR = 100 Paisa) to avoid floating point math errors.
- **Running Balance Engine**: Step-by-step chronological accumulation (`date ASC, created_at ASC, id ASC`) in `KhataService.getKhataHistory`. Final running balance mathematically guarantees identity with `Current Outstanding Balance`.

## Progress Log
- **2026-08-19 (Phase 1 Completed)**: Core database engine, repositories, service layer, calculation engine, and 13 unit test cases verified.
- **2026-08-19 (Phase 2 Completed)**: Main Dashboard UI built using real SQLite data (`getDashboardStats()`), summary cards, Quick Actions, navigation sidebar, and 16 automated Phase 2 test cases verified.
- **2026-08-19 (Phase 3 Completed)**: Customer Directory UI, Add/Edit customer modal, 1-to-1 Khata creation, name/phone search, financial history deletion protection, and 11 automated Phase 3 test cases verified.
- **2026-08-19 (Phase 4 Completed)**: Multi-Item Credit Transaction system, dynamic line items, live item/subtotal calculation, decimal weight support (5.5kg), server-side validation, atomic SQLite commits, chronological history display, and 8 automated Phase 4 test cases verified.
- **2026-08-19 (Phase 5 Completed)**: Cash Payment system, server-side overpayment protection, zero-balance handling, double-submission prevention, interleaved chronological ledger timeline, dashboard integration, and 11 automated Phase 5 test cases verified.
- **2026-08-19 (Phase 6 Completed)**: Unified Khata History pipeline, step-by-step chronological running balance accumulation, event date tie-breaking, newest-first timeline presentation, date range filtering, empty state handling, and 10 automated Phase 6 test cases verified.
