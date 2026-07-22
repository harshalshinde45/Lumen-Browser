/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        lumen: {
          bg: '#090B10',
          secondary: '#11151D',
          card: 'rgba(255, 255, 255, 0.05)',
          border: 'rgba(255, 255, 255, 0.08)',
          primary: '#F8FAFC',
          secondaryText: '#94A3B8',
          accent: '#4FD1C5',
        }
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      backdropBlur: {
        '20px': '20px',
      }
    },
  },
  plugins: [],
}