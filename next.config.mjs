/** Hostinger ejecuta Next.js en modo servidor y define él mismo `output`. */
const nextConfig = {
  trailingSlash: true,
  images: { unoptimized: true },
  experimental: {
    // Hostinger bloquea las conexiones locales que Turbopack usa por defecto para PostCSS.
    turbopackPluginRuntimeStrategy: "workerThreads",
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};
export default nextConfig;
