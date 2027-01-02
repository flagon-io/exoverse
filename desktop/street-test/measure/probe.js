// Goes into the page before anything of the game: counts what a picture takes, and keeps the page from writing anything to the server.
(() => {
  const ask = window.fetch
  window.fetch = (u, o) => {
    const m = (o?.method ?? u?.method ?? 'GET').toUpperCase(), url = String(u?.url ?? u)
    return m === 'GET' || /\/api\/signin/.test(url) ? ask(u, o) : Promise.resolve(new Response('{}', { status: 200, headers: { 'content-type': 'application/json' } }))
  }
  navigator.sendBeacon = () => true
  const p = window.probe_ = { on: false, frames: [], last: null, penMs: 0, pen(ms) {
    p.penMs += ms
    // the game puts its camera back right after a picture, so where it was is kept here
    if (!p.alone && p.last) { const { camera } = p.last; p.from = { at: camera.position.clone(), turn: camera.quaternion.clone() } }
  }, count: 0, gl: null, chip: [], rename: 0 }
  const make = HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext = function (kind, ...r) {
    const gl = make.call(this, kind, ...r)
    if (gl && kind === 'webgl2' && this.width !== 1) (p.all ??= []).push(gl)
    return gl
  }
  const raf = window.requestAnimationFrame.bind(window), off = window.cancelAnimationFrame.bind(window)
  let waiting = new Map(), n = 0, asked = false
  const open = []
  const poll = (gl, x) => { while (open.length) { const q = open[0]; if (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) break; open.shift(); if (gl.getParameter(x.GPU_DISJOINT_EXT)) p.broken = (p.broken ?? 0) + 1; else p.chip.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6); gl.deleteQuery(q) } }
  let before = 0, due = 0
  const run = (now) => {
    // a browser without a window draws as fast as it can. beat_: every how many milliseconds a screen would ask for a picture
    if (globalThis.beat_) { if (now < due - 1) return void raf(run); due = due ? due + beat_ * Math.max(1, Math.ceil((now - due + 1) / beat_)) : now + beat_ }
    asked = false
    const all = waiting; waiting = new Map()
    p.count++
    const gl = p.time && p.last ? p.last.renderer.getContext() : null
    const x = gl && (p.x ??= gl.getExtension('EXT_disjoint_timer_query_webgl2'))
    let q = null
    if (x && p.count % 4 === 0 && open.length < 8) { p.asked = (p.asked ?? 0) + 1; q = gl.createQuery(); gl.beginQuery(x.TIME_ELAPSED_EXT, q) }
    p.penMs = 0
    const a = performance.now()
    if (p.last && !p.seen) { // how often the shadows are drawn
      p.seen = true; p.shades = 0
      const s = p.last.renderer.shadowMap; let v = s.needsUpdate
      Object.defineProperty(s, 'needsUpdate', { get: () => v, set: (to) => { if (v && !to) p.shades++; v = to } })
    }
    if (p.alone && p.last) {
      const { renderer } = p.last
      // as if a game were there, which takes so many milliseconds
      if (p.spin) while (performance.now() - a < p.spin);
      const { camera } = p.last, [at, turn] = [camera.position.clone(), camera.quaternion.clone()]
      camera.position.copy(p.from.at); camera.quaternion.copy(p.from.turn); camera.updateMatrixWorld()
      for (let i = 0; i < (p.times ?? 1); i++) {
        p.drawn = (p.drawn ?? 0) + 1
        if (p.drawn % p.alone === 0) renderer.shadowMap.needsUpdate = true
        p.last.again()
      }
      camera.position.copy(at); camera.quaternion.copy(turn)
      for (const [k, f] of all) waiting.set(k, f) // the game waits
    } else for (const f of all.values()) f(now)
    const b = performance.now()
    if (q) { gl.endQuery(x.TIME_ELAPSED_EXT); open.push(q) }
    if (x) poll(gl, x)
    if (p.on) p.frames.push([a - before, b - a, p.penMs, a])
    before = a
    if (waiting.size || p.alone) plan()
  }
  const plan = () => { if (!asked) { asked = true; raf(run) } }
  window.requestAnimationFrame = (f) => { waiting.set(++n, f); plan(); return n }
  window.cancelAnimationFrame = (k) => { if (!waiting.delete(k)) off(k) }
})()
