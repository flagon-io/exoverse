/** What to press, for whoever plays with keys, with thumbs on a screen, or with a controller in their hands. Every hint of the game goes through here. The pictures of the buttons are our own, and as plain as they get. */
import { Fragment, type ReactNode, useEffect } from 'react'
import { capOf, keyFor } from '@/rules/base/binds'
import { BACK, buttonsFor, DOWN, forPad, type Kind, LEFT, LETTERS, LS, nameOf, RIGHT, RS, START, UP } from '@/rules/base/pad'
import { forThumb } from '@/rules/base/thumb'
import { useBinds, useKeyed } from '@/engine/input/binds'
import { usePad } from '@/engine/input/pad'
import { asksFor, useThumbs, useWay } from '@/engine/input/thumbs'

const SHAPES: Record<string, ReactNode> = {
  cross: <path d="M7 7 17 17M17 7 7 17" />, circle: <circle cx={12} cy={12} r={5.4} />, square: <path d="M7 7H17V17H7Z" />, triangle: <path d="M12 6 18 16.4H6Z" />,
}
const ARMS: Record<number, string> = { [UP]: 'M9.4 9V3H14.6V9L12 11.6Z', [DOWN]: 'M9.4 15V21H14.6V15L12 12.4Z', [LEFT]: 'M9 9.4H3V14.6H9L11.6 12Z', [RIGHT]: 'M15 9.4H21V14.6H15L12.4 12Z' }
export function Glyph({ button, kind }: { button: number; kind: Kind }) {
  const name = nameOf(button, kind)
  const letters = LETTERS[kind][button]
  if (letters && button >= 4) return <i className="glyph pill" role="img" aria-label={name}>{letters}</i>
  if (letters && !SHAPES[letters]) return <i className="glyph" role="img" aria-label={name}>{letters}</i>
  return (
    <svg className="glyph" viewBox="0 0 24 24" role="img" aria-label={name}>
      {letters ? SHAPES[letters]
        : ARMS[button] ? <><path className="thin" d="M9.4 3H14.6V9.4H21V14.6H14.6V21H9.4V14.6H3V9.4H9.4Z" /><path className="full" d={ARMS[button]} /></>
        : button === LS || button === RS ? <><circle cx={12} cy={12} r={9} /><path className="full" d="M8 9 12 14 16 9Z" /><path d="M8 17H16" /></>
        : kind === 'swapped' ? <path d={button === START ? 'M12 6V18M6 12H18' : 'M6 12H18'} />
        : button === BACK ? <path d="M5 7H14V14H5ZM10 14V17H19V10H14" /> : <path d="M6 7H18M6 12H18M6 17H18" />}
    </svg>
  )
}
const Row = ({ buttons, kind }: { buttons: number[]; kind: Kind }) => <span className="glyphs">{buttons.map((b) => <Glyph key={b} button={b} kind={kind} />)}</span>
/** A line that names keys: with theirs, with the buttons on the screen, or with those they have in their hands. */
export function Said({ children: text }: { children: string }) {
  const { on, kind, mode } = usePad()
  const [keys, thumbs] = [useKeyed(), useThumbs()]
  if (on && kind) return forPad(text, mode).map((b, i) => <Fragment key={i}>{typeof b === 'string' ? b : <Row buttons={b.buttons} kind={kind} />}</Fragment>)
  return thumbs ? <Thumbed text={text} /> : keys(text)
}
function Thumbed({ text }: { text: string }) {
  const way = useWay()
  // what it asks for has to be there as well
  useEffect(() => asksFor(forThumb(text, way).flatMap((b) => (typeof b === 'string' ? [] : b.knobs))), [text, way])
  return forThumb(text, way).map((b, i) => <Fragment key={i}>{typeof b === 'string' ? b : <b className="knob">{b.knobs.map((k) => k.name).join(' ')}</b>}</Fragment>)
}
/** One key by its usual name, as it is on somebody's keyboard, or the button that does the same. In a menu there are only two: yes, and back. Whoever taps on it needs neither. */
export function Cap({ of, button }: { of: string; button?: number }) {
  const { on, kind, mode } = usePad()
  const [binds, thumbs] = [useBinds(), useThumbs()]
  const buttons = button !== undefined ? [button] : buttonsFor(of, mode)
  if (on && kind) return buttons && <Row buttons={buttons} kind={kind} />
  if (thumbs) return of === 'Escape' ? <kbd>×</kbd> : null
  return <kbd>{of === 'Escape' ? 'Esc' : capOf(keyFor(binds, of))}</kbd>
}
