/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Primary Winter Wonderland Christmas Community Palette
        winter: {
          bg: '#080F1C',
          secondary: '#101D30',
          panel: '#172638',
          card: '#111B2A',
          snow: '#F4E9D7',
          red: '#BD454B',
          'red-deep': '#9E3439',
          gold: '#D9B66E',
          ice: '#A9C9DB',
          text: '#F3F5F7',
          muted: '#AAB5C3',
          pine: '#21453B',
        },
        // Remapped semantic aliases so existing components adopt the Winter Wonderland palette seamlessly
        midnight: {
          950: '#060B15',
          900: '#080F1C',
          850: '#101D30',
          800: '#172638',
          700: '#1E3148',
          600: '#27405C',
        },
        champagne: {
          100: '#F4E9D7',
          200: '#EEDCC0',
          300: '#E3C892',
          400: '#D9B66E',
          500: '#C4A056',
          600: '#9B7C3E',
        },
        festive: {
          red: '#BD454B',
          crimson: '#9E3439',
          pine: '#21453B',
          emerald: '#2E7261',
        },
        frost: {
          white: '#F3F5F7',
          muted: '#AAB5C3',
          slate: '#738294',
        },
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        winter: '0 12px 32px rgba(4, 9, 18, 0.55)',
        snow: '0 2px 10px rgba(244, 233, 215, 0.14)',
        gold: '0 0 24px -6px rgba(217, 182, 110, 0.25)',
        'gold-sm': '0 0 12px -3px rgba(217, 182, 110, 0.2)',
        crimson: '0 6px 20px -6px rgba(189, 69, 75, 0.42)',
        ice: '0 0 18px -6px rgba(169, 201, 219, 0.24)',
        glass: '0 10px 30px rgba(3, 8, 16, 0.48)',
      },
      backgroundImage: {
        'winter-radial':
          'radial-gradient(circle at 14% 8%, rgba(169, 201, 219, 0.08), transparent 42%), radial-gradient(circle at 86% 18%, rgba(189, 69, 75, 0.06), transparent 38%), radial-gradient(circle at 50% 100%, rgba(244, 233, 215, 0.04), transparent 48%)',
        'command-grid':
          'radial-gradient(circle at 12% 10%, rgba(169, 201, 219, 0.07), transparent 40%), linear-gradient(to right, rgba(169, 201, 219, 0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(169, 201, 219, 0.03) 1px, transparent 1px)',
      },
    },
  },
  plugins: [],
};
