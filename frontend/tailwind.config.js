/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        mittal: {
          blue: "#1a3a5c",
          steel: "#4a5568",
          accent: "#3182ce",
          success: "#38a169",
          warning: "#d69e2e",
          danger: "#e53e3e",
        },
      },
    },
  },
  plugins: [],
};
