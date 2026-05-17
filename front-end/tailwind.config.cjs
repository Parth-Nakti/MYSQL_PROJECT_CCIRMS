/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Surfaces
        surface: "#210507",
        "surface-dim": "#210507",
        "surface-bright": "#4e1c1f",
        "surface-container-lowest": "#000000",
        "surface-container-low": "#29080a",
        "surface-container": "#320d10",
        "surface-container-high": "#3b1215",
        "surface-container-highest": "#44171a",
        "surface-variant": "#44171a",
        background: "#210507",

        // On-surface text
        "on-surface": "#ffdedd",
        "on-surface-variant": "#d69d9d",
        "on-background": "#ffdedd",
        "inverse-surface": "#fff8f7",
        "inverse-on-surface": "#76494a",

        // Outlines
        outline: "#9a6869",
        "outline-variant": "#673c3d",
        "surface-tint": "#cfddf9",

        // Primary — Pale Blue
        primary: "#cfddf9",
        "on-primary": "#414f66",
        "primary-container": "#93a1bb",
        "on-primary-container": "#152338",
        "inverse-primary": "#526077",
        "primary-fixed": "#cfddf9",
        "primary-fixed-dim": "#c1cfeb",
        "on-primary-fixed": "#2f3c52",
        "on-primary-fixed-variant": "#4b5870",
        "primary-dim": "#c1cfeb",

        // Secondary — Sky Blue (Police portal)
        secondary: "#8bcefe",
        "on-secondary": "#004564",
        "secondary-container": "#005f8a",
        "on-secondary-container": "#e3f1ff",
        "secondary-fixed": "#a4d8ff",
        "secondary-fixed-dim": "#88cbfb",
        "on-secondary-fixed": "#003853",
        "on-secondary-fixed-variant": "#00567d",
        "secondary-dim": "#7dc0ef",

        // Tertiary — Magenta (Court portal)
        tertiary: "#ffa2ed",
        "on-tertiary": "#71006b",
        "tertiary-container": "#ff89ec",
        "on-tertiary-container": "#60005b",
        "tertiary-fixed": "#ff89ec",
        "tertiary-fixed-dim": "#ef7cdd",
        "on-tertiary-fixed": "#380034",
        "on-tertiary-fixed-variant": "#6f0069",
        "tertiary-dim": "#ef7cdd",

        // Semantic
        error: "#ff7351",
        "on-error": "#450900",
        "error-container": "#b92902",
        "on-error-container": "#ffd2c8",
        "error-dim": "#d53d18",

        // Portal accent aliases
        "police-accent": "#8bcefe",
        "police-accent-dim": "rgba(139, 206, 254, 0.1)",
        "court-accent": "#7C3AED",
        "court-accent-dim": "rgba(124, 58, 237, 0.1)",
        "victim-accent": "#10b981",
        "victim-accent-dim": "rgba(16, 185, 129, 0.1)",
        "admin-accent": "#f4c542",
        "admin-accent-dim": "rgba(244, 197, 66, 0.1)",

        // Semantic extras
        success: "#5de0a0",
        "on-success": "#003922",
        warning: "#f4c542",
        "on-warning": "#3d2e00",
      },
      borderRadius: {
        DEFAULT: "0.25rem", // 4px
        lg: "0.25rem",      // 4px
        xl: "0.5rem",       // 8px
        full: "0.75rem",
      },
      spacing: {
        base: "4px",
        xs: "4px",
        sm: "8px",
        md: "16px",
        lg: "24px",
        xl: "32px",
        gutter: "16px",
        "margin-page": "40px",
      },
      fontFamily: {
        "display-lg": ["Inter"],
        "headline-md": ["Inter"],
        "title-sm": ["Inter"],
        "body-md": ["Inter"],
        "body-sm": ["Inter"],
        "label-caps": ["Inter"],
        "mono-data": ["monospace"],
      },
      fontSize: {
        "display-lg": ["48px", { lineHeight: "56px", letterSpacing: "-0.02em", fontWeight: "700" }],
        "headline-md": ["24px", { lineHeight: "32px", letterSpacing: "-0.01em", fontWeight: "600" }],
        "title-sm": ["18px", { lineHeight: "24px", fontWeight: "600" }],
        "body-md": ["16px", { lineHeight: "24px", fontWeight: "400" }],
        "body-sm": ["14px", { lineHeight: "20px", fontWeight: "400" }],
        "label-caps": ["12px", { lineHeight: "16px", letterSpacing: "0.05em", fontWeight: "700" }],
        "mono-data": ["14px", { lineHeight: "20px", fontWeight: "500" }],
      },
    },
  },
  plugins: [],
};
