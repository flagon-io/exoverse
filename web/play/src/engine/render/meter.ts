import type { WebGLRenderer } from 'three'
import { MOST, programsOf } from './programs'

/** The share of the numbers that are at most this large, 0.99 for all but the worst. They have to be in order. */
export const upTo = (sorted: number[], share: number) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * share))] ?? 0

/**
 * What the picture costs, in a corner, for whoever opens the game with `?perf`. Averages hide what one feels, which is the late pictures:
 * so it shows the usual one, the slow ones and the slowest, and how long the page hung.
 */
export function startMeter(renderer: WebGLRenderer, over: HTMLElement) {
  const box = document.createElement('pre')
  box.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:99;margin:0;padding:8px 10px;font:12px/1.45 ui-monospace,monospace;color:#d7f7e4;background:#0b1512e0;border-radius:6px;pointer-events:none'
  over.append(box)
  const { info } = renderer
  info.autoReset = false // a picture is drawn in several goes, and all of them count
  let [before, shown, linked, hung, longest] = [performance.now(), 0, info.programs?.length ?? 0, 0, 0]
  const times: number[] = []
  const seen = globalThis.PerformanceObserver?.supportedEntryTypes?.includes('longtask')
    ? new PerformanceObserver((list) => { for (const e of list.getEntries()) { hung++; longest = Math.max(longest, e.duration) } })
    : null
  seen?.observe({ entryTypes: ['longtask'] })
  let next = requestAnimationFrame(function tick(now) {
    next = requestAnimationFrame(tick)
    times.push(now - before)
    before = now
    const { calls, triangles } = info.render
    info.reset()
    if (now - shown < 1000 || !calls) return
    shown = now
    const sorted = times.splice(0).sort((a, b) => a - b)
    const programs = info.programs?.length ?? 0
    const cost = programsOf(renderer).cost()
    const heap = (performance as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize
    box.textContent = [
      `ms      ${[0.5, 0.95, 0.99].map((s) => upTo(sorted, s).toFixed(1)).join(' / ')}   (${sorted.length} a second)`,
      `drawn   ${calls} calls, ${(triangles / 1e6).toFixed(2)} M triangles, x${renderer.getPixelRatio().toFixed(2)}`,
      `held    ${info.memory.geometries} shapes, ${info.memory.textures} pictures${heap ? `, ${Math.round(heap / 1048576)} MB` : ''}`,
      `shaders ${programs} of ${MOST.kept}, ${cost.here} of ${MOST.programs} for this place${programs > linked ? ` (+${programs - linked} just now)` : ''}, ${Math.round(cost.letters / 1000)} kB, the slowest ${(cost.slowest / 1000).toFixed(1)} s${cost.waiting ? `, ${cost.waiting} on their way` : ''}`,
      `hung    ${hung}x, at most ${Math.round(longest)} ms`,
    ].join('\n')
    linked = programs
  })
  return () => {
    cancelAnimationFrame(next)
    seen?.disconnect()
    info.autoReset = true
    box.remove()
  }
}
