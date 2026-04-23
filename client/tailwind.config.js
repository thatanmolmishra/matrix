/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html","./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        linkedin: {
          50: '#e8f4fd',
          100: '#cce5f7',
          200: '#99cbef',
          300: '#66b2e8',
          400: '#3398e0',
          500: '#0a66c2',
          600: '#084e95',
          700: '#063768',
          800: '#04253e',
          900: '#021424',
        },
        surface: {
          50: '#ffffff',
          100: '#f3f2ef',
          200: '#eae6df',
          300: '#ddd9d2',
          400: '#c7c1ba',
          500: '#b0a8a0',
        },
        text: {
          primary: '#191919',
          secondary: '#666666',
          tertiary: '#00000099',
          disabled: '#00000061',
        }
      },
      fontFamily: { sans: ['Inter','system-ui','sans-serif'] },
      boxShadow: {
        'card': '0 0 0 1px rgba(0,0,0,0.08), 0 2px 4px rgba(0,0,0,0.05)',
        'card-hover': '0 0 0 1px rgba(0,0,0,0.08), 0 4px 12px rgba(0,0,0,0.1)',
        'dropdown': '0 4px 12px rgba(0,0,0,0.15)',
        'modal': '0 8px 30px rgba(0,0,0,0.12)',
      }
    }
  },
  plugins: []
}
