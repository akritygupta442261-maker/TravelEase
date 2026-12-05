/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ocean: {
          950: '#061B18',
          900: '#0B2B26',
          800: '#123D36',
          700: '#1A5248',
          600: '#246A5D',
        },
        ivory: {
          50: '#FDFBF7',
          100: '#FAF7F2',
          200: '#F3EDE2',
        },
        sand: {
          100: '#EFE8DC',
          200: '#E5DAC7',
          300: '#D6C6AC',
        },
        gold: {
          300: '#E4CD9E',
          400: '#D4B475',
          500: '#C9A461',
          600: '#A98342',
        },
        ink: {
          900: '#131E1B',
          700: '#2D3C38',
          500: '#5A6B66',
          400: '#7D8D88',
        },
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', '"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        editorial: '0 24px 60px -15px rgba(11, 43, 38, 0.14)',
        glass: '0 16px 40px -12px rgba(6, 27, 24, 0.35)',
        card: '0 12px 32px -10px rgba(11, 43, 38, 0.10)',
      },
      borderRadius: {
        '2xl': '1.25rem',
        '3xl': '1.75rem',
      },
    },
  },
  plugins: [],
};
