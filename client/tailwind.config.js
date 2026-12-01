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
        'brand-surface': '#222222',
        'brand-surface-dark': '#161616',
        'brand-red': '#E53935',
        'brand-red-hover': '#C62828',
        'brand-grey': '#222222',
        'brand-grey-dark': '#161616',
        'brand-black': '#1C1C1C',
        'brand-white': '#FFFFFF',
        'brand-muted': '#A3A3A3',
        'brand-border': 'rgba(255, 255, 255, 0.14)',
      },
      fontFamily: {
        sans: ['"Inter"', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
