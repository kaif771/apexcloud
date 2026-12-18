/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        surface: {
          base: '#FFFDF9',
          subtle: '#F8FAFC',
          card: '#FFFFFF',
          border: '#E2E8F0',
        },
        brand: {
          red: '#DC2626',
          'red-hover': '#B91C1C',
          green: '#059669',
          amber: '#D97706',
        },
        ink: {
          primary: '#0F172A',
          secondary: '#475569',
          muted: '#64748B',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
