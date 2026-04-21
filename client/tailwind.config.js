/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html","./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        matrix: { 50:'#e6ffe9',100:'#b3ffbc',200:'#80ff8f',300:'#4dff62',400:'#1aff35',500:'#00ff41',600:'#00cc34',700:'#009927',800:'#00661a',900:'#00330d',950:'#0a0a0f' },
        dark: { 50:'#f5f5f6',100:'#e4e4e7',200:'#a1a1aa',300:'#71717a',400:'#52525b',500:'#3f3f46',600:'#27272a',700:'#1a1a2e',800:'#12121a',900:'#0a0a0f' }
      },
      fontFamily: { sans: ['Inter','system-ui','sans-serif'] }
    }
  },
  plugins: []
}
