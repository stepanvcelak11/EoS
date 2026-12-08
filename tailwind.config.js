/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      screens: { short: { raw: '(max-height: 519px)' } },
      colors: {
        parchment: { 50: '#fbf6e9', 100: '#f4ead0', 200: '#e9d8ad', 300: '#dcc28a', 400: '#c9a66a' },
        ink: '#292524',
      },
      fontFamily: {
        display: ['"Palatino Linotype"', 'Palatino', '"Book Antiqua"', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
};
