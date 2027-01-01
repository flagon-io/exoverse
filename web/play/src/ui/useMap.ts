import { useEffect, useRef } from 'react'
import { playing } from '@/state/game'
import { useTheme } from '@/engine/base/hooks'
import { drawMap, type Frame } from '@/scene/earth/map'

/** Draws a map again and again, sharp on any screen. */
export function useMap(frame: (w: number, h: number) => Frame | null, every: number) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const theme = useTheme()
  const latest = useRef(frame)
  useEffect(() => {
    latest.current = frame
  })
  useEffect(() => {
    let count = 0
    let id = requestAnimationFrame(function draw() {
      id = requestAnimationFrame(draw)
      const [el, game] = [canvas.current, playing()]
      if (!el || !game || count++ % every) return
      const { clientWidth: w, clientHeight: h } = el
      const f = w && latest.current(w, h)
      if (!f) return
      const ratio = Math.min(devicePixelRatio, 2)
      if (el.width !== Math.round(w * ratio) || el.height !== Math.round(h * ratio)) [el.width, el.height] = [Math.round(w * ratio), Math.round(h * ratio)]
      drawMap(el.getContext('2d')!, game, f, w, h, theme)
    })
    return () => cancelAnimationFrame(id)
  }, [theme, every])
  return canvas
}
