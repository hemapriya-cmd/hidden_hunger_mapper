/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#0F5156',
          light: '#1B828A',
          dark: '#083236',
          foreground: '#FFFFFF',
        },
        secondary: {
          DEFAULT: '#D4A017',
          light: '#FCD34D',
          dark: '#926F10',
          foreground: '#0F172A',
        },
        background: {
          default: '#F8FAFC',
          paper: '#FFFFFF',
          subtle: '#F1F5F9',
        },
        text: {
          primary: '#0F172A',
          secondary: '#475569',
          muted: '#94A3B8',
        },
        status: {
          'deficiency-high': '#B91C1C',
          'deficiency-moderate': '#F59E0B',
          'sufficient': '#15803D',
          'info': '#0369A1',
        },
      },
      fontFamily: {
        heading: ['Chivo', 'sans-serif'],
        body: ['Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      borderRadius: {
        lg: '0.5rem',
      },
    },
  },
  plugins: [],
}
