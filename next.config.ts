import type { NextConfig } from "next";

const enDesarrollo = process.env.NODE_ENV === "development";
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${enDesarrollo ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  `connect-src 'self'${enDesarrollo ? " ws:" : ""}`,
  "frame-src https://www.google.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

export default {
  poweredByHeader: false,
  images: {
    formats: ["image/avif", "image/webp"],
    // Las fotos originales miden 480 px: pedir más solo gasta datos.
    deviceSizes: [360, 480, 640, 960],
    imageSizes: [96, 160, 240, 320],
    qualities: [60, 75],
    localPatterns: [{ pathname: "/fotos/**" }, { pathname: "/subidas/**" }, { pathname: "/marca*.webp" }],
  },
  outputFileTracingIncludes: { "/*": ["./datos/contenido.json", "./public/fotos/croqueta-puerro.jpg", "./public/fotos/entrecot.jpg"] },
  experimental: { serverActions: { bodySizeLimit: "5mb" } },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      { source: "/fotos/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=2592000" }] },
    ];
  },
} satisfies NextConfig;
