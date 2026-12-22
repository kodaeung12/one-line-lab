import type { NextConfig } from 'next';
const basePath = (process.env.NEXT_PUBLIC_BASE_PATH ?? '').replace(/\/+$/, '');
const config: NextConfig = {
  outputFileTracingRoot: process.cwd(),
  output: 'export',
  trailingSlash: true,
  basePath,
  devIndicators: false,
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  experimental: { cpus: 3 },
  images: { unoptimized: true },
  poweredByHeader: false,
};
export default config;
