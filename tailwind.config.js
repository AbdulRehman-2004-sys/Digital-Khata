/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f0fdf4',
          100: '#dcfce7',
          500: '#22c55e',
          600: '#16a34a',
          700: '#15803d',
          800: '#166534',
          900: '#14532d',
        },
        khata: {
          slate: '#0f172a',
          card: '#ffffff',
          debt: '#e11d48',
          paid: '#10b981',
          bg: '#f8fafc'
        }
      }
    },
  },
  plugins: [],
}
