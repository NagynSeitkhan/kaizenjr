// What browsers are told on every page: don't guess file types, don't let another site put
// the dashboard in a frame (the pet's frame is our own), and don't tell other sites where
// you came from. Only the speaking pages need the microphone.
const headers = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'; object-src 'none'; base-uri 'self'" },
  { key: "Referrer-Policy", value: "same-origin" },
  { key: "Permissions-Policy", value: "camera=(), geolocation=(), microphone=(self)" },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["@course-dashboard/db", "@course-dashboard/shared"],
  poweredByHeader: false,
  headers: async () => [{ source: "/:path*", headers }],
};

export default nextConfig;
