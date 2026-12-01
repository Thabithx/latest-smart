/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'brand-bg': '#1C1C1C',
        'brand-surface': '#161616',
        'brand-surface-elevated': '#242424',
        'brand-red': '#D71920',
        'brand-red-hover': '#B8141A',
        'brand-grey': '#161616',
        'brand-grey-dark': '#121212',
        'brand-black': '#1C1C1C',
        'brand-white': '#FFFFFF',
        'brand-muted': '#A3A3A3',
        'brand-border': 'rgba(255, 255, 255, 0.14)',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Inter"', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', '"Inter"', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
