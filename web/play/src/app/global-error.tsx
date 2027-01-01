'use client'
import { useEffect } from 'react'

/** The last net: even what lies around every page is broken, so this brings all it needs along, styles included. */
export default function Broken({ error }: { error: unknown }) {
  useEffect(() => console.error(error), [error])
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: '100vh', display: 'grid', placeContent: 'center', justifyItems: 'start', gap: 18, padding: 28, boxSizing: 'border-box', background: '#12101f', color: '#f1f2ff', font: '500 18px/1.5 system-ui, sans-serif' }}>
        <title>That was us · Exoverse</title>
        <h1 style={{ margin: 0, font: 'italic 800 clamp(48px, 9vw, 110px)/0.9 "Arial Narrow", system-ui, sans-serif', textTransform: 'uppercase' }}>That was us</h1>
        <p style={{ margin: 0, maxWidth: '32em' }}>Something on our side broke, and it took the whole page with it. Loading it again often helps.</p>
        <button onClick={() => location.reload()} style={{ padding: '14px 28px', border: '3px solid #0d0a1c', background: '#8dfc5a', color: '#12101f', font: 'italic 800 24px/1 "Arial Narrow", system-ui, sans-serif', textTransform: 'uppercase', cursor: 'pointer' }}>Load it again</button>
      </body>
    </html>
  )
}
