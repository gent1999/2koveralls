/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        display: ['Anton', 'sans-serif'],
        head: ['"Inter Tight"', 'Inter', 'sans-serif'], // editorial headings: bold, upright, slightly condensed
      },
      colors: {
        // Theme tokens (src/index.css): dark by default (admin); the public site
        // switches to the light 'paper' theme with html.theme-paper, and .theme-dark
        // scopes dark panels (sidebar, footer, photo overlays) inside it.
        ink: { DEFAULT: 'rgb(var(--c-ink) / <alpha-value>)', soft: 'rgb(var(--c-ink-soft) / <alpha-value>)', raised: 'rgb(var(--c-ink-raised) / <alpha-value>)', line: 'rgb(var(--c-ink-line) / <alpha-value>)' },
        bone: { DEFAULT: 'rgb(var(--c-bone) / <alpha-value>)', dim: 'rgb(var(--c-bone-dim) / <alpha-value>)' },
        brand: { DEFAULT: 'rgb(var(--c-brand) / <alpha-value>)', dim: 'rgb(var(--c-brand-dim) / <alpha-value>)' },
        up: '#22c55e',
        down: '#ef4444',
      },
      animation: {
        fadeIn: 'fadeIn 0.5s ease-in-out',
        slideIn: 'slideIn 0.5s ease-out forwards',
        ticker: 'ticker 30s linear infinite',
        skeletonPulse: 'skeletonPulse 2.2s ease-in-out infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideIn: {
          '0%': { opacity: '0', transform: 'translateX(30px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        ticker: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        skeletonPulse: {
          '0%, 100%': { opacity: '0.55' },
          '50%': { opacity: '0.85' },
        },
      },
    },
  },
  plugins: [],
}
