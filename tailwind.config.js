/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        lab: {
          bg: '#090D16',
          surface: '#111827',
          elevated: '#182235',
          border: '#25324B',
          accent: '#06B6D4',
          clinical: '#10B981',
          alert: '#F43F5E',
          amber: '#F59E0B',
        },
      },
      fontFamily: {
        sans: [
          'Heebo',
          'Rubik',
          'Assistant',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          'sans-serif',
        ],
      },
    },
  },
  plugins: [],
};
