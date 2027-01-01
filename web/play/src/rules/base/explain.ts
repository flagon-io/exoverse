/** What is wrong with a file that should have been a home, in words for whoever drew it. */
import { broken, FORM, type Form } from '../home/form'
import { form } from '../home/forming'
import { landless } from '../home/needs'

const NAMES: Record<string, string> = {
  site: 'the site', buildings: 'building', levels: 'level', corners: 'corner', walls: 'wall', lines: 'open edge', openings: 'opening', rooms: 'room', stairs: 'stairs', roofs: 'roof', path: 'its corners', doors: 'door', things: 'piece of furniture', devices: 'device',
  decks: 'deck', steps: 'step', posts: 'post', rails: 'rail', solids: 'solid', plants: 'plant', fences: 'fence', fencing: 'fence', gates: 'gate', walks: 'walk', ground: 'piece of ground', shed: 'the outline of the shed', lot: 'the outline of the lot',
  colors: 'the colors', start: 'the spot where a walk begins', page: 'the size of the page', units: 'the units', name: 'the name', id: 'the id', version: 'the version',
}
/** "building 1, wall 3": the way through the file to what is wrong, by names somebody would use. */
function where(path: readonly PropertyKey[]): string {
  const out: string[] = []
  path.forEach((p, i) => {
    if (typeof p === 'number') {
      // of a list one says which; the numbers inside of one thing help nobody
      const list = path[i - 1]
      if (typeof list === 'string' && NAMES[list] && !NAMES[list].startsWith('the ')) out[out.length - 1] = `${NAMES[list]} ${p + 1}`
      else if (list === 'house' || list === 'shed' || list === 'lot') out.push(`corner ${p + 1}`)
      return
    }
    if (p === 'house' && path[i - 1] === 'site') return void (out[out.length - 1] = 'the outline of the house')
    out.push(NAMES[String(p)] ?? `“${String(p)}”`)
  })
  return out.filter((o, i) => o !== 'the site' || i === out.length - 1).join(', ')
}
const upper = (s: string) => s[0].toUpperCase() + s.slice(1)
type Issue = { code?: string; path: readonly PropertyKey[]; message: string; expected?: string; input?: unknown; minimum?: number | bigint; maximum?: number | bigint; origin?: string; keys?: string[]; errors?: Issue[][] }

function say(i: Issue): string {
  const at = where(i.path)
  const of = at ? `${upper(at)}` : 'The file'
  const spot = i.path.length ? ` (${i.path.map(String).join('.')})` : ''
  if (i.path[0] === 'version') return 'This home is of a version that the game doesn’t know. It has to say “version”: 1.'
  switch (i.code) {
    case 'invalid_type': return i.message.includes('undefined') ? `Something is missing: ${at || 'all of it'}${spot}.` : `${of} should be ${({ number: 'a number', string: 'text', array: 'a list', tuple: 'a list', object: 'a group in { }', boolean: 'true or false' } as Record<string, string>)[i.expected ?? ''] ?? i.expected}${spot}.`
    case 'too_small': return i.origin === 'array' ? `${of} has too few entries: it needs at least ${i.minimum}${spot}.` : i.origin === 'string' ? `${of} is empty${spot}.` : `${of} has a number that is too small: ${i.minimum} at least${spot}.`
    case 'too_big': return i.origin === 'array' ? `${of} has too many entries: ${i.maximum} at most${spot}.` : i.origin === 'string' ? `${of} is too long: ${i.maximum} letters at most${spot}.` : `${of} has a number that is too large: ${i.maximum} at most, in feet${spot}.`
    case 'unrecognized_keys': return `${of} has something the game doesn’t know: ${(i.keys ?? []).map((k) => `“${k}”`).join(', ')}${spot}.`
    case 'invalid_union': { const deep = i.errors?.flat().toSorted((a, b) => b.path.length - a.path.length)[0]; return deep ? say({ ...deep, path: [...i.path, ...deep.path] }) : `${of} isn’t in a form the game knows${spot}.` }
    case 'invalid_format': return `${of} is written in a way the game can’t read${spot}.`
    default: return `${of}: ${i.message}${spot}.`
  }
}

function tell(issues: unknown): { wrong: string[] } {
  const all = [...new Set((issues as Issue[]).map(say))]
  return { wrong: [...all.slice(0, 3), ...(all.length > 3 ? [`And ${all.length - 3} more like that.`] : [])] }
}
/** What any other file is told. The server says the same: internal/form. */
export const NO_HOME = 'This is not a home. It has to say “format”: “exoverse-home”.'
/** The home in a file, or up to three things that are wrong with it. */
export function readHome(text: string): { form: Form } | { wrong: string[] } {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch (e) {
    const at = /position (\d+)/.exec((e as Error).message)?.[1]
    const line = /line (\d+)/.exec((e as Error).message)?.[1] ?? (at && String(text.slice(0, +at).split('\n').length))
    return { wrong: [text.trimStart().startsWith('{') ? `This file breaks off or has a typing error${line ? ` in line ${line}` : ''}. A comma or a bracket is a good guess.` : 'This is not a home. It should be a file that ends in .home.json.'] }
  }
  if ((data as { format?: unknown } | null)?.format !== 'exoverse-home') return { wrong: [NO_HOME] }
  const read = FORM.safeParse(data)
  if (!read.success) return tell(read.error.issues)
  const f = read.data as Form
  const why = broken(f)
  // what only has to be put right is told in the Editor, where one can do something about it
  const high = why ? null : landless(form(f).plan)
  return why ? { wrong: [`${upper(why)}.`] } : high ? { wrong: [high] } : { form: f }
}
