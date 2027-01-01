import { resolve } from 'node:path'
import { defineConfig } from 'vitest/config'

export default defineConfig({ resolve: { alias: { '~': resolve(import.meta.dirname), '@': resolve(import.meta.dirname, '../play/src') } }, test: { include: ['test/**/*.test.ts'] } })
