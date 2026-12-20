import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { VitePWA } from "vite-plugin-pwa";

const buildId = new Date().toISOString();
const basePath = process.env.VITE_BASE_PATH || "/";

export default defineConfig(() => ({
  base: basePath,
  define: {
    __APP_BUILD_ID__: JSON.stringify(buildId),
  },
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: "prompt",
      includeAssets: ["favicon.ico", "pwa-192x192.png", "pwa-512x512.png"],
      manifest: {
        name: "Ordem no Caos",
        short_name: "ONC",
        description: "Organização financeira e pessoal 100% local, sem nuvem.",
        theme_color: "#0f1218",
        background_color: "#0f1218",
        display: "standalone",
        orientation: "any",
        scope: basePath,
        start_url: basePath,
        icons: [
          { src: "pwa-192x192.png", sizes: "192x192", type: "image/png" },
          { src: "pwa-512x512.png", sizes: "512x512", type: "image/png" },
          { src: "pwa-512x512.png", sizes: "512x512", type: "image/png", purpose: "any maskable" },
        ],
      },
      workbox: {
        cleanupOutdatedCaches: true,
        cacheId: `onc-${buildId}`,
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff,woff2,mjs,json,webmanifest}"],
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
        navigateFallback: `${basePath}index.html`,
        runtimeCaching: [
          {
            urlPattern: ({ request, url }) => request.mode === "navigate" || url.origin === self.location.origin,
            handler: "CacheFirst",
            options: {
              cacheName: `onc-local-${buildId}`,
              expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
        ],
      },
      devOptions: { enabled: false },
    }),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
    dedupe: ["react", "react-dom", "react-dom/client", "react/jsx-runtime", "react/jsx-dev-runtime", "@tanstack/react-query"],
  },
}));
