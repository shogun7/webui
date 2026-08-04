import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
    remotePatterns: [{ protocol: 'https', hostname: 'api.slingacademy.com', port: '' }]
  },
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production'
  },
  poweredByHeader: false,
  // Faster production builds / smaller client graphs
  experimental: {
    optimizePackageImports: [
      '@tabler/icons-react',
      'recharts',
      'date-fns',
      'lucide-react',
      '@dnd-kit/core',
      '@dnd-kit/sortable',
      '@dnd-kit/utilities',
      '@sentry/browser',
      'sonner',
      'zod'
    ]
  }
};

export default nextConfig;

import { initOpenNextCloudflareForDev } from '@opennextjs/cloudflare';
// Skip heavy Wrangler binding bootstrap in CI pure builds when unwanted
if (process.env.SKIP_OPENNEXT_DEV_INIT !== 'true') {
  initOpenNextCloudflareForDev();
}
