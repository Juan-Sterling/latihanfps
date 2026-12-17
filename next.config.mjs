/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  images: {
    unoptimized: true,
  },
  reactStrictMode: false, // helps avoid double-mounting AudioContext and WebGL in development
  transpilePackages: ['three'],
};

export default nextConfig;
