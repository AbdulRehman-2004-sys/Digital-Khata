# 📖 Digital Khata System

**Digital Khata** is an offline-first Windows Desktop application designed for local shopkeepers and business owners to replace traditional handwritten customer ledger books ("Khata"). The application provides fast recording of credit transactions, itemized sales, customer payments, real-time outstanding balance calculations, printing, and offline USB backups.

---

## ✨ Features

- 👥 **Customer Management**: Add, search, and manage customer profiles with real-time outstanding balance tracking.
- 📜 **Ledger & Transactions**: Record multi-item credit sales with itemized quantities, prices, auto-calculated subtotals, and upfront payments.
- 💵 **Payments**: Log cash payments that automatically adjust remaining credit balances.
- 📊 **Dashboard & Reports**: Overview of total credit extended, total payments received, today's activity, and visual analytics.
- 💾 **100% Offline & USB Backups**: Database location selection and automated safety backups with one-click restore.
- 🖨️ **Receipt & Statement Printing**: Clean thermal/standard print layouts for customer ledgers and payment receipts.
- 🛡️ **Privacy & Security**: Zero cloud dependence, process isolation, and local storage.

---

## 🛠️ Tech Stack

- **Desktop Framework**: [Electron](https://www.electronjs.org/)
- **Frontend Framework**: [React 18](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- **Build Tool**: [Vite 6](https://vitejs.dev/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/) + [Lucide Icons](https://lucide.dev/)
- **State Management**: [Zustand](https://zustand-demo.pmnd.rs/)
- **Database**: [SQL.js (SQLite WASM)](https://sql.js.org/)
- **Packaging**: [Electron Builder](https://www.electron-builder.js.org/)

---

## 📋 Prerequisites

Before running this project, ensure you have the following installed on your system:

1. **[Git](https://git-scm.com/)**
2. **[Node.js](https://nodejs.org/)** (v18.x or higher recommended)
3. **npm** (comes bundled with Node.js)

---

## 🚀 Step-by-Step Setup Guide

Follow these steps to clone, set up, and run **Digital Khata** on your local machine:

### 1️⃣ Clone the Repository

Open your terminal or command prompt and run:

```bash
git clone https://github.com/AbdulRehman-2004-sys/Digital-Khata.git
```
or
you can download the zip file from github and extract it.

### 2️⃣ Navigate to the Project Directory

```bash
cd Digital-Khata
```

### 3️⃣ Install Dependencies

Install all required npm packages:

```bash
npm install
```

> **Note:** This command installs Electron, React, Vite, TypeScript, and SQL.js dependencies.

---

## 💻 Running the Application

### Development Mode

To start the Vite dev server and launch the Desktop application in development mode with hot-reloading:

```bash
npm run dev
```

The app will compile the Electron main/preload scripts and open the Windows desktop application window automatically.

---

## 📦 Building the Production Executable

To build the standalone Windows installer (`.exe`):

```bash
npm run build
```

The output installer will be generated inside the `release/` folder (e.g., `release/Khata System Setup 1.0.0.exe`).

---

## 📜 Available Scripts

| Command | Action |
| :--- | :--- |
| `npm run dev` | Launches the application in development mode with live reload. |
| `npm run build` | Compiles TypeScript, builds Vite assets, and packages the app via Electron Builder into the `release/` directory. |
| `npm run compile:electron` | Compiles only the Electron TypeScript files in `electron/tsconfig.json`. |
| `npm run preview` | Previews the production Vite web build locally. |

---

## 📂 Project Structure

```text
Digital-Khata/
├── electron/              # Main process code & Preload scripts (TypeScript)
│   ├── main.ts            # Electron main process entry point & IPC handlers
│   └── preload.ts         # Secure IPC preload bridge
├── src/                   # Renderer process code (React UI)
│   ├── components/        # React components & UI views (Dashboard, Customers, Khata, etc.)
│   ├── store/             # Zustand global state store
│   ├── types/             # TypeScript definitions
│   └── main/              # Core business logic, repositories, and SQLite services
├── public/                # Static assets (logos, icons)
├── docs/                  # Project documentation (Architecture, Database, PRD)
├── package.json           # App metadata, dependencies & scripts
├── vite.config.ts         # Vite build configuration
└── tailwind.config.js     # Tailwind CSS configuration
```

---

## 🛡️ License & Author

- **Author**: Taimoor Akram
- **Repository**: [AbdulRehman-2004-sys/Digital-Khata](https://github.com/AbdulRehman-2004-sys/Digital-Khata)
