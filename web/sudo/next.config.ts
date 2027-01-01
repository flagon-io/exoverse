import { resolve } from 'node:path'
import type { NextConfig } from 'next'

/** A folder of files, like the game: the server in Go hands them out, and only to an admin. */
const config: NextConfig = {
  output: 'export',
  allowedDevOrigins: ['127.0.0.1', 'localhost'],
  poweredByHeader: false,
  devIndicators: false,
  turbopack: { root: resolve(import.meta.dirname, '../..') },
}
export default config
