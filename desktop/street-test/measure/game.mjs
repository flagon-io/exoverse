// Measures the game itself in a street. node game.mjs <intel|nvidia> <step of the ladder> <lat,lon> <lat,lon to look at> <folder> [walk]
// Needs a server of a build with hook.patch on GAME (http://127.0.0.1:3700). Nothing of where it stood is written down.
import { execFileSync, spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
const [card, step, from, to, out, how] = process.argv.slice(2)
const GAME = process.env.GAME ?? 'http://127.0.0.1:3700', PORT = 9555, SECONDS = +(process.env.MEASURE ?? 10), [WIDE, HIGH] = (process.env.SIZE ?? '1424x805').split('x').map(Number)
process.loadEnvFile(process.env.ENV_FILE)
mkdirSync(out, { recursive: true })
const sleep = (s) => new Promise((r) => setTimeout(r, s * 1000))
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${process.env.PROFILE ?? mkdtempSync(join(out, 'profile-'))}`, '--mute-audio', '--no-first-run', ...(process.env.THROTTLED ? [] : ['--disable-features=UseEcoQoSForBackgroundProcess,CalculateNativeWinOcclusion', '--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows']), '--enable-automation', '--enable-gpu', '--use-angle=d3d11', `--window-size=${WIDE},${HIGH}`, ...(process.env.PACED ? [] : ['--disable-frame-rate-limit', '--disable-gpu-vsync']), '--enable-precise-memory-info', card === 'intel' ? '--force_low_power_gpu' : '--force_high_performance_gpu', 'about:blank'], { stdio: 'ignore' })
const ps = spawn('powershell', ['-NoProfile', '-File', join(import.meta.dirname, 'snap.ps1')], { stdio: ['pipe', 'pipe', 'inherit'] })
const lines = createInterface({ input: ps.stdout })[Symbol.asyncIterator]()
const snap = async (pids) => { ps.stdin.write(pids.join(' ') + '\n'); return JSON.parse((await lines.next()).value) }
async function line(url) {
  const ws = new WebSocket(url); await new Promise((r) => (ws.onopen = r))
  let n = 0; const waits = new Map(), on = new Map()
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { waits.get(d.id)?.(d); waits.delete(d.id) } else on.get(d.method)?.(d.params) }
  const cdp = (method, params = {}, ms = 60000 + 1000 * +(process.env.FILL ?? 0)) => new Promise((ok, no) => { const id = ++n; const t = setTimeout(() => no(new Error(method + ' timed out')), ms); waits.set(id, (d) => { clearTimeout(t); d.error ? no(new Error(d.error.message)) : ok(d.result) }); ws.send(JSON.stringify({ id, method, params })) })
  return { cdp, on }
}
const answer = { card, step: +step, how }
try {
  let list
  for (let i = 0; i < 40 && !list; i++) { await sleep(0.25); list = await fetch(`http://127.0.0.1:${PORT}/json`).then((r) => r.json()).catch(() => null) }
  const { cdp, on } = await line(list.find((t) => t.type === 'page').webSocketDebuggerUrl)
  const whole = await line((await fetch(`http://127.0.0.1:${PORT}/json/version`).then((r) => r.json())).webSocketDebuggerUrl)
  const js = async (e) => { const r = await cdp('Runtime.evaluate', { expression: `(async()=>{${e}})()`, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? 'js'); return r.result.value }
  // the same sum every time: two runs say nothing of each other where it took one of them longer
  const yard = () => js(`const t = performance.now(); let n = 0; for (let i = 0; i < 2e7; i++) n = (n * 31 + i) | 0; return [+(performance.now() - t).toFixed(1), n][0]`)
  const logs = []
  on.set('Runtime.exceptionThrown', (p) => logs.push(p.exceptionDetails.exception?.description?.slice(0, 300) ?? p.exceptionDetails.text))
  on.set('Runtime.consoleAPICalled', (p) => p.type === 'error' && logs.push(p.args.map((a) => a.value ?? a.description).join(' ').slice(0, 300)))
  await cdp('Page.enable'); await cdp('Runtime.enable')
  await cdp('Emulation.setDeviceMetricsOverride', { width: WIDE, height: HIGH, deviceScaleFactor: 1, mobile: false })
  // LAPTOP=1: as on a small one. Everything of this Chrome shares four of the slow cores of this computer, and the page is told that there are four
  if (process.env.LAPTOP) {
    await cdp('Emulation.setHardwareConcurrencyOverride', { hardwareConcurrency: 4 })
    execFileSync('powershell', ['-NoProfile', '-Command', `$all = Get-CimInstance Win32_Process -Filter "Name='chrome.exe'"; $mine = @(${chrome.pid}); do { $n = $mine.Count; $mine += @($all | Where-Object { $mine -contains $_.ParentProcessId -and $mine -notcontains $_.ProcessId } | ForEach-Object ProcessId) } while ($mine.Count -gt $n); foreach ($p in $mine) { $q = Get-Process -Id $p -ErrorAction SilentlyContinue; if ($q) { $q.ProcessorAffinity = [IntPtr]${0xf0000} } }`])
  }
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `globalThis.pin_=${step}; globalThis.beat_=${1000 / +(process.env.HERTZ || Infinity)};` + (await import('node:fs')).readFileSync(join(import.meta.dirname, 'probe.js'), 'utf8') })
  const go = async (p) => { await cdp('Page.navigate', { url: GAME + p }); await sleep(process.env.LAPTOP ? 6 : 1.5) }
  const [who, , password] = process.env.DEV_ACCOUNT.split(',')[0].split(':')
  await go('/credits')
  const signed = await js(`if ((await fetch('/api/me')).ok) return 200; const r = await fetch('/api/signin',{method:'POST',headers:{'content-type':'application/json'},body:${JSON.stringify(JSON.stringify({ who, password }))}}); return r.status`)
  if (signed >= 300) throw new Error('sign in: ' + signed)
  // where one's own home is stays in here: a walker stands so many squares of the map away from it
  const id = await js(`const m = await (await fetch('/api/me')).json(); return m.id ?? m.account?.id`)
  const [tile, turn] = execFileSync('docker', ['exec', 'exoverse-dev-db', 'psql', '-U', 'exoverse', '-d', 'exoverse', '-Atc', `select tile, turn from world.blueprints b join world.homes h on h.blueprint=b.id where h.account='${id}'`]).toString().trim().split('|')
  const home = tile.split(/[^0-9]+/).filter(Boolean).slice(-2).map(Number)
  const RAD = Math.PI / 180, N = 65536
  const turned = (d, [u, v]) => { const [c, s] = [Math.cos(d * RAD), Math.sin(d * RAD)]; return [u * c - v * s, u * s + v * c] }
  const scale = (lat) => { const [e2, a] = [0.00669438, 20925646.3]; const w = 1 - e2 * Math.sin(lat * RAD) ** 2; return [((a * Math.cos(lat * RAD)) / Math.sqrt(w)) * RAD, ((a * (1 - e2)) / w ** 1.5) * RAD] }
  const [p, q] = [from, to].map((t) => { const [lat, lon] = t.split(',').map(Number); return { lat, lon } })
  const t = [Math.floor(((p.lon + 180) / 360) * N), Math.floor(((1 - Math.asinh(Math.tan(p.lat * RAD)) / Math.PI) / 2) * N)]
  const f = { lat: Math.atan(Math.sinh(Math.PI * (1 - (2 * t[1]) / N))) / RAD, lon: (t[0] / N) * 360 - 180 }
  const plan = (at) => { const [kx, ky] = scale(f.lat); return turned(-turn, [(at.lon - f.lon) * kx, (f.lat - at.lat) * ky]) }
  const [a, c] = [plan(p), plan(q)]
  const w = { at: { e: t[0] - home[0], s: t[1] - home[1], x: a[0], z: a[1] }, w: { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, spare: 0, grounded: true }, yaw: Math.atan2(-(c[0] - a[0]), -(c[1] - a[1])), pitch: 0 }
  // FLY=<feet a second>,<feet up>: without a ship, which is for hosts only. AT_HOME=1: where the account begins
  const [fast, up] = (process.env.FLY ?? '').split(',').map(Number)
  if (fast) { w.ghost = fast; w.w.y = up }
  // DRIVE=<feet to the left of the line>: at the wheel of the car that everybody has. Where it was left is only kept in the tab
  const aside = +(process.env.DRIVE ?? NaN), car = 'own perennial'
  if (aside === aside) { w.at.x -= Math.cos(w.yaw) * aside; w.at.z += Math.sin(w.yaw) * aside; w.seat = car }
  const cars = aside === aside ? `sessionStorage['house:cars']=${JSON.stringify(JSON.stringify({ [car]: { at: w.at, y: 0, yaw: w.yaw } }))};` : ''
  const begin = process.env.AT_HOME ? `delete localStorage['house:walker'];` : `${cars} localStorage['house:walker']=${JSON.stringify(JSON.stringify(w))};`
  await js(`${begin} localStorage['house:times']=JSON.stringify({'house:walker':Date.now()+1e7}); localStorage['house:wishes']=JSON.stringify({...JSON.parse(localStorage['house:wishes']??'{}'),hours:'${process.env.HOURS ?? 'day'}',weather:'clear',sharp:true,god:${!!fast}}); sessionStorage['house:mode']='"walk"'`)
  // FILL=<seconds>: how long it takes until all of a place is there, by the corners of everything in the world, looked at four times a second
  if (process.env.FILL) {
    await go('/')
    const all = await js(`const from = performance.now(), all = []; let most = null
      while (performance.now() - from < ${+process.env.FILL * 1000}) {
        await new Promise((r) => setTimeout(r, 250))
        const w = probe_.last?.world; if (!w) continue
        if (!most || w.children.length > most.children.length) most = w
        let n = 0; most.traverse((o) => { const g = o.geometry; if (g) n += (g.attributes.position?.count ?? 0) * (o.isInstancedMesh ? o.count : 1) })
        all.push([Math.round(performance.now()), n])
      }
      return all`)
    const end = all.at(-1)[1], when = (k) => (all.findLast(([, n]) => n < end * k)?.[0] ?? all[0][0]) / 1000
    await cdp('HeapProfiler.collectGarbage')
    const info = (await whole.cdp('SystemInfo.getProcessInfo')).processInfo, gpu = info.find((i) => i.type === 'GPU').id, page = info.filter((i) => i.type === 'renderer').sort((x, y) => y.cpuTime - x.cpuTime)[0].id
    const mb = execFileSync('powershell', ['-NoProfile', '-Command', `foreach ($p in ${page},${gpu}) { [int]((Get-Process -Id $p).PrivateMemorySize64 / 1MB) }`]).toString().trim().split(/\s+/).map(Number)
    console.log(JSON.stringify({ first: all[0][0] / 1000, half: when(0.5), most: when(0.9), all: when(0.98), corners: end, pageMB: mb[0], chipMB: mb[1], heapMB: Math.round(await js(`return performance.memory.usedJSHeapSize / 1048576`)), logs }))
    await whole.cdp('Browser.close').catch(() => {}); ps.stdin.end(); process.exit()
  }
  await go('/')
  for (let i = 0; i < 60; i++) { await sleep(1); if (await js(`return !!(probe_.last && probe_.count > 100)`)) break }
  answer.chip = await js(`const gl=probe_.last.renderer.getContext(); const x=gl.getExtension('WEBGL_debug_renderer_info'); return gl.getParameter(x.UNMASKED_RENDERER_WEBGL)`)
  const info = (await whole.cdp('SystemInfo.getProcessInfo')).processInfo
  const gpu = info.find((i) => i.type === 'GPU').id, pages = info.filter((i) => i.type === 'renderer').sort((x, y) => y.cpuTime - x.cpuTime)[0].id
  // until all of the street is there, and nobody else fills the processor
  answer.runs = []
  const mine = (b, a) => Object.entries(b.threads).reduce((n, [k, v]) => n + v - (a.threads[k] ?? 0), 0)
  let quiet = 0, before = await snap([gpu, pages]), waited = 0
  while (quiet < 3 && waited < +(process.env.PATIENCE ?? 60)) {
    await sleep(3); waited += 3
    const now = await snap([gpu, pages]), ms = now.at - before.at
    const own = Object.entries(now.threads).filter(([k]) => k.startsWith(pages + '/')).map(([k, v]) => (v - (before.threads[k] ?? 0)) / ms).sort((x, y) => y - x)
    const workers = own.slice(1).reduce((x, y) => x + y, 0), others = (now.others - before.others) / (now.at3 - before.at3) - mine(now, before) / ms
    quiet = workers < 0.35 ? quiet + 1 : 0; before = now
    if (process.env.SAY) console.log('waiting', waited, 'workers', workers.toFixed(2), 'others', others.toFixed(2))
  }
  answer.calm = quiet >= 3
  const shot = await cdp('Page.captureScreenshot', { format: 'png' }); writeFileSync(join(out, `${card}-${step}.png`), Buffer.from(shot.data, 'base64'))
  const at = (s, k) => s[Math.min(s.length - 1, Math.floor(s.length * k))]
  // Only while nobody else fills the processor: waits for that, and does it again if somebody began in the middle of it
  const MOST = +(process.env.MOST ?? 6), until = Date.now() + 1000 * +(process.env.LONGEST ?? 240)
  const busy = async () => { const a = await snap([gpu, pages]); await sleep(1.5); const b = await snap([gpu, pages]); return (b.others - a.others) / (b.at3 - a.at3) - mine(b, a) / (b.at - a.at) }
  const measure = async (name, setup, undo) => {
    for (;;) {
      while (Date.now() < until && await busy() > MOST) await sleep(2)
      const o = await once(name, setup, undo)
      o.quiet = o.othersCores <= MOST
      if (o.quiet || Date.now() > until) { answer.runs.push(o); console.log(JSON.stringify(o)); return }
      console.log(JSON.stringify({ thrown: o.name, others: o.othersCores }))
    }
  }
  const once = async (name, setup, undo = '') => {
    await js(setup); await sleep(1.5)
    await js(`probe_.frames=[]; probe_.chip=[]; probe_.shades=0; probe_.on=true`)
    const n0 = js(`return probe_.count`), s0 = await snap([gpu, pages]); const c0 = await n0
    await sleep(SECONDS)
    const n1 = js(`return probe_.count`), s1 = await snap([gpu, pages]); const c1 = await n1
    const r = await js(`probe_.on=false; const i=probe_.last.renderer; return {frames:probe_.frames,shades:probe_.shades,chip:probe_.chip,size:[i.domElement.width,i.domElement.height],samples:null,heap:performance.memory.usedJSHeapSize/1048576}`)
    await js(undo || 'return 0')
    const n = c1 - c0, ms = s1.at - s0.at
    const d = Object.entries(s1.threads).map(([k, v]) => [k, (v - (s0.threads[k] ?? 0)) / n]).filter(([, v]) => v > 0.02).sort((x, y) => y[1] - x[1])
    const of = (pid) => d.filter(([k]) => k.startsWith(pid + '/')).map(([, v]) => +v.toFixed(2))
    const engines = {}
    for (const [k, v] of Object.entries(s1.chip)) { const gone = v - (s0.chip[k] ?? 0); if (gone > 5) { const [, pid, luid, type] = /pid_(\d+)_luid_0x\w+_0x(\w+)_.*engtype_(.*)/.exec(k); const e = `${+pid === gpu ? 'chrome' : 'others'} ${type} ${luid}`; engines[e] = +((engines[e] ?? 0) + gone / (s1.at3 - s0.at3) * ms / n).toFixed(2) } }
    const col = (i) => r.frames.map((x) => x[i]).sort((x, y) => x - y)
    const say = (s) => ({ mean: +(s.reduce((x, y) => x + y, 0) / s.length).toFixed(2), median: +at(s, 0.5).toFixed(2), p99: +at(s, 0.99).toFixed(2) })
    const g = [...r.chip].sort((x, y) => x - y)
    const o = { name, pictures: n, ms: +(ms / n).toFixed(2), frame: say(col(0)), page: say(col(1)), pen: say(col(2)), timer: g.length ? say(g) : null, mainThread: of(pages)[0], otherPage: +of(pages).slice(1).reduce((x, y) => x + y, 0).toFixed(2), gpuProcess: of(gpu), engines, othersCores: +((s1.others - s0.others) / (s1.at3 - s0.at3) - mine(s1, s0) / ms).toFixed(2), size: r.size, shadows: +(r.shades / r.frames.length).toFixed(2), heap: Math.round(r.heap), memory: s1.memory, video: Object.values(s1.video) }
    return o
  }
  // anything else one would like to know: a file with a function's body
  if (process.env.ASK) console.log(JSON.stringify(await js((await import('node:fs')).readFileSync(process.env.ASK, 'utf8')), null, 1))
  const want = (w) => (process.env.ONLY ?? 'game,bare,timed,alone,alonetimed').split(',').includes(w)
  const rounds = +(process.env.ROUNDS ?? 1)
  const shade = [2, 2, 4, 4, 4, 6][step]
  for (let i = 0; i < rounds; i++) {
    const hud = `const s=document.createElement('style'); s.id='bare_'; s.textContent='body *{visibility:hidden!important} canvas[data-engine]{visibility:visible!important}'; document.head.append(s);`
    if (want('game')) await measure('game', 'probe_.time=false')
    if (want('bare')) await measure('game without the HTML', hud, `document.getElementById('bare_').remove()`)
    if (want('timed')) await measure('game without the HTML, timed', hud + 'probe_.time=true', `probe_.time=false; document.getElementById('bare_').remove()`)
    if (want('alone')) await measure('picture alone', hud + `probe_.alone=${shade}`, `probe_.alone=0; document.getElementById('bare_').remove()`)
    if (want('twice')) await measure('two pictures alone', hud + `probe_.times=2; probe_.alone=${shade}`, `probe_.times=1; probe_.alone=0; document.getElementById('bare_').remove()`)
    if (want('alonetimed')) await measure('picture alone, timed', hud + `probe_.time=true; probe_.alone=${shade}`, `probe_.time=false; probe_.alone=0; document.getElementById('bare_').remove()`)
    if (want('paced')) await measure('picture alone, after 9 ms of work', hud + `probe_.time=true; probe_.spin=9; probe_.alone=${shade}`, `probe_.time=false; probe_.spin=0; probe_.alone=0; document.getElementById('bare_').remove()`)
    // hardly any dots: what is left is the processor, and the corners
    if (want('tiny')) await measure('picture alone, 1% of the dots', hud + `probe_.alone=${shade}; probe_.was=probe_.last.renderer.getPixelRatio(); probe_.last.renderer.setPixelRatio(0.1)`, `probe_.alone=0; probe_.last.renderer.setPixelRatio(probe_.was); document.getElementById('bare_').remove()`)
  }
  if (how === 'walk') {
    const press = (type) => cdp('Input.dispatchKeyEvent', { type, code: 'KeyW', key: 'w', windowsVirtualKeyCode: 87 })
    await press('keyDown'); await measure('walking', 'return 0'); await press('keyUp')
  }
  if (process.env.PROFILE_CPU) {
    await cdp('Profiler.enable'); await cdp('Profiler.setSamplingInterval', { interval: 200 }); await cdp('Profiler.start'); await sleep(8)
    const { profile } = await cdp('Profiler.stop'); writeFileSync(join(out, `${card}-${step}.cpuprofile`), JSON.stringify(profile))
  }
  // runs down the street for so many seconds, and keeps what every picture took next to a profile: see hitches.mjs
  if (process.env.HITCHES) {
    const press = (type, code, key, n) => cdp('Input.dispatchKeyEvent', { type, code, key, windowsVirtualKeyCode: n })
    await cdp('Profiler.enable'); await cdp('Profiler.setSamplingInterval', { interval: 250 }); await cdp('Profiler.start')
    while (Date.now() < until && await busy() > MOST) await sleep(2)
    answer.yard = [await yard()]; const s0 = await snap([gpu, pages])
    const at = await js(`const t = performance.now(); (function marker_() { while (performance.now() - t < 20); })(); probe_.frames = []; probe_.ends = []; probe_.on = true; return t`)
    // GARBAGE=1: who asks for memory, and how much, that which is thrown away again as well: see garbage.mjs
    if (process.env.GARBAGE) await cdp('HeapProfiler.startSampling', { samplingInterval: 16384, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true })
    // on foot it looks much the same in the numbers
    if (fast && await js(`return probe_.last.camera.position.y`) < up) throw new Error('it does not fly: is the account a host?')
    if (!fast && !cars) await press('keyDown', 'ShiftLeft', 'Shift', 16); await press('keyDown', 'KeyW', 'w', 87)
    // FILM=<seconds between them>: pictures of the page as well, to look at. That takes time of its own, so nothing is measured then
    if (!process.env.FILM) await sleep(+process.env.HITCHES)
    else for (let n = 0; n < +process.env.HITCHES; n++) { const { data } = await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 80 }); writeFileSync(join(out, `film-${String(n).padStart(2, '0')}.jpg`), Buffer.from(data, 'base64')); await sleep(+process.env.FILM) }
    await press('keyUp', 'KeyW', 'w', 87); await press('keyUp', 'ShiftLeft', 'Shift', 16)
    if (process.env.GARBAGE) writeFileSync(join(out, `${card}-${step}.garbage.json`), JSON.stringify((await cdp('HeapProfiler.stopSampling', {}, 180000)).profile))
    const pictures = await js(`probe_.on = false; return probe_.frames.map((f) => [f[3], f[0], f[1], f[2]])`)
    const s1 = await snap([gpu, pages]); answer.others = +((s1.others - s0.others) / (s1.at3 - s0.at3) - mine(s1, s0) / (s1.at - s0.at)).toFixed(1)
    answer.yard.push(await yard())
    const { profile } = await cdp('Profiler.stop', {}, 180000)
    writeFileSync(join(out, `${card}-${step}.hitches.json`), JSON.stringify({ at, pictures, profile }))
  }
  // what Chrome itself does meanwhile, on every thread of its own: a file for chrome://tracing
  if (process.env.TRACE) {
    const all = []; let done; const end = new Promise((r) => (done = r))
    whole.on.set('Tracing.dataCollected', (p) => all.push(...p.value)); whole.on.set('Tracing.tracingComplete', () => done())
    await whole.cdp('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['gpu', 'viz', 'cc', 'toplevel', 'gpu.angle', 'disabled-by-default-gpu.service', 'disabled-by-default-gpu.decoder'] } })
    await sleep(2); await whole.cdp('Tracing.end'); await end
    writeFileSync(join(out, `${card}-${step}.trace.json`), JSON.stringify({ traceEvents: all }))
  }
  answer.info = await js(`const i=probe_.last.renderer.info; i.autoReset=false; probe_.alone=1e9; await new Promise((r)=>setTimeout(r,300)); i.reset(); const n=probe_.count; await new Promise((r)=>setTimeout(r,500)); const same=probe_.count-n; probe_.alone=0; i.autoReset=true; return {timer:[!!probe_.x,probe_.asked,probe_.broken],calls:Math.round(i.render.calls/same),triangles:Math.round(i.render.triangles/same),geometries:i.memory.geometries,textures:i.memory.textures,programs:i.programs.length}`)
  // what it drew alone has to be what the game drew
  const look = async (n) => { const { data } = await cdp('Page.captureScreenshot', { format: 'png' }); writeFileSync(join(out, `${card}-${step}-${n}.png`), Buffer.from(data, 'base64')) }
  await js(`probe_.alone=4`); await sleep(0.5); await look('alone'); await js(`probe_.alone=0`); await sleep(0.5); await look('game')
  answer.logs = logs
  console.log(JSON.stringify({ calm: answer.calm, yard: answer.yard, others: answer.others, chip: answer.chip, info: answer.info, logs }))
  await whole.cdp('Browser.close').catch(() => {})
} catch (e) { console.error(e) } finally { ps.stdin.end(); setTimeout(() => { try { execFileSync('taskkill', ['/PID', String(chrome.pid), '/T', '/F'], { stdio: 'ignore' }) } catch {} process.exit() }, 800) }
writeFileSync(join(out, `${card}-${step}-${Date.now()}.json`), JSON.stringify(answer, null, 1))
