const flowbiteReact = require("flowbite-react/plugin/tailwindcss");

module.exports = {
  content: [
    './src/**/*.{js,jsx,ts,tsx}', 
    ".flowbite-react\\class-list.json"
  ],
  theme: {
    extend: {
      colors: {
        background: "#252525",
        surface: "#2e2e2e",
        elevated: "#262626",
        border: "#333333",
        primary: "#2563EB",
        primaryHover: "#004ae9",
        accent: "#60A5FA",
        foreground: "#F5F5F5",
        muted: "#A3A3A3",
        divider: "#484848",
      },
    },
  },
  plugins: [flowbiteReact],
};