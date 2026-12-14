import { createMDX } from 'fumadocs-mdx/next';
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants.js';

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // A check build can write elsewhere (FC_DIST_DIR=.next-v2) without touching a running dev server's .next.
  distDir: process.env.FC_DIST_DIR || '.next',
  /*
   * Lets a phone on the same WiFi load the dev server by LAN IP.
   *
   * Next 16 blocks cross-origin dev requests by default: the HTML is
   * still served, but the HMR and RSC payloads are refused, so the page
   * LOOKS correct and nothing hydrates. Every interactive element is
   * silently dead — the hamburger opens nothing, the hero form will not
   * advance — with no error visible on the device.
   *
   * Private ranges only, and dev-only by nature: this setting has no
   * effect on a production build.
   */
  allowedDevOrigins: ['192.168.*.*', '10.*.*.*', '172.16.*.*'],
  transpilePackages: [
    '@squaredr/fieldcraft-core',
    '@squaredr/fieldcraft-react',
    '@squaredr/fieldcraft',
    '@squaredr/fieldcraft-scenarios',
  ],
  // Core is transpiled into our bundles, so this is inlined wherever it is
  // read: build-time prerendering and request-time server rendering alike.
  // Our own site must not show up in the adoption telemetry.
  env: { FIELDCRAFT_TELEMETRY_ENABLED: 'false' },
  async redirects() {
    return [
      // /roadmap became /changelog — keep old links and search results working.
      { source: '/roadmap', destination: '/changelog', permanent: true },
      // /docs/pro/templates moved to /docs/react/templates
      { source: '/docs/pro/templates', destination: '/docs/react/templates', permanent: true },
      // /about removed — the page has been indexed, so a 301 passes its
      // link equity to the homepage rather than leaking it to a 404.
      { source: '/about', destination: '/', permanent: true },
    ];
  },
};

// /playground: 2.0 source under `next dev`, dist in a build.
const sourceAliases = {
  '@squaredr/fieldcraft': '../packages/fieldcraft/src/index.ts',
  '@squaredr/fieldcraft/data': '../packages/fieldcraft/src/data/index.ts',
  '@squaredr/fieldcraft/react': '../packages/react/src/index.ts',
  '@squaredr/fieldcraft/react/fields': '../packages/react/src/fields.ts',
  '@squaredr/fieldcraft/react/messages': '../packages/react/src/messages.ts',
  '@squaredr/fieldcraft/react/styles.css': '../packages/react/dist/styles.css',
};

const withMDX = createMDX();
export default function config(phase) {
  if (phase !== PHASE_DEVELOPMENT_SERVER) return withMDX(nextConfig);
  return withMDX({ ...nextConfig, turbopack: { resolveAlias: sourceAliases } });
}

