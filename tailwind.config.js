/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        masters: {
          green: '#006747',
          'dark-green': '#004D35',
          'light-green': '#E8F5E9',
          gold: '#FFD700',
          cream: '#FDF8F0',
          red: '#C41E3A',
        },
      },
      fontFamily: {
        serif: ['Georgia', 'Cambria', '"Times New Roman"', 'Times', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 4px rgba(0,0,0,0.08), 0 0 0 1px rgba(0,103,71,0.06)',
      },
    },
  },
  plugins: [],
}
