// Public media host (S3 bucket on Dokploy). Baked in at build time.
// e.g. NEXT_PUBLIC_MEDIA_URL=https://media.kbeecomputersgh.com/media (R2 custom domain)
function mediaPattern() {
  const raw = process.env.NEXT_PUBLIC_MEDIA_URL;
  if (!raw) return [];
  try {
    const u = new URL(raw);
    const path = u.pathname.replace(/\/+$/, '');
    return [{
      protocol: u.protocol.replace(':', ''),
      hostname: u.hostname,
      ...(u.port ? { port: u.port } : {}),
      pathname: `${path}/**`,
    }];
  } catch {
    return [];
  }
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Produces .next/standalone with a minimal server.js for the Docker image.
  output: 'standalone',

  images: {
    remotePatterns: [
      ...mediaPattern(),
      {
        protocol: 'https',
        hostname: 'images.pexels.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
        pathname: '/**',
      },
      // Legacy Cloudinary images. Safe to remove once
      // `python manage.py migrate_cloudinary_media` has run in production.
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
        pathname: '/**',
      },
    ],
  },
  // Firebase redirect sign-in needs its auth handler on the SAME origin as the site
  // (set NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN to your site's domain). These rewrites
  // proxy /__/auth/* to the project's firebaseapp.com handler.
  async rewrites() {
    const project = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
    if (!project) return [];
    const host = `https://${project}.firebaseapp.com`;
    return [
      { source: '/__/auth/:path*', destination: `${host}/__/auth/:path*` },
      { source: '/__/firebase/:path*', destination: `${host}/__/firebase/:path*` },
    ];
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
        ],
      },
      // Firebase embeds its auth iframe from this same origin, so same-origin framing must be allowed here
      {
        source: '/__/auth/:path*',
        headers: [{ key: 'X-Frame-Options', value: 'SAMEORIGIN' }],
      },
    ];
  },
};

module.exports = nextConfig;
