/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#f4f5fa',
          100: '#e7e9f3',
          200: '#cfd4e5',
          300: '#aab4d0',
          400: '#7e8db4',
          500: '#5c6c97',
          600: '#46557e',
          700: '#354264',
          800: '#222d4b',
          900: '#11152b',
        },
        brand: {
          50: '#f6f2fd',
          100: '#ede7fa',
          200: '#dccff5',
          300: '#c0a8ee',
          400: '#a27ce5',
          500: '#8b53dc',
          600: '#7c33cd',
          700: '#6925ae',
          800: '#57208e',
          900: '#471c70',
          950: '#2d0f48',
        },
      },
      fontFamily: {
        serif: ['Georgia', 'Times New Roman', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
