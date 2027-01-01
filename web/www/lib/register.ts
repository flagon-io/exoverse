/** Every people as the cast page shows it, out of lore.json (small-<id>.webp is the same picture as kin-<id>.webp, for the wall), and what the Registry has written on the files of those who are presumed extinct. Only for pages made on the server. */
import { HUMANS } from './humans'
import { type Entry, homeOf, PEOPLES, pictureOf, plain, regionOf, toneOf } from './lore'

export type Folk = {
  id: string; name: string; line: string; from: string; region: string; tone: string; /** Some of them, standing together. */ pic: string; /** Where they are at home. */ home?: string
  life: string; says: string; kinds: string[]; facts: [what: string, say: string][]
}
/** Where they are from, for those who have no world in the game. */
const FROM: Record<string, string> = { ruddock: 'Mars, once. Next door since then', drowsel: 'A world with a very long winter', omitt: 'Page ten' }
const FACTS: [key: string, what: string][] = [['varies', 'Spotting one'], ['looks', 'Why they look like that'], ['greeting', 'Hello'], ['custom', 'Good manners'], ['food', 'Dinner'], ['curse', 'When they are cross'], ['proverb', 'As they say at home']]
function folk(e: Entry): Folk {
  const home = homeOf(e)
  const facts = FACTS.flatMap(([k, what]): [string, string][] => { const say = plain(e.is[k]); return say ? [[what, say]] : [] })
  const human = e.id === 'human'
  return {
    id: e.id, name: e.name, line: e.line, from: human ? HUMANS.from : (FROM[e.id] ?? e.whence ?? ''), region: regionOf(e), tone: toneOf(e), pic: pictureOf(e)!, home: home && pictureOf(home),
    life: human ? HUMANS.life : plain(e.is.life), says: human ? HUMANS.says : plain(e.is.says), kinds: human ? HUMANS.kinds : plain(e.is.kinds).split(', ').filter(Boolean),
    facts: human ? [['Spotting one', HUMANS.varies], ...facts.filter(([w]) => w !== 'Spotting one')] : facts,
  }
}
/** Only those whom nobody can account for. Whoever has moved, sleeps or has been left off a list is on the wall with everybody else. */
export const EXTINCT_IDS = ['ollum', 'pell', 'brisk', 'skulk']
const FIRST = ['human', 'moth', 'beetle', 'toad', 'lobster', 'wader', 'grove', 'burrower', 'angler']
const place = (id: string) => FIRST.indexOf(id) + 1 || 99
/** Everybody whom one can meet, and who has had their picture taken. */
export const ALIVE: Folk[] = PEOPLES.filter((e) => !EXTINCT_IDS.includes(e.id) && pictureOf(e)).sort((a, b) => place(a.id) - place(b.id)).map(folk)
/** Those who have not. */
export const CAMERA_SHY = PEOPLES.filter((e) => !EXTINCT_IDS.includes(e.id) && !pictureOf(e)).map((e) => ({ name: e.name, line: e.line }))

export type File = Folk & { text: string[]; /** What the Registry says happened. */ cause: string; /** What somebody has written across it since. */ note: string; /** What is known of it, in plain words. */ truth: string; tilt: number }
const WRITTEN: Record<string, [cause: string, note: string, truth: string, tone: string, tilt: number]> = {
  ollum: ['Not seen for 600 million years. One picnic', 'What was in the sandwiches?', 'They made the bridges, all of them, and nobody has seen one since.', '#8fb48a', -9],
  pell: ['Left the soup on', 'Who left the light on?', 'All the beds were made, and the soup was still warm.', '#e8c05a', 7],
  brisk: ['Finished', 'Went on ahead. Said bye.', 'They left a note, and it ends in the middle of a word.', '#6fc8a8', 12],
  skulk: ['For want of evidence', 'nice plant', 'There has never been one to ask. Some people say there are five on this page.', '#7fb0a4', -10],
}
/** Presumed extinct, in the order in which they were given up on. */
export const EXTINCT: File[] = EXTINCT_IDS.map((id) => {
  const e = PEOPLES.find((p) => p.id === id)!
  const [cause, note, truth, tone, tilt] = WRITTEN[id]!
  return { ...folk(e), tone, cause, note, truth, tilt, text: e.text.map(plain) }
})
export const COUNT = PEOPLES.length
