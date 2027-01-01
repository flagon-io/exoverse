/** A house that goes up wall by wall, and then stands. */
const PARTS: [string, string][] = [
  ['ground', 'M10 176 L210 214 L390 176 L190 140 Z'],
  ['floor', 'M60 172 L200 198 L330 171 L190 147 Z'],
  ['back', 'M60 172 L190 147 L190 72 L60 97 Z'],
  ['back two', 'M190 147 L330 171 L330 96 L190 72 Z'],
  ['left', 'M60 172 L200 198 L200 123 L60 97 Z'],
  ['right', 'M200 198 L330 171 L330 96 L200 123 Z'],
  ['glass', 'M84 142 L118 148 L118 124 L84 118 Z'],
  ['glass', 'M228 165 L262 158 L262 133 L228 140 Z M280 154 L308 148 L308 124 L280 130 Z'],
  ['door', 'M144 187.6 L174 193 L174 138 L144 132.5 Z'],
  ['gable', 'M200 123 L330 96 L265 50 Z'],
  ['roof', 'M52 98 L200 126 L265 46 L124 22 Z'],
  ['chimney', 'M150 58 L168 61 L168 30 L150 27 Z'],
]
export const Raising = () => (
  <svg className="raising" viewBox="0 0 400 224" role="img" aria-label="A house that goes up wall by wall">
    {PARTS.map(([is, d], i) => <path key={i} className={is} d={d} style={{ animationDelay: `${0.25 + i * 0.28}s` }} />)}
  </svg>
)
