// A server of our own for it: node serve.mjs <program> <folder of its own>. ENV_FILE has the settings of the one for development
import { spawn } from 'node:child_process'
import { join } from 'node:path'
process.loadEnvFile(process.env.ENV_FILE)
const root = join(import.meta.dirname, '../../..'), [program, data] = process.argv.slice(2)
const p = spawn(program, ['serve'], { cwd: root, stdio: 'inherit', env: { ...process.env, EXOVERSE_ADDR: '127.0.0.1:3700', EXOVERSE_DEV: 'true', EXOVERSE_CLIENT: join(root, 'web/play/out'), DATA_DIR: data } })
p.on('exit', (c) => process.exit(c ?? 1))
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => p.kill('SIGTERM'))
