import { defineConfig } from "vite";

export default defineConfig({
  base: "/gearsgears/",
  build: { outDir: "dist", target: "es2020" },
});
