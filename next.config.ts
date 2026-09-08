import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Vinext checks multipart POSTs as progressive actions before API routing.
  // Allow prepared uploads through; the API enforces its own 4 MiB limit.
  experimental: { serverActions: { bodySizeLimit: '5mb' } },
};

export default nextConfig;
