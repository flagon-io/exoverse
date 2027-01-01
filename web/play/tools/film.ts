/**
 * The film studio: scenes of the game, staged and drawn by the game's own code, for the public site. `node tools/film.ts`, then open the address
 * it says. Each shot can be looked at there, and taken: what comes out goes to web/www/public/film, or to its issue in content/comics. Nobody's home is ever in one of them, and
 * neither is anything else that says where somebody lives: only landmarks, and places that we made up.
 */
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { basename, join } from 'node:path'
import { createServer } from 'vite'
import { tint } from './tints.ts'

const [play, into] = [join(import.meta.dirname, '..'), join(import.meta.dirname, '../../www/public/film')]
/** The pictures of a comic don't go to the site but to the issue itself, in content/comics: the site and the game hand out only what is out. */
const ISSUES = { first: 'sit-down-first', scarf: 'half-a-scarf', quick: 'a-quick-way-home', dolores: 'table-four', table: 'table-four', scenery: 'scenery', after: 'after-you', lamps: 'nine-lamps-out', brackle: 'directions', walk: 'i-like-the-walk', lit: 'still-lit', names: 'after-you', hello: 'hello-next-door', tilda: 'anybody-home' } as const
const comics = join(import.meta.dirname, '../../../content/comics')
const placeOf = (name: string) => { const issue = /^([a-z]+)-\d/.exec(name)?.[1]; return issue && issue in ISSUES ? join(comics, ISSUES[issue as keyof typeof ISSUES]) : into }
/** Next brings sharp along. Under 50 the dots in the shade begin to go. */
const sharp = createRequire(createRequire(import.meta.url).resolve('next/package.json'))('sharp')
const pressed = (what: Buffer, webp: boolean): Promise<Buffer> => (webp ? sharp(what).webp({ quality: 84 }) : sharp(what).avif({ quality: 50, effort: 6, chromaSubsampling: '4:2:0' })).toBuffer()
const media = join(play, 'out/_next/static/media')
/** The letters on signs are the game's: whatever the last build made of them. */
const fonts = async () => {
  const all = await readdir(media).catch(() => [] as string[])
  const letters = (name: string, file?: string) => (file ? `@font-face{font-family:"${name}";font-weight:100 900;src:url(/@fs/${join(media, file).replaceAll('\\', '/')})}` : '')
  return all.filter((f) => f.endsWith('.woff2') && f.includes('.p.')).map((f, i) => letters(`Game ${i}`, f)).join('')
}
/** And those of the comics, by their own names. */
const faces = async () => {
  const files = await readdir(join(play, 'out/_next/static'), { recursive: true }).catch(() => [] as string[])
  const all = await Promise.all(files.filter((f) => f.endsWith('.css')).map(async (f) => ((await readFile(join(play, 'out/_next/static', f), 'utf8')).match(/@font-face\s*{[^}]*(Shantell|Barlow)[^}]*}/g) ?? [])))
  return all.flat().join('').replace(/url\([^)]*\/([^/)"']+)["']?\)/g, (_, file) => `url(/@fs/${join(media, file).replaceAll('\\', '/')})`)
}
const server = await createServer({
  root: join(import.meta.dirname, 'film'), configFile: false, logLevel: 'warn', cacheDir: join(play, 'node_modules/.film'),
  resolve: { alias: { '@': join(play, 'src') } }, define: { 'process.env.NODE_ENV': '"production"', FILM: JSON.stringify(`/@fs/${into.replaceAll('\\', '/')}/`), COMICS: JSON.stringify(`/@fs/${comics.replaceAll('\\', '/')}/`) },
  server: { port: Number(process.env.PORT ?? 3399), strictPort: true, host: '127.0.0.1', /* a page that loads anew by itself would do so in the middle of a film */ hmr: false, /* the globe is painted from what the server knows: be signed in there, on 127.0.0.1 as well */ proxy: { '/api': process.env.GAME ?? 'http://127.0.0.1:3000' }, fs: { allow: [join(play, '../..')] } },
  plugins: [{
    name: 'film',
    transformIndexHtml: async (html) => html.replace('/* letters */', await fonts()).replace('/* faces */', await faces()),
    configureServer(s) {
      s.middlewares.use('/taken/', async (ask, answer) => {
        const name = ask.url!.slice(1)
        if (ask.method !== 'POST' || !/^[a-z0-9-]+\.(webp|png|jpg|mp4|webm)$/.test(name)) return void answer.writeHead(400).end()
        const all: Buffer[] = []
        for await (const part of ask) all.push(part as Buffer)
        await mkdir(placeOf(name), { recursive: true })
        // a picture of a comic comes as it is, and is pressed here
        const [as, what] = name.endsWith('.png') ? [name.replace('.png', placeOf(name) === into ? '.webp' : '.avif'), await pressed(Buffer.concat(all), placeOf(name) === into)] : [name, Buffer.concat(all)]
        await writeFile(join(placeOf(name), as), what)
        if (as.endsWith('.avif')) await tint(basename(placeOf(name)), [as.replace('.avif', '')])
        // the cast page shows all peoples at once, and small
        if (as.startsWith('kin-')) await writeFile(join(placeOf(name), as.replace('kin-', 'small-')), await sharp(what).resize({ width: 640 }).webp({ quality: 80 }).toBuffer())
        console.log(`${as}: ${Math.round(what.length / 1024)} KB`)
        answer.end()
      })
    },
  }],
})
await server.listen()
console.log(`Open http://127.0.0.1:${server.config.server.port}`)
