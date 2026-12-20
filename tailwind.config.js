/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Signature Festive Winter Wonderland Light Palette (high contrast)
        skygrid: {
          DEFAULT: '#E6F4F9',
          soft: '#F4FAFC',
          mint: '#CBECE9',
          border: '#7FB7BC',
          shadow: '#7BB6BC',
        },
        cream: {
          DEFAULT: '#FFFFFF',
          warm: '#F7FAF9',
          snow: '#EFF7FA',
        },
        pine: {
          ink: '#0F2937',
          DEFAULT: '#1E4652',
          muted: '#3B5864',
          accent: '#1F6A56',
          deep: '#154C3E',
        },
        // Semantic aliases mapped cleanly for high readability
        winter: {
          bg: '#E6F4F9',
          secondary: '#F4FAFC',
          panel: '#FFFFFF',
          card: '#F4F9FB',
          snow: '#FFFFFF',
          red: '#C8353B',
          'red-deep': '#9E2429',
          gold: '#C9962B',
          ice: '#7FB7BC',
          text: '#0F2937',
          muted: '#3B5864',
          pine: '#1F6A56',
        },
        midnight: {
          950: '#0F2937',
          900: '#F2F8FA',
          850: '#E8F3F6',
          800: '#FFFFFF',
          700: '#D4ECEA',
          600: '#8ABEC2',
        },
        champagne: {
          100: '#5C3D00',
          200: '#6B4700',
          300: '#7D5408',
          400: '#D9A73E',
          500: '#C49027',
          600: '#9A6E18',
        },
        festive: {
          red: '#C8353B',
          crimson: '#9E2429',
          pine: '#154C3E',
          emerald: '#1F6A56',
        },
        frost: {
          white: '#0F2937',
          muted: '#3B5864',
          slate: '#4D6B77',
        },
      },
      fontFamily: {
        display: ['"Plus Jakarta Sans"', '"Segoe UI"', 'system-ui', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', '"Segoe UI"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        winter: '4px 4px 0 #8ABEC2',
        'winter-sm': '2px 2px 0 #A8D2D5',
        snow: '3px 3px 0 #1E4652',
        gold: '4px 4px 0 #D9A73E',
        'gold-sm': '2px 2px 0 #B5821C',
        crimson: '3px 3px 0 #7E1D21',
        ice: '3px 3px 0 #8ABEC2',
        glass: '4px 4px 0 #8ABEC2',
      },
      backgroundImage: {
        'winter-radial':
          'linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)',
        'command-grid':
          'linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)',
      },
    },
  },
  plugins: [],
};
