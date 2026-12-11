/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#0E0E0F',
        charcoal: '#171513',
        hairline: '#2E2922',
        ivory: '#F5F1E8',
        taupe: '#9C9386',
        gold: '#C8A252',
        amberGlow: '#D99B38',
        petrol: '#1A5F63',
        skeleton: '#1E1C1A',
      },
      fontFamily: {
        arabic: ['"IBM Plex Sans Arabic"', 'sans-serif'],
        serif: ['"Cormorant Garamond"', 'serif'],
      },
    },
  },
  plugins: [],
};
