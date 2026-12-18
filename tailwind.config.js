/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        midnight: {
          950: '#040C18',
          900: '#071426',
          800: '#10233F',
          700: '#162F54',
          600: '#1E3D6B',
        },
        champagne: {
          100: '#FBF4E4',
          200: '#F1DFAF',
          300: '#E5CA88',
          400: '#D8B76A',
          500: '#C49F4C',
          600: '#9E7D34',
        },
        festive: {
          red: '#B83A45',
          crimson: '#962B35',
          pine: '#1E5647',
          emerald: '#2A7B64',
        },
        frost: {
          white: '#F8F5ED',
          muted: '#AAB4C3',
          slate: '#748299',
        },
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        gold: '0 0 28px -6px rgba(216, 183, 106, 0.28)',
        'gold-sm': '0 0 14px -3px rgba(216, 183, 106, 0.22)',
        crimson: '0 0 24px -6px rgba(184, 58, 69, 0.32)',
        glass: '0 10px 34px rgba(3, 8, 18, 0.48)',
      },
      backgroundImage: {
        'winter-radial':
          'radial-gradient(circle at 18% 12%, rgba(216, 183, 106, 0.09), transparent 45%), radial-gradient(circle at 82% 88%, rgba(184, 58, 69, 0.08), transparent 42%)',
        'command-grid':
          'linear-gradient(to right, rgba(216, 183, 106, 0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(216, 183, 106, 0.04) 1px, transparent 1px)',
      },
    },
  },
  plugins: [],
};
