import { defineConfig } from "vite";

export default defineConfig({
  build: {
    emptyOutDir: false,

    outDir: "src/parsers/dist",

    lib: {
      entry: "src/parsers/parser-engine.js",

      formats: ["es"],

      fileName: () => "parser.bundle.js",
    },

    rollupOptions: {
      external: [],
    },
  },
});