import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { VitePWA } from "vite-plugin-pwa";

// https://vitejs.dev/config/
export default defineConfig(({ isSsrBuild }) => ({
  plugins: [
    react(),
    {
      name: "wiki-preview",
      configurePreviewServer(server) {
        server.middlewares.use((request, _response, next) => {
          request.url = request.url?.replace(
            /^(\/(?:es\/)?(?:wiki|(?:item|creature)\/[^/?]+))(?=\?|$)/,
            "$1/",
          );
          next();
        });
      },
    },
    !isSsrBuild &&
      VitePWA({
        registerType: "autoUpdate",
        injectRegister: "auto",
        workbox: {
          directoryIndex: null,
          navigateFallback: null,
          runtimeCaching: [
            {
              urlPattern: ({ request }) => request.mode === "navigate",
              handler: "NetworkOnly",
              options: { precacheFallback: { fallbackURL: "index.html" } },
            },
          ],
        },
        manifest: {
          name: "Stiletto Web",
          short_name: "Stiletto",
          description:
            "Web Utilities for Last Oasis Game. Materials calculator, Interactive maps, Trades, Wiki, Clans and much more",
          start_url: "/",
          display: "standalone",
          theme_color: "#000000",
          background_color: "#222222",
          icons: [
            {
              src: "favicon.ico",
              sizes: "64x64 32x32 24x24 16x16",
              type: "image/x-icon",
            },
            {
              src: "logo192.png",
              type: "image/png",
              sizes: "192x192",
            },
            {
              src: "logo512.png",
              type: "image/png",
              sizes: "512x512",
              purpose: "any maskable",
            },
          ],
        },
      }),
  ],
  build: {
    assetsDir: `assets/${Date.now()}`,
    outDir: "./build",
    emptyOutDir: true,
    sourcemap: false,
  },
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
      "@functions": path.resolve(import.meta.dirname, "./src/functions"),
      "@components": path.resolve(import.meta.dirname, "./src/components"),
      "@pages": path.resolve(import.meta.dirname, "./src/pages"),
      "@store": path.resolve(import.meta.dirname, "./src/store"),
      "@ctypes": path.resolve(import.meta.dirname, "./src/types"),
      "@config": path.resolve(import.meta.dirname, "./src/config"),
      "@hooks": path.resolve(import.meta.dirname, "./src/hooks"),
    },
  },
}));
