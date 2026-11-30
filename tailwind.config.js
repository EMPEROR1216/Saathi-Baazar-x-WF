/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: 'rgb(var(--color-paper) / <alpha-value>)',
        'on-paper': 'rgb(var(--color-on-paper) / <alpha-value>)',
        'paper-elevated': 'rgb(var(--color-paper-elevated) / <alpha-value>)',
        'on-paper-muted': 'rgb(var(--color-on-paper-muted) / <alpha-value>)',
        'paper-border': 'rgb(var(--color-paper-border) / <alpha-value>)',
        'paper-accent': '#0F766E',
        'on-paper-accent': '#FFFFFF',
        'action-orange': '#C8430D',
        'amber-accent': '#F59E0B',
        'emerald-confirm': '#047857',
        'whatsapp-green': '#15803D',
        'trust-blue': '#1D4ED8',
      },
      fontFamily: {
        display: ['"Wix Madefor Display"', 'system-ui', 'sans-serif'],
        headline: ['"Wix Madefor Display"', 'system-ui', 'sans-serif'],
        sans: ['"Instrument Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
