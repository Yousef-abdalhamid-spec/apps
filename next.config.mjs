/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'apps.matjaryousef.workers.dev' },
      { protocol: 'https', hostname: '*.r2.dev' }
    ]
  }
};
export default nextConfig;
