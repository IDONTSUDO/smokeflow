import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const isProduction = mode === "production";

  return {
    preview: process.env.VITE_TUNA === "1" ? {
      host: "127.0.0.1",
      port: 4173,
      strictPort: true,
      proxy: {
        "/api/": {
          target: "http://127.0.0.1:4001",
          changeOrigin: true,
          rewrite: path => path.slice(4),
        },
        "/socket.io/": { target: "http://127.0.0.1:4001", ws: true, changeOrigin: true },
      },
    } : undefined,
    plugins: isProduction
      ? [
        react({
          babel: {
            plugins: [
              ["@babel/plugin-proposal-decorators", { legacy: true }],
              ["@babel/plugin-proposal-class-properties", { loose: true }],
            ],
          },
        }),
        VitePWA({
          registerType: "autoUpdate",
          includeAssets: ["icons/favicon.ico", "icons/favicon.svg", "icons/apple-touch-icon.png"],
          manifest: {
            name: "smokeflow",
            short_name: "smokeflow",
            theme_color: "#ffffff",
            icons: [192, 512].map((size) => ({
              src: `icons/web-app-manifest-${size}x${size}.png`,
              sizes: `${size}x${size}`,
              type: "image/png",
              purpose: "any maskable",
            })),
          },
          workbox: {
            globPatterns: ["**/*.{js,css,html,ico,png,svg}"],
            runtimeCaching: [
              {
                urlPattern: /^https:\/\/api\.mysite\.com\/.*/i,
                handler: "NetworkFirst",
                options: {
                  cacheName: "api-cache",
                  expiration: {
                    maxEntries: 50,
                    maxAgeSeconds: 60 * 60 * 24,
                  },
                },
              },
            ],
          },
        }),
      ]
      : [
        react({
          babel: {
            plugins: [
              ["@babel/plugin-proposal-decorators", { legacy: true }],
              ["@babel/plugin-proposal-class-properties", { loose: true }],
            ],
          },
        }),
      ],
    base: isProduction ? "/" : "",
    resolve: {
      dedupe: ["dexie"],
    },
  };
});
