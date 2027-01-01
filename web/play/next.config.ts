import { resolve } from 'node:path'
import type { NextConfig } from 'next'
import { version } from './package.json' with { type: 'json' }

// the workspace: its packages are linked from there
const root = resolve(import.meta.dirname, '../..')

/** The client is a folder of files: whatever answers questions is the server in Go, and it hands these out as well. */
const config: NextConfig = {
  output: 'export',
  env: { NEXT_PUBLIC_VERSION: version },
  allowedDevOrigins: ['127.0.0.1'],
  poweredByHeader: false,
  devIndicators: false,
  turbopack: { root },
}
export default config
