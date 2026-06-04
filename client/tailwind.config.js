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
          DEFAULT: '#1B4F8A',
          light:   '#2D72C8',
          dark:    '#102F54',
          pale:    '#E8F0FB',
        },
        accent: {
          DEFAULT: '#0F9D58',
          light:   '#D4EDDA',
          dark:    '#0A7A45',
        },
        warning: {
          DEFAULT: '#F4A800',
          light:   '#FFF3CD',
          dark:    '#C47F00',
        },
        neutral: {
          50:  '#F7F9FC',
          100: '#EEF2F7',
          200: '#DDE4EE',
          300: '#BCC8DA',
          400: '#8FA3BA',
          500: '#5F7A96',
          600: '#445C72',
          700: '#2E3F52',
          800: '#1A2535',
          900: '#0D1520',
        },
        status: {
          success:  '#0F9D58',
          warning:  '#F4A800',
          danger:   '#DC3545',
          info:     '#0891B2',
          expired:  '#DC3545',
          expiring: '#F4A800',
          instock:  '#0F9D58',
          outstock: '#DC3545',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
