// Who may show Clipbored inside a frame: Clipbored itself and the PRIONATION.io
// site, whose Lab section and showcase page run the app live on request.
// Everyone else is refused. This replaces X-Frame-Options: DENY, which has no
// way to allow a single site. localhost is added only when CLIPBORED_ALLOW_LOCAL_FRAME=1,
// so the embed can be tested against a local build of prionation.io.
const FRAME_ANCESTORS = [
  "'self'",
  "https://www.prionation.io",
  "https://prionation.io",
  ...(process.env.CLIPBORED_ALLOW_LOCAL_FRAME === "1" ? ["http://localhost:*"] : []),
].join(" ");

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true,
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Content-Security-Policy", value: `frame-ancestors ${FRAME_ANCESTORS}` },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), clipboard-read=(self), clipboard-write=(self)",
          },
        ],
      },
      {
        // The service worker must always be revalidated so updates ship
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
};

export default nextConfig;
