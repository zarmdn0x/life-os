import { readFileSync } from "node:fs";
import { fileURLToPath, URL } from "node:url";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { viteSingleFile } from "vite-plugin-singlefile";

/**
 * Prepares index.html for double-click offline usage (`file://`):
 * - Removes the PWA manifest link (which triggers a file-not-found error on file://)
 * - Inlines `public/icon.svg` as a data URI so the Solace favicon works offline
 */
function solaceStandaloneHtmlPlugin(): Plugin {
  const iconPath = fileURLToPath(new URL("./public/icon.svg", import.meta.url));
  const iconSvgBase64 = readFileSync(iconPath).toString("base64");
  const iconDataUri = `data:image/svg+xml;base64,${iconSvgBase64}`;

  return {
    name: "solace-standalone-html",
    transformIndexHtml: {
      order: "pre",
      handler(html) {
        return html
          .replace(/\s*<link\s+rel="manifest"[^>]*>\s*/gi, "\n    ")
          .replace(/href="\.?\/icon\.svg"/g, `href="${iconDataUri}"`);
      },
    },
  };
}

export default defineConfig({
  base: "./",
  // Prevent any personal VITE_* environment variables from ever leaking into the commercial build
  envPrefix: "__SOLACE_PRODUCT_NO_ENV__",
  plugins: [
    react(),
    tailwindcss(),
    solaceStandaloneHtmlPlugin(),
    viteSingleFile({
      useRecommendedBuildConfig: true,
      removeViteModuleLoader: true,
      deleteInlinedFiles: true,
      outputFileName: "Solace-2027.html",
    }),
  ],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  build: {
    outDir: "dist-product",
    emptyOutDir: true,
    copyPublicDir: false,
    sourcemap: false,
  },
});
