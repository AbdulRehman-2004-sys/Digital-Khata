# Product Requirements Document (PRD) - Khata Application

## Overview
**Khata** is an offline-first Windows Desktop application designed specifically for local shopkeepers to replace traditional handwritten customer ledger books ("Khata"). The application enables fast recording of credit transactions, itemized sales, customer payments, real-time outstanding balance calculation, printing, and offline USB backups.

## Goals & Business Value
1. **Replace Paper Ledgers**: Eliminate calculation errors and paper wear/loss.
2. **Instant Balance Transparency**: Automatically calculate `Outstanding Balance = Total Credit Transactions - Total Payments`.
3. **100% Offline & Private**: Zero cloud, zero internet, zero account registration, zero authentication requirement.
4. **Data Reliability & Safety**: Transactional multi-item logging, database location selection, and manual USB snapshot backup/restore.

## Target User Persona
- **Shopkeeper / Retailer**: Requires a clean, desktop-first, highly readable UI in simple English/Urdu-friendly terminology with zero technical complexity.

## Core Features
1. **Customer Management**: Add, edit, search by name or phone, view outstanding balances.
2. **Khata Ledger**: View complete timeline of transactions and payments for each customer.
3. **Multi-Item Credit Transactions**: Add items with quantity/weight, unit price, auto item totals, transaction subtotal, optional upfront payment, and auto-computed remaining balance.
4. **Payments**: Record partial or full cash payments reducing outstanding balance.
5. **Dashboard**: High-level snapshot of total customers, total outstanding credit, today's transactions, and today's payments. Quick action buttons.
6. **Database Location Choice**: Custom path selection (`e.g., D:\KhataData\khata.db`) with startup persistence and missing DB warning.
7. **USB Backup & Restore**: Backup to selected path with timestamped filename; restore with schema validation and mandatory pre-restore safety snapshot.
8. **Printing Architecture**: Clean printing service prepared for customer statements and payment receipts (thermal/standard printers).
9. **Settings**: Shop details (name, phone, address), database storage path, printer preferences.

## Non-Functional Requirements
- **Performance**: Instant search response (< 50ms) across thousands of records.
- **Reliability**: SQLite WAL mode, foreign key enforcement, multi-statement ACID transactions.
- **Security**: Electron process isolation (`contextIsolation: true`, `nodeIntegration: false`), pre-filtered IPC channels.
