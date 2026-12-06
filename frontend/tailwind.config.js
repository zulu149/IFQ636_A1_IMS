const flowbiteReact = require("flowbite-react/plugin/tailwindcss");

const token = (name) => `rgb(var(--color-${name}) / <alpha-value>)`;

module.exports = {
  darkMode: 'class',
  content: [
    './src/**/*.{js,jsx,ts,tsx}',
    ".flowbite-react\\class-list.json"
  ],
  theme: {
    extend: {
      colors: {
        background: token('background'),
        surface: token('surface'),
        elevated: token('elevated'),
        border: token('border'),
        primary: token('primary'),
        primaryHover: token('primary-hover'),
        accent: token('accent'),
        foreground: token('foreground'),
        muted: token('muted'),
        divider: token('divider'),
      },
    },
  },
  plugins: [flowbiteReact],
};
