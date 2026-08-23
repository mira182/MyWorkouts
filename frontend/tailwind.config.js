const plugin = require('tailwindcss/plugin');

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{html,js,ts}"],
  darkMode: 'class',
  theme: {
    extend: {},
  },
  plugins: [
    plugin(function ({addVariant}) {
      addVariant('short', '@media (max-height: 700px)');
    }),
  ],
}
