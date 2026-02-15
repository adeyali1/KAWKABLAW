/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#f0f4f8',
          100: '#dbe4ee',
          200: '#bcccdc',
          300: '#94adc5',
          400: '#6e8eaa',
          500: '#4f7290',
          600: '#3d5a76',
          700: '#30465d',
          800: '#26384a',
          900: '#1a2332', // Deep Navy Blue
          950: '#111721',
        },
        accent: {
          50: '#fbf8ea',
          100: '#f6f0cd',
          200: '#eedda0',
          300: '#e4c56a',
          400: '#dbaa3d',
          500: '#d4af37', // Gold
          600: '#b58b29',
          700: '#916823',
          800: '#785324',
          900: '#664522',
          950: '#3a240f',
        },
        secondary: {
          DEFAULT: '#f8f9fa',
          50: '#f8f9fa',
          100: '#f1f3f5',
          200: '#e9ecef',
          300: '#dee2e6',
          400: '#ced4da',
          500: '#adb5bd',
          600: '#868e96',
          700: '#495057',
          800: '#343a40',
          900: '#212529',
        }
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        heading: ['Playfair Display', 'serif'],
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'hero-pattern': "url('/hero-bg.svg')",
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-out',
        'slide-up': 'slideUp 0.5s ease-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
      },
    },
  },
  plugins: [],
}