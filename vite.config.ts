import { defineConfig, type Plugin } from "vite";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const pkg = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8")) as { version: string };

// Derlemede sw.js üretir: tüm JS/CSS/HTML ve simgeler önbellek listesine girer (PDF girmez).
function serviceWorker(): Plugin {
  return {
    name: "gg-service-worker",
    apply: "build",
    generateBundle(_, bundle) {
      const files = [...Object.keys(bundle).filter((f) => /\.(js|css|html)$/.test(f)), "icon.svg", "manifest.webmanifest"].sort();
      const hash = createHash("sha256").update(pkg.version + files.join("|")).digest("hex").slice(0, 10);
      const src = readFileSync(new URL("./scripts/sw-template.js", import.meta.url), "utf8")
        .replace("__HASH__", hash)
        .replace("__FILES__", JSON.stringify(files));
      this.emitFile({ type: "asset", fileName: "sw.js", source: src });
    },
  };
}

export default defineConfig({
  plugins: [serviceWorker()],
  base: "/gearsgears/",
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  build: { outDir: "dist", target: "es2020" },
});
