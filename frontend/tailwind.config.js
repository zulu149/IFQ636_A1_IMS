const flowbiteReact = require("flowbite-react/plugin/tailwindcss");

module.exports = {
  content: [
    './src/**/*.{js,jsx,ts,tsx}', 
    ".flowbite-react\\class-list.json"
  ],
  theme: {
    extend: {},
  },
  plugins: [flowbiteReact],
};