const daisyui = require('daisyui').default;

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/views/**/*.ejs', './src/public/js/**/*.js'],
  corePlugins: {
    preflight: false,
  },
  theme: {
    extend: {
      fontFamily: {
        sans: ['Public Sans', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      colors: {
        premium: {
          ink: '#142235',
          muted: '#637388',
          line: '#d4deea',
          panel: '#ffffff',
          soft: '#f4f7fb',
          brand: '#275d8f',
          brandDark: '#1f4b72',
          accent: '#168a66',
          accentDark: '#12684f',
        },
      },
      boxShadow: {
        panel: '0 18px 40px rgba(14, 34, 54, 0.12)',
        panelSoft: '0 10px 24px rgba(14, 34, 54, 0.08)',
      },
      borderRadius: {
        medium: '16px',
      },
      transitionDuration: {
        180: '180ms',
      },
    },
  },
  plugins: [
    daisyui({
      logs: false,
      themes: ['nord --default', 'night'],
    }),
  ],
};
