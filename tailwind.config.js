/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        rahat: {
          yellow: '#FACC15',
          dark: '#111827',
          sand: '#EAB308'
        }
      },
      fontFamily: {
        arabic: ['Tajawal', 'Cairo', 'sans-serif']
      }
    },
  },
  plugins: [],
};
