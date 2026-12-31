import { svelte } from "@sveltejs/vite-plugin-svelte";
import Icons from "unplugin-icons/vite";
import { VitePWA } from "vite-plugin-pwa";
import { defineConfig } from "vitest/config";
import pkg from "./package.json" with { type: "json" };

// The package name is also the repository, the Pages path and the storage prefix.
const base = `/${pkg.name}/`;

export default defineConfig({
  base,
  // The first browsers with light-dark(). Lower targets rewrite it in a way that ignores
  // the dark cards on a light page.
  build: { target: ["chrome123", "edge123", "firefox120", "safari17.5"] },
  define: {
    // For index.html.
    "import.meta.env.APP_NAME": JSON.stringify(pkg.name),
    "import.meta.env.APP_DESCRIPTION": JSON.stringify(pkg.description),
    __APP__: JSON.stringify({
      name: pkg.name,
      version: pkg.version,
      build: process.env.GITHUB_SHA?.slice(0, 7) ?? "dev",
      repo: `https://github.com/t128n/${pkg.name}`,
    }),
  },
  plugins: [
    svelte(),
    // Icons are Phosphor, from Iconify: `~icons/ph/<name>`. Browse them at icones.js.org.
    Icons({ compiler: "svelte" }),
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: null,
      manifest: {
        id: base,
        name: pkg.name,
        short_name: pkg.name,
        description: pkg.description,
        start_url: base,
        scope: base,
        display: "standalone",
        background_color: "#0a0a0a",
        theme_color: "#0a0a0a",
        categories: ["news", "developer"],
        icons: [
          { src: "favicon.svg", sizes: "any", type: "image/svg+xml" },
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
        screenshots: [
          {
            src: "screenshot-narrow.webp",
            sizes: "780x1688",
            type: "image/webp",
            form_factor: "narrow",
          },
          {
            src: "screenshot-wide.webp",
            sizes: "1280x800",
            type: "image/webp",
            form_factor: "wide",
          },
        ],
        shortcuts: [
          { name: "Hacker News", url: `${base}#news` },
          { name: "Releases", url: `${base}#releases` },
          { name: "Papers", url: `${base}#papers` },
        ],
      },
      workbox: {
        // Other alphabets load when a headline needs them.
        globPatterns: ["**/*.{js,css,html,svg,png}", "**/*-latin-wght-normal-*.woff2"],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  resolve: process.env.VITEST ? { conditions: ["browser"] } : {},
  test: { environment: "jsdom" },
});
