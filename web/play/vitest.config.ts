import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

export default defineConfig({ resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } }, test: { include: ['src/**/*.test.ts'], /* some walk or drive for minutes of game time, next to a build that wants the processor too */ testTimeout: 60_000 } })
