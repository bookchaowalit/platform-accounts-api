import type { NextConfig } from 'next';

const securityHeaders = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  // Not no-referrer: under it a browser posts the sign-in and sign-out forms with "Origin: null", which the request guard refuses.
  { key: 'Referrer-Policy', value: 'same-origin' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
];

// File names in public/fonts hold a content hash (app/fonts.css).
const FONT_CACHE = {
  source: '/fonts/:file*',
  headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
};

const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  turbopack: { root: process.cwd() },
  async headers() { return [FONT_CACHE, { source: '/:path*', headers: securityHeaders }]; },
};

export default config;
