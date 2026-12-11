import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  server: {
    // Mesmo papel do rewrite do vercel.json: deixa as imagens da Lorcast
    // same-origin pra poder desenhar no canvas e exportar o PDF.
    proxy: {
      "/card-img": {
        target: "https://cards.lorcast.io",
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/card-img/, "/card/digital"),
      },
    },
  },
});
