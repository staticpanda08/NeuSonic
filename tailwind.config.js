/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'media',
  theme: {
    extend: {
      colors: {
        'glass-bg-light': 'rgba(255, 255, 255, 0.6)',
        'glass-bg-dark': 'rgba(0, 0, 0, 0.6)',
        'glass-border-light': 'rgba(255, 255, 255, 0.2)',
        'glass-border-dark': 'rgba(255, 255, 255, 0.1)',
      },
    },
  },
  plugins: [],
}
