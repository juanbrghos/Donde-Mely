/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        dark: {
          950: '#0B0B0D', // Main deep charcoal black background
          900: '#0E0E11', // Deep surface
          850: '#151519', // Card surface
          800: '#1B1B20', // Card hover / elevated surface
          700: '#2A2A32', // Subtle borders
          600: '#3F3F46', // Muted borders
          500: '#71717A',
        },
        gold: {
          300: '#FDE047', // Hover gold
          400: '#FACC15', // Primary warm gold / yellow
          500: '#EAB308', // Deep amber gold
          600: '#CA8A04',
          700: '#A16207',
        },
      },
    },
  },
  plugins: [],
}
