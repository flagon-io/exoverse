/** What comes out at the back of the ship: a flame for each stage, the next one longer than the last. Sunlight has only the one: a bush of short ones, as on a stove. */
export default function Flames({ fire, rim }: { fire: string[]; rim?: string[] }) {
  return (
    <svg aria-hidden viewBox="0 0 176 60" className="mb-3 h-[clamp(56px,5*var(--vw),90px)] w-auto max-w-full justify-self-start overflow-visible">
      {fire.length === 1
        ? <g stroke="var(--color-ink)" strokeWidth="3" strokeLinejoin="round" transform="translate(4 30)">
            {[[-13, 40], [13, 42], [0, 58]].map(([y, long]) => <path key={y} d={`M0 ${y * 0.7}C2 ${y - 11} 12 ${y - 12} ${long * 0.5} ${y - 7}Q${long * 0.72} ${y - 5} ${long} ${y}Q${long * 0.72} ${y + 5} ${long * 0.5} ${y + 7}C12 ${y + 12} 2 ${y + 11} 0 ${y * 0.7}Z`} fill={y ? '#ff9b2e' : fire[0]} />)}
            <path d="M3 0C4 -6 10 -6 18 -4Q26 -2 32 0Q26 2 18 4C10 6 4 6 3 0Z" fill="#fff6cf" stroke="none" />
          </g>
        : fire.map((c, i) => {
            const long = 34 + i * 13
            return <path key={i} transform={`translate(${[2, 46, 104][i]} 30)`} d={`M0 0C2 ${-13 - i * 2} 14 ${-15 - i * 2} ${long * 0.55} -8Q${long * 0.72} -5 ${long} 0Q${long * 0.72} 5 ${long * 0.55} 8C14 ${15 + i * 2} 2 ${13 + i * 2} 0 0Z`} fill={c} stroke={rim?.[i] ?? 'var(--color-ink)'} strokeWidth={rim ? 4 : 3} strokeLinejoin="round" />
          })}
    </svg>
  )
}
