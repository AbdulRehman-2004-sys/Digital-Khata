# Design & UX Specification - Khata Application

## Design Principles
1. **Desktop First & High Contrast**: Large, easily readable typography designed for shopkeepers viewing screens from varying distances.
2. **Minimal & Uncluttered**: Zero unnecessary complexity or decorative bloat. Focused navigation: Dashboard, Customers, Khatas, Reports, Backup, Settings.
3. **Instant Financial Clarity**: Outstanding balance is highlighted with clear visual indicators (Emerald green for zero balance, Amber/Red for pending balance).
4. **Calculations On-The-Fly**: Multi-item line item entry automatically updates line total, transaction subtotal, and remaining balance instantly without requiring manual submit to preview.

## Palette & Theme Tokens
- **Background**: Soft clean slate `#F8FAFC` (Light) / `#0F172A` (Dark support optional)
- **Primary Accent**: Emerald / Teal (`#0D9488` / `#059669`) representing trust and financial ledger clarity.
- **Credit / Outstanding**: Crimson / Rose (`#E11D48` / `#BE123C`) for debt/credit owed by customer.
- **Payment / Credit Received**: Emerald (`#10B981`) for money received.
- **Card Container**: Surface white `#FFFFFF` with soft shadows (`shadow-sm`, `border border-slate-200`).

## Navigation Layout
- Left Sidebar: Logo, Navigation links with icons (Dashboard, Customers, Khatas, Reports, Backup, Settings), DB status indicator.
- Main Workspace: Header with Quick Search + Quick Actions (Add Customer, Add Transaction, Add Payment) and main content area.
