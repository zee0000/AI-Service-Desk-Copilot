import { defineConfig } from "vite";

export default defineConfig({
  build: {
    emptyOutDir: false,

    rollupOptions: {
      input: {
        sidepanel: "src/sidepanel/sidepanel.js",
      },

      output: {
        dir: "src/sidepanel",
        entryFileNames: "sidepanel.bundle.js",
        chunkFileNames: "chunks/[name]-[hash].js",
        assetFileNames: "assets/[name]-[hash][extname]",
      },

      external: [
        "../parsers/dist/parser.bundle.js",
      ],
    },
  },
});
