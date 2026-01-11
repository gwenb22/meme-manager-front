/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{html,ts}",
  ],
  theme: {
    extend: {
      colors: {
        // Apple System Colors approximation
        system: {
          blue: '#007AFF',
          gray: '#8E8E93',
          background: '#F5F5F7', // Apple Light Gray Background
          white: '#FFFFFF',
          black: '#1D1D1F',
        },
        glass: {
           light: 'rgba(255, 255, 255, 0.72)',
           dark: 'rgba(29, 29, 31, 0.72)',
        }
      },
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', 'San Francisco', 'Inter', 'Helvetica Neue', 'sans-serif'],
      },
      boxShadow: {
        'apple': '0 4px 24px rgba(0, 0, 0, 0.06)',
      }
    },
  },

  plugins: [
    require('daisyui'),
  ],
}
