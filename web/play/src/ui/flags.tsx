'use client'
/** Flags: how one is painted, on cloth and on a page alike, and the page on which one makes one's own. */
import { useEffect, useRef, useState } from 'react'
import { anyFlag, DYES, FLAG, firstFlag, type Flag, PATTERNS, SHAPES, SIGNS } from '@/rules/base/flags'
import { resume } from '@/state/game'
import { me } from '@/state/me'
import { Nothing } from '@/ui/Nothing'
import { colorOf, outpostAt, rebuild, useOutposts } from '@/state/outposts'
import { load, save } from '@/engine/base/storage'

export const [WIDE, HIGH] = [420, 246]
/** Each sign in a square of 24. The ones with something cut out of them use the even-odd rule. */
const SIGN: Record<Exclude<Flag['sign'], 'none'>, string> = {
  planet: 'M12 5.5A6.5 6.5 0 0 1 18.1 9.8C21.4 9 23.4 9 23.7 10 24.1 11.500 20 14.200 18.500 14.900A6.500 6.500 0 0 1 5.900 14.200C2.600 15 .600 15 .300 14-.100 12.500 4 9.800 5.500 9.100A6.500 6.500 0 0 1 12 5.500Z',
  portal: 'M12 1C17 1 20 6 20 12S17 23 12 23 4 18 4 12 7 1 12 1ZM12 4.200C9 4.200 7 8 7 12S9 19.800 12 19.800C14.500 19.800 16 17 16 14S14.500 9.500 12.800 9.500 10.200 11 10.200 12.800C10.200 14 11 14.800 12 14.500 11.600 16.200 8.800 15.500 8.800 12.500S10.500 7 13 7 17 9.500 17 12C17 8 15 4.200 12 4.200Z',
  star: 'M12 1.500 15 8.700 22.800 9.300 16.900 14.400 18.700 22 12 17.900 5.300 22 7.100 14.400 1.200 9.300 9 8.700Z',
  flask: 'M8 1.500H16V4H14.800V9L21 19.500Q22 22.500 19 22.500H5Q2 22.500 3 19.500L9.200 9V4H8ZM8.300 15H15.700L14.400 12.500H9.600Z',
  house: 'M12 2 23 11.500 21 13.500 19.500 12.200V21.500H4.500V12.200L3 13.500 1 11.500ZM10 14V21.500H14V14Z',
  rocket: 'M12 .800C16 4 17.200 8 17 12.500L20.500 16.500V21L15.500 18.500H8.500L3.500 21V16.500L7 12.500C6.800 8 8 4 12 .800ZM12 6.500A2.200 2.200 0 1 0 12 10.900 2.200 2.200 0 1 0 12 6.500ZM10 19.500H14L12 23.500Z',
  mug: 'M3 5H16.500V8H18.500Q22.500 8 22.500 12T18.500 16H16.500V17.500Q16.500 20.500 13.500 20.500H6Q3 20.500 3 17.500ZM16.500 10.500V13.500H18.500Q20 13.500 20 12T18.500 10.500Z',
  bolt: 'M14.500 .800 4 13.500H10.500L8.500 23.200 20 9.500H13Z',
  skull: 'M12 1.800C18 1.800 21.500 6 21.500 11 21.500 14.500 19.800 16.800 17.500 18V22H6.500V18C4.200 16.800 2.500 14.500 2.500 11 2.500 6 6 1.800 12 1.800ZM8.300 9.200A2.500 2.500 0 1 0 8.300 14.200 2.500 2.500 0 1 0 8.300 9.200ZM15.700 9.200A2.500 2.500 0 1 0 15.700 14.200 2.500 2.500 0 1 0 15.700 9.200ZM12 14.500 10.800 16.800H13.200Z',
  heart: 'M12 21.800C4 16 1.200 12.500 1.200 8.200 1.200 4.800 3.700 2.600 6.600 2.600 9 2.600 11 4 12 6 13 4 15 2.600 17.400 2.600 20.300 2.600 22.800 4.800 22.800 8.200 22.800 12.500 20 16 12 21.800Z',
  eye: 'M12 4.500C17.500 4.500 21.500 8.500 23.500 12 21.500 15.500 17.500 19.500 12 19.500S2.500 15.500 .500 12C2.500 8.500 6.500 4.500 12 4.500ZM12 7.200A4.800 4.800 0 1 0 12 16.800 4.800 4.800 0 1 0 12 7.200ZM12 9.800A2.200 2.200 0 1 1 12 14.200 2.200 2.200 0 1 1 12 9.800Z',
}
/** The cut of the cloth, and where its middle is for a sign: a share of the width. */
const CUT: Record<Flag['shape'], { d: string; mid: number; big: number }> = {
  square: { d: `M4 4H${WIDE - 4}V${HIGH - 4}H4Z`, mid: 0.5, big: 0.68 },
  swallow: { d: `M4 4H${WIDE - 4}L${WIDE * 0.76} ${HIGH / 2} ${WIDE - 4} ${HIGH - 4}H4Z`, mid: 0.4, big: 0.62 },
  pennant: { d: `M4 4 ${WIDE - 4} ${HIGH / 2} 4 ${HIGH - 4}Z`, mid: 0.27, big: 0.44 },
  banner: { d: `M4 ${HIGH * 0.2}H${WIDE - 4}V${HIGH * 0.8}H4Z`, mid: 0.5, big: 0.46 },
}
export function paintFlag(p: CanvasRenderingContext2D, { shape, pattern, sign, colors: [cloth, on, mark] }: Flag) {
  const cut = CUT[shape]
  const [W, H] = [WIDE, HIGH]
  p.clearRect(0, 0, W, H)
  p.save()
  p.clip(new Path2D(cut.d))
  p.fillStyle = cloth
  p.fillRect(0, 0, W, H)
  p.fillStyle = on
  const poly = (...at: number[]) => { p.beginPath(); for (let i = 0; i < at.length; i += 2) p.lineTo(at[i] * W, at[i + 1] * H); p.fill() }
  if (pattern === 'bands') poly(0, 0.36, 1, 0.36, 1, 0.64, 0, 0.64)
  if (pattern === 'bars') p.fillRect(0, 0, W * 0.3, H), p.fillRect(W * 0.7, 0, W * 0.3, H)
  if (pattern === 'half') p.fillRect(0, H / 2, W, H / 2)
  if (pattern === 'slash') poly(0, 1, 0, 0.62, 0.72, 0, 1, 0, 1, 0.38, 0.28, 1)
  if (pattern === 'cross') p.fillRect(0, H * 0.38, W, H * 0.24), p.fillRect(W * 0.3, 0, H * 0.24, H)
  if (pattern === 'wedge') poly(0, 0, 0.46, 0.5, 0, 1)
  if (pattern === 'checks') for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) p.fillRect((i * W) / 7, (j * H) / 4, W / 7 + 0.5, H / 4 + 0.5)
  if (pattern === 'rays') for (let i = 0; i < 9; i++) { const [a, b] = [i, i + 0.5].map((n) => (n / 9) * Math.PI * 2); p.beginPath(); p.moveTo(W * cut.mid, H / 2); p.lineTo(W * cut.mid + Math.cos(a) * W, H / 2 + Math.sin(a) * W); p.lineTo(W * cut.mid + Math.cos(b) * W, H / 2 + Math.sin(b) * W); p.fill() }
  p.restore()
  if (pattern === 'frame') { p.save(); p.clip(new Path2D(cut.d)); p.strokeStyle = on; p.lineWidth = 52; p.stroke(new Path2D(cut.d)); p.restore() }
  if (sign !== 'none') {
    const k = (H * cut.big) / 24
    p.save()
    p.translate(W * cut.mid - 12 * k, H / 2 - 12 * k)
    p.scale(k, k)
    const d = new Path2D(SIGN[sign])
    p.lineJoin = 'round'
    p.strokeStyle = '#1d1526'
    p.lineWidth = 1.3
    p.stroke(d)
    p.fillStyle = mark
    p.fill(d, 'evenodd')
    p.restore()
  }
  p.strokeStyle = '#1d1526'
  p.lineWidth = 6
  p.lineJoin = 'round'
  p.stroke(new Path2D(cut.d))
}
const KEY = 'house:flag'
/** The flag one puts up: the last one that was made here, or a plain one in one's own color. */
export function myFlag(): Flag {
  const kept = FLAG.safeParse(load(KEY, localStorage))
  return kept.success ? kept.data : firstFlag(colorOf(me()?.id ?? '', !!me()?.host))
}

