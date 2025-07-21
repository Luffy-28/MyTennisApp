/** @type {import('tailwindcss').Config} */
module.exports = {
  // NOTE: Update this to include the paths to all files that contain Nativewind classes.
  content: ["./app/**/*.{js,jsx,ts,tsx}","./components/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        primary: "#030014", // Example primary color
        secondary: "#151312", // Example secondary color
        accent: "#AB8BFF", // Example accent color
        light: {
          100: '#D6C6FF',
          200: '#A8B5DB',
          300: '#79CA4AB'
        }
      },
      Dark: {
        100: '#221f3d',
        200:'#0f0d23',
      },
      fontFamily: {
        sans: ["Inter", "sans-serif"],
        serif: ["Merriweather", "serif"],
      },
    },
  },
  plugins: [],
}