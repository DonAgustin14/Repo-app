import type { Config } from "tailwindcss";

// Colores y tipografías del manual de identidad de repo. (v1.0)
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        despensa: "#0F3D2E", // marca, botones principales, encabezados
        azafran: "#E8A33D", // acento y llamadas a la acción (texto oscuro encima)
        harina: "#F6F3EC", // fondo general
        hoja: "#1F6B4F", // links, íconos activos, hover
        menta: "#DCEBE3", // sello Verificado, selecciones
        carbon: "#16201B", // texto principal
        piedra: "#5E6863", // texto secundario
        arena: "#E2DDD1", // bordes y divisores
        borde: "#D6D0C2", // borde de campos
        exito: "#1F7A4D",
        atencion: "#B45309",
        error: "#B42318",
        ofertabg: "#FBEBD0",
        ofertatx: "#8A5208",
      },
      fontFamily: {
        sans: ["Manrope", "system-ui", "sans-serif"],
        mono: ['"IBM Plex Mono"', "ui-monospace", "monospace"],
      },
      borderRadius: { sm: "12px", md: "16px", lg: "24px" },
    },
  },
  plugins: [],
};
export default config;
