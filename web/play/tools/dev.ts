/**
 * Everything for working on the game: the development server for the client, and in front
 * of it the server in Go, which is where one plays. -p says on which port. --steady is for playing while somebody works on it: that game
 * is built once, and changes with nothing but the next start. Settings can stand in .env.local; docs/server.md has them.
 */
import { type ChildProcess, spawn, spawnSync } from 'node:child_process'
import { cpSync, existsSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'

const game = resolve(import.meta.dirname, '..')
const root = resolve(game, '../..')
const file = join(root, '.env.local')
if (existsSync(file)) process.loadEnvFile(file)
const { port = '3000', steady } = parseArgs({ options: { port: { type: 'string', short: 'p' }, steady: { type: 'boolean' } } }).values
const inside = String(+port + 1)
const client = join(tmpdir(), `exoverse-${port}-client`)
const env = { EXOVERSE_ADDR: `:${port}`, EXOVERSE_DEV: 'true', EXOVERSE_CLIENT: steady ? client : `http://127.0.0.1:${inside}`, DATA_DIR: join(root, 'data'), SITE_URL: 'http://localhost:4322', ...process.env }

// built first and then run, so that it is the server itself that gets to know when it is time to stop
const server = join(tmpdir(), `exoverse-${port}${process.platform === 'win32' ? '.exe' : ''}`)
const built = spawnSync('go', ['build', '-o', server, './cmd/exoverse'], { cwd: root, stdio: 'inherit' })
if (built.error || built.status) throw new Error('The server needs Go 1.27 or newer: https://go.dev/dl', { cause: built.error })

const next = createRequire(import.meta.url).resolve('next/dist/bin/next')
if (steady) {
  if (spawnSync(process.execPath, [next, 'build'], { cwd: game, stdio: 'inherit' }).status) throw new Error('The client could not be built')
  // a copy of its own, since the next build writes over the last one
  rmSync(client, { recursive: true, force: true })
  cpSync(join(game, 'out'), client, { recursive: true })
}

const all: ChildProcess[] = [
  // only the server in front of it lets anybody in
  ...(steady ? [] : [spawn(process.execPath, [next, 'dev', '-H', '127.0.0.1', '-p', inside], { cwd: game, stdio: ['ignore', 'inherit', 'inherit'] })]),
  spawn(server, ['serve'], { cwd: root, env, stdio: ['ignore', 'inherit', 'inherit'] }),
]
const stop = () => { for (const p of all) p.kill('SIGTERM') }
// neither is of any use without the other
for (const p of all) p.on('exit', (code) => (stop(), (process.exitCode ||= code ?? 1)))
for (const s of ['SIGINT', 'SIGTERM'] as const) process.on(s, stop)
