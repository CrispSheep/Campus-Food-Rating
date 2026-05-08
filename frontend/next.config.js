/** @type {import('next').NextConfig} */
const BACKEND_PORT = process.env.BACKEND_PORT || '3001'; // ← 改这里

const nextConfig = {
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `http://127.0.0.1:${BACKEND_PORT}/api/:path*`,
      },
      {
        source: '/uploads/:path*',
        destination: `http://127.0.0.1:${BACKEND_PORT}/uploads/:path*`,
      },
    ];
  },
};

module.exports = nextConfig;
