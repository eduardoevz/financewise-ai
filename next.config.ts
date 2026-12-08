import type {NextConfig} from 'next';
import buffer from 'buffer';

// Polyfill for Node.js 26+ compatibility where SlowBuffer was removed
if (!(buffer as any).SlowBuffer) {
  (buffer as any).SlowBuffer = buffer.Buffer;
}

const nextConfig: NextConfig = {
  /* config options here */
  allowedDevOrigins: [
    '*.trycloudflare.com',
    'trycloudflare.com',
    '*.loca.lt',
    '192.168.1.182',
    'localhost:3000',
    '*.cloudworkstations.dev',
  ],
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'placehold.co',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        port: '',
        pathname: '/**',
      },
    ],
  },
};

export default nextConfig;
