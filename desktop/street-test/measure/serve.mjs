// A server of our own for it: node serve.mjs <program> <folder of its own> [folder of the client] [port]. ENV_FILE has the settings of the one for development
import { spawn } from 'node:child_process'
import { join } from 'node:path'
process.loadEnvFile(process.env.ENV_FILE)
const root = join(import.meta.dirname, '../../..'), [program, data, client = join(root, 'web/play/out'), port = '3700'] = process.argv.slice(2)
const p = spawn(program, ['serve'], { cwd: root, stdio: 'inherit', env: { ...process.env, EXOVERSE_ADDR: `127.0.0.1:${port}`, EXOVERSE_DEV: 'true', EXOVERSE_CLIENT: client, DATA_DIR: data } })
p.on('exit', (c) => process.exit(c ?? 1))
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => p.kill('SIGTERM'))
