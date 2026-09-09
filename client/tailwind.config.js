/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // NSS brand: deep indigo #342d6f + signal orange #d24b25,
        // supported by mauve #666286, lavender #BAABC5, paper #FAF9FA
        paper: '#FAF9FA',
        ink: { DEFAULT: '#26224A', 50: '#EFEDF5', 900: '#1B1836' },
        indigo: {
          DEFAULT: '#342d6f',
          50: '#EEECF6',
          100: '#DCD8EC',
          300: '#A49DC6',
          500: '#4A4190',
          600: '#2E2860',
          700: '#272152',
          900: '#221E4E',
        },
        accent: {
          DEFAULT: '#d24b25',
          50: '#FBEDE7',
          100: '#F5D8CB',
          200: '#EBB79F',
          300: '#E0875F',
          400: '#E06A45',
          500: '#d24b25',
          600: '#B93F1D',
          700: '#9C3518',
        },
        mauve: '#666286',
        lavender: '#BAABC5',
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
        sans: ['"Instrument Sans"', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
      },
      borderRadius: {
        lg: '3px',
        xl: '3px',
        '2xl': '3px',
        '3xl': '4px',
      },
      boxShadow: {
        card: 'none',
        chip: 'none',
        lift: '0 14px 34px -18px rgba(34, 30, 78, 0.35)',
        pop: '0 24px 60px -30px rgba(34, 30, 78, 0.4)',
      },
      keyframes: {
        kenburns: {
          '0%': { transform: 'scale(1.14) translateY(-1.5%)' },
          '100%': { transform: 'scale(1) translateY(0)' },
        },
        fadeup: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-up': 'fadeup 0.7s ease-out both',
        kenburns: 'kenburns 11s ease-out forwards',
        'kenburns-slow': 'kenburns 18s ease-out forwards',
      },
    },
  },
  plugins: [],
};