let at: { site: string; id: string } | null = null
/** Which one the page is about. */
export const holdFlag = (site: string, id: string) => void (at = { site, id })

function Cloth({ flag, wide }: { flag: Flag; wide?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => { const p = ref.current?.getContext('2d'); if (p) paintFlag(p, flag) }, [flag])
  return <canvas ref={ref} width={WIDE} height={HIGH} aria-hidden style={wide ? { width: wide } : undefined} />
}
export function FlagPage() {
  useOutposts()
  const [on] = useState(at)
  const post = on && outpostAt(on.site)
  const [flag, setFlag] = useState<Flag>(() => post?.modules.find((m) => m.id === on?.id)?.flag ?? myFlag())
  if (!on || !post) return <Nothing of="race" color="#ff785c" name="No flag here" say="It hangs on its pole. Walk up to one of your own." />
  const change = (part: Partial<Flag>) => {
    const next = { ...flag, ...part }
    setFlag(next)
    save(KEY, next, localStorage)
    rebuild(post.site, post.modules.map((m) => (m.id === on.id ? { ...m, flag: next } : m)))
  }
  const dye = (i: 0 | 1 | 2, c: string) => change({ colors: flag.colors.map((o, k) => (k === i ? c : o)) as Flag['colors'] })
  const pick = <K extends 'shape' | 'pattern' | 'sign'>(name: string, key: K, all: Record<Flag[K], string>) => (
    <div role="group" aria-label={name}>
      <h2>{name}</h2>
      <div className="cloths">{(Object.keys(all) as Flag[K][]).map((v) => <button key={v} aria-pressed={flag[key] === v} aria-label={all[v]} title={all[v]} onClick={() => change({ [key]: v } as Partial<Flag>)}><Cloth flag={{ ...flag, [key]: v }} /></button>)}</div>
    </div>
  )
  const paints = (name: string, i: 0 | 1 | 2) => (
    <div role="group" aria-label={name}>
      <h2>{name}</h2>
      <div className="swatches dyes">{DYES.map((c) => <button key={c} aria-label={c} aria-pressed={flag.colors[i] === c} style={{ background: c }} onClick={() => dye(i, c)} />)}</div>
    </div>
  )
  return (
    <div className="flagging">
      <aside><Cloth flag={flag} /><p>Everybody who comes by sees it. The next one you put up starts out like this.</p></aside>
      <div>
        {pick('Cut', 'shape', SHAPES)}
        {pick('Pattern', 'pattern', PATTERNS)}
        {pick('Sign', 'sign', SIGNS)}
        {paints('Cloth', 0)}
        {flag.pattern !== 'plain' && paints('Pattern', 1)}
        {flag.sign !== 'none' && paints('Sign', 2)}
      </div>
      <footer><button onClick={() => change(anyFlag(Math.random))}>Surprise me</button><button className="primary" onClick={resume}>Done</button></footer>
    </div>
  )
}
