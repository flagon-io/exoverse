/**
 * The console on your own computer. In front of it stands a Cloudflare Access of our own: it makes a key, says which one, and signs for the
 * first DEV_ACCOUNT. The server is the real one, and checks that as it does online. It goes by the database of .env.local, next to whatever
 * game is running on it.
 */
import { type ChildProcess, spawn, spawnSync } from 'node:child_process'
import { createSign, generateKeyPairSync } from 'node:crypto'
import { existsSync } from 'node:fs'
import { createServer, request } from 'node:http'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const here = resolve(import.meta.dirname, '..')
const root = resolve(here, '../..')
const file = join(root, '.env.local')
if (existsSync(file)) process.loadEnvFile(file)
const email = process.env.DEV_ACCOUNT?.split(',')[0].split(':')[1]
if (!email || !process.env.DATABASE_URL) throw new Error('The console needs DEV_ACCOUNT and DATABASE_URL in .env.local: docs/sudo.md')

const [HOUSE, FRONT, PAGES, GAME] = [3100, 3101, 3102, 3103]
const team = `http://127.0.0.1:${FRONT}`
const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
const certs = JSON.stringify({ keys: [{ ...publicKey.export({ format: 'jwk' }), kid: 'dev', alg: 'RS256', use: 'sig' }] })
const b64 = (v: unknown) => Buffer.from(JSON.stringify(v)).toString('base64url')
function pass() {
  const now = Math.floor(Date.now() / 1000)
  const line = `${b64({ alg: 'RS256', kid: 'dev' })}.${b64({ iss: team, aud: ['dev'], email, iat: now, exp: now + 60 })}`
  return `${line}.${createSign('RSA-SHA256').update(line).sign(privateKey, 'base64url')}`
}

const server = join(tmpdir(), `exoverse-sudo${process.platform === 'win32' ? '.exe' : ''}`)
const built = spawnSync('go', ['build', '-o', server, './cmd/exoverse'], { cwd: root, stdio: 'inherit' })
if (built.error || built.status) throw new Error('The server needs Go 1.27 or newer: https://go.dev/dl', { cause: built.error })

const front = createServer((req, res) => {
  if (req.url === '/cdn-cgi/access/certs') return void res.setHeader('Content-Type', 'application/json').end(certs)
  const on = request({ host: '127.0.0.1', port: HOUSE, method: req.method, path: req.url, headers: { ...req.headers, 'cf-access-jwt-assertion': pass() } }, (got) => {
    res.writeHead(got.statusCode!, got.headers)
    got.pipe(res)
  })
  on.on('error', () => void res.writeHead(502).end('The console is still starting. Try again in a moment.'))
  req.pipe(on)
}).listen(FRONT, '127.0.0.1', () => console.log(`\n  The console: http://localhost:${FRONT}\n`))
// how the pages hear of a change while one works on them
front.on('upgrade', (req, socket, head) => {
  const on = request({ host: '127.0.0.1', port: PAGES, path: req.url, headers: req.headers })
  on.on('upgrade', (got, line, first) => {
    socket.write(`HTTP/1.1 101 Switching Protocols\r\n${Object.entries(got.headers).map(([k, v]) => `${k}: ${v}`).join('\r\n')}\r\n\r\n`)
    line.write(head), socket.write(first)
    line.pipe(socket).pipe(line)
    for (const s of [line, socket]) s.on('error', () => (line.destroy(), socket.destroy()))
  })
  on.on('error', () => socket.destroy())
  on.end()
})

const next = createRequire(import.meta.url).resolve('next/dist/bin/next')
const env = { ...process.env, DEV_ACCOUNT: '', EXOVERSE_DEV: 'true', EXOVERSE_ROLES: 'sudo', EXOVERSE_ADDR: `127.0.0.1:${GAME}`, EXOVERSE_INTERNAL_ADDR: '', EXOVERSE_CLUSTER_PORT: '', DATA_DIR: join(root, 'data'), SUDO_ADDR: `127.0.0.1:${HOUSE}`, SUDO_ACCESS_TEAM: team, SUDO_ACCESS_AUDIENCE: 'dev', SUDO_CLIENT: `http://127.0.0.1:${PAGES}` }
const all: ChildProcess[] = [
  spawn(process.execPath, [next, 'dev', '-H', '127.0.0.1', '-p', String(PAGES)], { cwd: here, stdio: ['ignore', 'inherit', 'inherit'] }),
  spawn(server, ['serve'], { cwd: root, env, stdio: ['ignore', 'inherit', 'inherit'] }),
]
const stop = () => { front.close(); front.closeAllConnections(); for (const p of all) p.kill('SIGTERM') }
for (const p of all) p.on('exit', (code) => (stop(), (process.exitCode ||= code ?? 1)))
for (const s of ['SIGINT', 'SIGTERM'] as const) process.on(s, stop)
