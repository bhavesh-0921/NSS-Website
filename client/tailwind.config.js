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
      // ONE rectilinear radius for the whole system. Editorial = crisp edges:
      // hairlines and type carry the hierarchy, not soft corners. `full` stays
      // available for genuinely round things (avatars, pills, play buttons).
      borderRadius: {
        sm: '2px',
        DEFAULT: '3px',
        md: '3px',
        lg: '3px',
        xl: '3px',
        '2xl': '4px',
        '3xl': '4px',
        full: '9999px',
      },
      boxShadow: {
        // Cards sit flat on the page and rely on hairline borders; the shadow
        // only lifts them a hair off the paper so edges read on light bg.
        card: '0 1px 1px rgba(34, 30, 78, 0.04), 0 1px 2px rgba(34, 30, 78, 0.05)',
        chip: 'none',
        lift: '0 14px 34px -18px rgba(34, 30, 78, 0.35)',
        pop: '0 24px 60px -30px rgba(34, 30, 78, 0.4)',
        inset: 'inset 0 0 0 1px rgba(250, 249, 250, 0.12)',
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
        // hero copy changes get their own beat: a short lift + fade, never a
        // hard swap, so paging feels authored rather than glitchy
        slidecopy: {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        // the boot screen's progress rail: one accent shaft travelling a
        // hairline track. Starts and ends fully off-track so the loop point is
        // never visible as a jump.
        bootsweep: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(300%)' },
        },
        // the boot screen's logo mark: a slow breath, never a bounce
        breathe: {
          '0%, 100%': { opacity: '0.5', transform: 'scale(0.985)' },
          '50%': { opacity: '1', transform: 'scale(1)' },
        },
        // hero: the accent hairline beside the kicker draws itself in on
        // every slide change — small, but it makes the copy feel authored
        herorule: {
          '0%': { transform: 'scaleX(0)' },
          '100%': { transform: 'scaleX(1)' },
        },
        // hero: autoplay progress hairline. Linear, keyed on the slide index
        // so each new slide starts a fresh bar.
        heroprogress: {
          '0%': { transform: 'scaleX(0)' },
          '100%': { transform: 'scaleX(1)' },
        },
      },
      animation: {
        'fade-up': 'fadeup 0.7s ease-out both',
        'slide-copy': 'slidecopy 0.6s cubic-bezier(0.22, 1, 0.36, 1) both',
        kenburns: 'kenburns 11s ease-out forwards',
        'kenburns-slow': 'kenburns 18s ease-out forwards',
        bootsweep: 'bootsweep 1.5s cubic-bezier(0.45, 0, 0.55, 1) infinite',
        breathe: 'breathe 2.6s ease-in-out infinite',
        'hero-rule': 'herorule 0.7s cubic-bezier(0.22, 1, 0.36, 1) 0.1s both',
        'hero-progress': 'heroprogress linear both',
      },
    },
  },
  plugins: [],
};
