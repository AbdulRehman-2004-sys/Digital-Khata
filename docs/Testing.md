# Comprehensive Testing Guide & Technical Verification — Khata Application

This document details the automated test suites, QA procedures, calculation test specifications (Tests A–O), running balance rules, and manual test instructions for the Khata desktop application.

---

## 1. Automated Test Suites Overview

The application includes four dedicated automated test runners in `scratch/`:

| Test Suite | File | Test Cases | Scope |
|---|---|---|---|
| **Phase 8** | [`scratch/run_phase8_tests.js`](file:///e:/khata/scratch/run_phase8_tests.js) | 12 / 12 Passed | Backup creation, validation, restoration, corrupted file rejection, safety backups |
| **Phase 9** | [`scratch/run_phase9_tests.js`](file:///e:/khata/scratch/run_phase9_tests.js) | 10 / 10 Passed | Settings persistence, Shop profile, currency symbol formatting, printer config, storage pathing |
| **Phase 10** | [`scratch/run_phase10_tests.js`](file:///e:/khata/scratch/run_phase10_tests.js) | 14 / 14 Passed | Transaction/payment deletion, safety backups, `PRAGMA integrity_check;`, double-action protection, local logging |
| **Phase 11** | [`scratch/run_phase11_tests.js`](file:///e:/khata/scratch/run_phase11_tests.js) | 14 / 14 Passed | Calculation Tests A–O, running balance timeline, search indexing, decimal quantities |

### Running All Automated Tests
To run all test suites from terminal:

```bash
# Run Phase 8 (Backup & Restore)
node scratch/run_phase8_tests.js

# Run Phase 9 (Settings & Formatter)
node scratch/run_phase9_tests.js

# Run Phase 10 (Security & Data Protection)
node scratch/run_phase10_tests.js

# Run Phase 11 (Final QA & Calculations)
node scratch/run_phase11_tests.js

# Verify TypeScript compilation
npm run compile:electron
```

---

## 2. Calculation Test Specifications (Tests A – O)

All financial calculations use 64-bit integer Paisa arithmetic (`rupeesToPaisa` / `paisaToRupees`) to eliminate floating-point rounding errors.

### Test Matrix

- **TEST A (Single Item)**: `Qty 10 × Unit Price 500 = Rs. 5,000`
- **TEST B (Multiple Items)**: `Sugar (10 × 500 = 5,000) + Rice (20 × 450 = 9,000) = Subtotal Rs. 14,000`
- **TEST C (Multiple Transactions)**: `Tx 1 (5,000) + Tx 2 (9,000) = Total Credit Rs. 14,000`
- **TEST D (Single Payment)**: `Total Credit 14,000 - Payment 6,000 = Outstanding Rs. 8,000`
- **TEST E (Multiple Payments)**: `Credit 14,000 - Pay1 (6,000) - Pay2 (2,000) = Total Paid Rs. 8,000, Outstanding Rs. 6,000`
- **TEST F (Full Payment)**: `Credit 14,000 - Total Payments 14,000 = Outstanding Rs. 0`
- **TEST G (Overpayment Rejection)**: `Outstanding 8,000, attempt Payment 9,000 -> Payment rejected, Outstanding remains Rs. 8,000`
- **TEST H (Decimal Quantity 1)**: `Qty 2.5 × Unit Price 400 = Rs. 1,000`
- **TEST I (Decimal Quantity 2)**: `Qty 2.25 × Unit Price 400 = Rs. 900`
- **TEST J (Zero Quantity Validation)**: `Qty 0 -> Validation error ("Quantity must be greater than 0")`
- **TEST K (Negative Quantity Validation)**: `Qty -5 -> Validation error ("Quantity must be greater than 0")`
- **TEST L (Zero Price Validation)**: `Unit Price 0 -> Validation error ("Price must be greater than 0")`
- **TEST M (Negative Price Validation)**: `Unit Price -500 -> Validation error ("Price must be greater than 0")`
- **TEST N (Large Values)**: `Realistic large transaction (Rs. 1,500,000) -> Exact formatting without precision overflow`
- **TEST O (10+ Line Items)**: `12 line items in 1 transaction -> Every line total verified, subtotal Rs. 7,800`

---

## 3. Running Balance Timeline Verification

Chronological running balances step through history from start to end (oldest to newest: `date ASC, created_at ASC, id ASC`):

1. **10 Aug**: Credit `Rs. 5,000` -> Running Balance = `Rs. 5,000`
2. **11 Aug**: Payment `Rs. 2,000` -> Running Balance = `Rs. 3,000`
3. **12 Aug**: Credit `Rs. 9,000` -> Running Balance = `Rs. 12,000`
4. **13 Aug**: Payment `Rs. 3,000` -> Running Balance = `Rs. 9,000`

**Current Outstanding Balance**: `Rs. 9,000` (identical to the newest entry's running balance).

---

## 4. Keyboard Shortcuts Reference

| Shortcut | Action | Scope / Context |
|---|---|---|
| `Ctrl + K` / `Cmd + K` | Focus Customer Search Bar | Global Application |
| `Ctrl + N` / `Cmd + N` | Primary Action (`+ Add Customer` in Directory, `+ Add Transaction` in Khatas/Dashboard) | App (when not typing in form input) |
| `Escape` | Close active modal / dialog | Any Active Modal |
| `Enter` | Submit focused form | Inside Form Inputs |
