/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./src/renderer/index.html",
    "./src/renderer/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        lumen: {
          bg: 'var(--bg-app)',
          surface: 'var(--bg-surface)',
          card: 'var(--bg-card)',
          cardHover: 'var(--bg-card-hover)',
          input: 'var(--bg-input)',
          border: 'var(--border-color)',
          borderHover: 'var(--border-hover)',
          primary: 'var(--text-primary)',
          secondaryText: 'var(--text-secondary)',
          mutedText: 'var(--text-muted)',
          accent: 'var(--accent)',
        }
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      },
      backdropBlur: {
        '20px': '20px',
      }
    },
  },
  plugins: [],
}
