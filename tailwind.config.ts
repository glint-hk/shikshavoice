import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        forest: {
          DEFAULT: "#164E3C",
          dark: "#0F382B",
          light: "#226B53",
        },
        sage: {
          DEFAULT: "#368B78",
          soft: "#E7F2EE",
        },
        canvas: "#F7F8F4",
        ink: "#172822",
      },
    },
  },
  plugins: [],
};

export default config;
