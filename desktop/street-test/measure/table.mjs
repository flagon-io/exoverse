// The runs of a log as a table: node table.mjs <log>
import { readFileSync } from 'node:fs'
const rows = []; let n = 0
for (const l of readFileSync(process.argv[2], 'utf8').split('\n')) {
  if (!l.startsWith("{") || l.includes("\"thrown\"")) continue
  const o = JSON.parse(l)
  if (o.chip) { for (const r of rows.slice(n)) r.chipName = /Intel/.test(o.chip) ? 'Intel' : /4090/.test(o.chip) ? '4090' : o.chip; n = rows.length; continue }
  const e = Object.entries(o.engines).filter(([k]) => k.startsWith('chrome 3D')).map(([, v]) => v).sort((a, b) => b - a)[0]
  rows.push({ name: o.name, n: o.pictures, ms: o.ms, median: o.frame.median, p99: o.frame.p99, page: o.page.median, pen: o.pen.median, main: o.mainThread, gpuThread: o.gpuProcess[0], chipBusy: e, timer: o.timer?.median, shadows: o.shadows, workers: o.otherPage, others: o.othersCores, size: o.size.join('x') })
}
rows.sort((a, b) => (a.chipName + a.size + a.name).localeCompare(b.chipName + b.size + b.name))
console.table(rows)
