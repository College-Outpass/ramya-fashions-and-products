/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ivory: {
          DEFAULT: '#FBF7F1',
          warm: '#F4ECDF',
          sand: '#E8DAC6',
          pure: '#FFFDF9',
        },
        espresso: {
          DEFAULT: '#221713',
          deep: '#170F0C',
          soft: '#4B3831',
          muted: '#6E5A52',
        },
        zari: {
          DEFAULT: '#B88A2E',
          bright: '#D4A84B',
          soft: '#F0DFB6',
          deep: '#8E671A',
        },
        emerald: {
          silk: '#164633',
          deep: '#0E2E21',
          soft: '#E1EFE8',
        },
      },
      fontFamily: {
        brand: ['"Cinzel"', 'Georgia', 'serif'],
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
