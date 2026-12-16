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
    ];
  },
};

module.exports = nextConfig;
