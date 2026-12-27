/** Hostinger runs Next.js in server mode and sets `output` itself. */
const nextConfig = {
  trailingSlash: true,
  images: { unoptimized: true },
  // The CDN in front of Hostinger can change the Host header seen by Server Actions.
  experimental: { serverActions: { allowedOrigins: ["www.ytve.site", "ytve.site"] } },
  async redirects() {
    return [
      // The bare domain goes to the main one.
      { source: "/:path*", has: [{ type: "host", value: "ytve.site" }], destination: "https://www.ytve.site/:path*", permanent: true },
      { source: "/:alias(home|index.html)", destination: "/", permanent: true },
      { source: "/:section(method|videos|services|about)", destination: "/#:section", permanent: false },
      { source: "/youtube", destination: "https://www.youtube.com/@youtubeconve", permanent: false },
      { source: "/subscribe", destination: "https://www.youtube.com/@youtubeconve?sub_confirmation=1", permanent: false },
    ];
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
