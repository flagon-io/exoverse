/**
 * Takes the picture that stands behind the title until New York can be drawn: the very first moment of sightseeing.ts, with twice as
 * much above and below as a wide window shows. Run it after a build (`node tools/harbor.ts`), open the address it says in a browser, and build once more.
 */
import { readFile, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, join, normalize } from 'node:path'

const [out, into] = [join(import.meta.dirname, '../out'), join(import.meta.dirname, '../src/assets/harbor.webp')]
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2' }
// nothing moves, a pixel is a pixel, and the picture may be read
const BEFORE = `<style>.vista .live{inset:0 auto auto 0!important;width:3000px;height:2000px;opacity:1!important}</style><script>
Object.defineProperty(window,'devicePixelRatio',{value:1})
const media=window.matchMedia.bind(window);window.matchMedia=(q)=>q.includes('reduced-motion')?{matches:true,addEventListener(){}}:media(q)
const context=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,o){return context.call(this,k,{...o,preserveDrawingBuffer:true})}
localStorage.clear()
new MutationObserver(()=>{const e=document.querySelector('.live');if(e)e.dataset.lens='2'}).observe(document,{childList:true,subtree:true})
const wait=setInterval(()=>{const c=document.querySelector('.live.on canvas');if(!c||c.width!==3000)return
clearInterval(wait);setTimeout(()=>c.toBlob((b)=>fetch('/taken',{method:'POST',body:b}).then(()=>{document.title='Taken'}),'image/webp',0.62),1500)},200)
</script>`

const server = createServer(async (ask, answer) => {
  if (ask.method === 'POST' && ask.url === '/taken') {
    const all: Buffer[] = []
    for await (const part of ask) all.push(part as Buffer)
    await writeFile(into, Buffer.concat(all))
    answer.end()
    console.log(`Taken: ${Math.round(Buffer.concat(all).length / 1024)} KB`)
    server.close()
    server.closeAllConnections()
    return
  }
  const path = normalize(new URL(ask.url!, 'http://localhost').pathname)
  const file = join(out, path.length < 2 ? 'login.html' : path)
  const body = await readFile(file).catch(() => null)
  if (!body || !file.startsWith(out)) return void answer.writeHead(404).end()
  answer.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' })
  answer.end(file.endsWith('.html') ? body.toString().replace('<head>', `<head>${BEFORE}`) : body)
})
server.listen(3398, '127.0.0.1', () => console.log('Open http://127.0.0.1:3398'))
