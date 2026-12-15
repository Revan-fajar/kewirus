/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        pinkpastel: '#F6C9D8',
        dustypink: '#D98DAA',
        monkeygrey: '#777777',
        softbg: '#FFF7F9',
      },
      fontFamily: {
        sans: ['Poppins', 'Inter', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 4px 20px rgba(217, 141, 170, 0.15)',
        card: '0 2px 10px rgba(119, 119, 119, 0.10)',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        fadeUp: 'fadeUp 0.5s ease-out both',
      },
    },
  },
  plugins: [],
};
