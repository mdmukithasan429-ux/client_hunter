/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./App.tsx', './src/**/*.{js,jsx,ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          orange: '#F47B35',
          navy: '#10243B',
          cream: '#FFF5E9',
        },
        // Existing indigo accent, exposed as a named token for the whole app.
        primary: '#6366F1',
      },
      fontFamily: {
        sans: ['DMSans', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
