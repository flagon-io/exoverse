import { resolve } from 'node:path'
import type { NextConfig } from 'next'

// the workspace: its packages are linked from there
const root = resolve(import.meta.dirname, '../..')

const dev = process.env.NODE_ENV === 'development'

// Only this site's own files. Next's own first script is written into the page, hence 'unsafe-inline'.
const policy = [
  "default-src 'self'", `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ''}`, "style-src 'self' 'unsafe-inline'", "img-src 'self' data:", "font-src 'self'",
  `connect-src 'self'${dev ? ' ws:' : ''}`, "object-src 'none'", "base-uri 'self'", "form-action 'self' https://checkout.stripe.com", "frame-ancestors 'none'",
].join('; ')

// What people type or guess, and where it is. The terms and the privacy policy are the company's: one of each, for all that it makes.
const MOVED: [to: string, ...from: string[]][] = [
  ['https://flagon.io/terms', '/terms', '/tos', '/terms-of-service', '/terms-of-use', '/terms-and-conditions', '/legal', '/legal/terms'],
  ['https://flagon.io/privacy', '/privacy', '/privacy-policy', '/privacy-notice', '/cookies', '/cookie-policy', '/legal/privacy'],
  ['/takedown', '/dmca', '/copyright', '/abuse', '/report', '/legal/dmca'],
  ['/rules', '/house-rules', '/code-of-conduct', '/community-guidelines', '/guidelines'],
]

const config: NextConfig = {
  // the image runs the server that this makes, without node_modules
  output: 'standalone',
  outputFileTracingRoot: root,
  turbopack: { root },
  poweredByHeader: false,
  devIndicators: false,
  // every page of the docs is there as it was written as well, for an AI
  rewrites: async () => [{ source: '/docs/:slug([a-z-]+).md', destination: '/docs/:slug/raw' }],
  redirects: async () => [
    { source: '/:path*', has: [{ type: 'host', value: 'www.(?<rest>.+)' }], destination: 'https://:rest/:path*', permanent: true },
    ...MOVED.flatMap(([destination, ...from]) => from.map((source) => ({ source, destination, permanent: true })))],
  headers: async () => [{
    source: '/:path*',
    headers: [
      { key: 'Content-Security-Policy', value: policy },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
    ],
  }, {
    // no page is kept anywhere, but the films are: they are large, and only change with a new version of the site
    source: '/film/:path*',
    headers: [{ key: 'Cache-Control', value: dev ? 'no-cache' : 'public, max-age=86400, stale-while-revalidate=604800' }],
  }],
}

export default config
