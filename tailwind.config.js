/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          '"Plus Jakarta Sans Variable"',
          '"Plus Jakarta Sans"',
          'system-ui',
          '-apple-system',
          '"Segoe UI"',
          'sans-serif',
        ],
      },
      colors: {
        canvas: {
          light: '#F7F8FA',
          dark: '#12151A',
        },
        surface: {
          light: '#FFFFFF',
          dark: '#1A1F27',
        },
        accent: {
          DEFAULT: '#059669',
          hover: '#047857',
          dark: '#10B981',
          darkHover: '#34D399',
        },
      },
    },
  },
  plugins: [],
};
