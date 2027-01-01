import type { Fluid } from '@/ui/goo'

/** The six bands of the old bridge, from the outside in. */
export const BRIDGE = ['red', 'orange', 'yellow', 'green', 'blue', 'purple'] as const satisfies (keyof typeof FLUIDS)[]
export type Drop = (typeof BRIDGE)[number]
/** What a color means. of: the drops it is made of, as paint mixes. Two of the first three make green, purple or orange, and that is only a color: with some of the old one in it, green or purple is a true one, and can be a door. Orange never is. There are six colors, as on the old bridge, and gold is all six and nothing less. White is chalk, and nothing makes it. soon: nobody can walk through one yet. */
export type Door = { id: keyof typeof FLUIDS; of: Drop[]; name: string; /** It isn’t a true color. It opens, and then it does this. */ spills?: true; rule: string; /** The one thing one does with it, and with no other. */ verb: string; words: string; fluid: Fluid; behind?: string; soon?: true; tone: string }
export const FLUIDS = {
  green: ['#0b4a1d', '#1f9a35', '#6dfa4a', '#d3ff9a', '#fbffe8'],
  blue: ['#0a2166', '#1455c9', '#35a5ff', '#b0e6ff', '#f2fcff'],
  chalk: ['#3d4152', '#8b90a3', '#dfe1ea', '#f7f7fb', '#ffffff'],
  gold: ['#6a2358', '#d9660f', '#ffb521', '#ffe79a', '#ffffff'],
  yellow: ['#5c4b02', '#c2a406', '#fff04a', '#fffbb0', '#fffff0'],
  red: ['#4d0713', '#b01425', '#ff4a3d', '#ffb39a', '#fff0e8'],
  purple: ['#2a0b57', '#6a22c4', '#ab62ff', '#dfc2ff', '#fbf4ff'],
  orange: ['#5a1c05', '#c24a0a', '#ff8a2e', '#ffd09a', '#fff6e8'],
  black: ['#07060d', '#17142a', '#2c2747', '#7a739e', '#d9d4f2'],
} satisfies Record<string, Fluid>

/** In the order one makes them (docs/progression.md, “What the colors mean”). Blue doors are everywhere from the start, but they are somebody else’s: one’s own takes a stone from the moon. Of the plain colors only blue and red are doors. Yellow is none, and goes into others. White and black can’t be mixed. Gold is last. */
export const COLORS: Door[] = [
  { id: 'chalk', of: [], name: 'White', rule: 'Play', verb: 'Draw it', words: 'The first door you make yourself. It takes a bare wall and the right chalk: with any other, all you get is a drawing of a door. Your neighbor has one stub of it, and no idea whose it is. Behind it is what somebody has lost, or made up. That is where the socks went.', fluid: FLUIDS.chalk, behind: 'lostfound', tone: '#eceef6' },
  { id: 'black', of: [], name: 'Black', rule: 'Room', verb: 'Need something', words: 'It goes nowhere. It makes room. One morning there is a door in the wall of your lab that wasn’t there yesterday, and behind it is just what you need, which isn’t always what you asked for. An hour in there is ten minutes out here, so things grow.', fluid: FLUIDS.black, tone: '#b4a9ea' },
  { id: 'blue', of: ['blue'], name: 'Blue', rule: 'Order', verb: 'Arrive', words: 'They run on blue stones, and a stone comes in two halves: what goes into one comes out of the other. They are all over the place, and all of them belong to somebody. Then you find three stones of your own on the moon, and wake up a gate that was dead.', fluid: FLUIDS.blue, behind: 'capitol', tone: '#35a5ff' },
  { id: 'red', of: ['red'], name: 'Red', rule: 'Wanting', verb: 'Give something up', words: 'It opens in the floor, and you don’t get to say where it goes. It knows what you want, and what you would give for it. It is warm down there, and they are very happy to have you.', fluid: FLUIDS.red, behind: 'downstairs', tone: '#ff4a3d' },
  { id: 'green', of: ['blue', 'yellow', 'green'], name: 'True green', rule: 'Curiosity', verb: 'Point, and go', words: 'Anywhere you have ever been, with nothing at the other end: no gate, no guard, no line. The more you find out, the farther it goes. That is why nobody out there would like it if they knew.', fluid: FLUIDS.green, behind: 'plaza', tone: '#6dfa4a' },
  { id: 'purple', of: ['blue', 'red', 'purple'], name: 'True purple', rule: 'Distance', verb: 'Aim at a star', words: 'Pick a light in the sky, any light, and hold still until it has come closer. You need never have been there. Keep the jug cold.', fluid: FLUIDS.purple, soon: true, tone: '#ab62ff' },
  { id: 'gold', of: [...BRIDGE], name: 'Gold', rule: 'Harmony', verb: 'Balance', words: 'All six, and exactly as much of each, until they hold each other up. That was the whole secret of the bridge, and why it glowed. Get it right, and it opens once, and goes past the edge. Nobody has ever been there, as far as anybody knows.', fluid: FLUIDS.gold, soon: true, tone: '#ffb521' },
]
/** What comes of opposites, and of a crowd. */
export const MUD: Door = { id: 'black', of: [], name: 'Mud', rule: 'Oops', verb: 'Get spat out', words: 'Opposites don’t get along, and neither does a crowd. It opens, burps, and you come out of the nearest damp thing: a bathtub, a washing machine, somebody’s soup. Take one out, or put all six in.', fluid: ['#2a1a10', '#4a3020', '#6e4a30', '#9a7450', '#c8a880'], tone: '#dcae7c' }
/** And of nothing at all. */
export const NONE: Door = { id: 'black', of: [], name: 'Nothing', rule: 'No color', verb: 'No door', words: 'This is what is left of the bridge. Nobody has walked on it for a very long time. Open a tap.', fluid: FLUIDS.black, tone: '#a9a2cf' }

const spill = (id: Door['id'], name: string, rule: string, verb: string, words: string, fluid: Fluid): Door => ({ id, of: [], name, rule, verb, words, fluid, tone: fluid[2], spills: true })
const between = (a: Fluid, b: Fluid, mid: string): Fluid => [a[0], b[1], mid, a[3], b[4]]
/** Green, orange and purple, out of their own bottle or mixed fresh: they open, and that is all that goes well. And yellow, which is only good for others. */
const ALONE: Partial<Record<Drop, Door>> = {
  yellow: spill('yellow', 'Yellow', 'Not a door', 'Stays', 'It opens a crack, and that is how it stays. Not open, and not shut. You could get an arm in. By itself it is no use to anybody, but there is no true green without it, and no orange at all.', FLUIDS.yellow),
  orange: spill('orange', 'Orange', 'Unstable', 'Hops', 'It opens, and can’t stand still. Jump at the right moment, and you come out on somebody’s roof. Jump at the wrong one, and you have only jumped. Red and yellow make it, and there is no true one: put some of the old in, and it only hops higher.', FLUIDS.orange),
  green: spill('green', 'Green', 'Unstable', 'Flies off', 'It opens, gets curious, and flies off until it is gone. Nobody has ever caught one. Blue and yellow make it, and with some of the old green in it, it is a true one, and stays.', FLUIDS.green),
  purple: spill('purple', 'Purple', 'Unstable', 'Never gets closer', 'It opens, and it is already far away. Walk toward it, and it is just as far. Red and blue make it, and with some of the old purple in it, it is a true one, and comes closer.', FLUIDS.purple),
}
/** What lies between two that stand next to each other, from red on: it does what both of them do, at once. */
const PAIRS: Door[] = [
  spill('red', 'Vermilion', 'In between', 'Come here, and up', 'Two of them, and both want to be on top. They have been climbing over each other since Tuesday. You could get in, if they would hold still for a second.', between(FLUIDS.red, FLUIDS.orange, '#ff6a35')),
  spill('orange', 'Amber', 'In between', 'Up, and stay', 'It opens right under the ceiling, and stays there. It is a perfectly good door. You would need a ladder, and a reason.', between(FLUIDS.orange, FLUIDS.yellow, '#ffbd3a')),
  spill('yellow', 'Lime', 'In between', 'Stay, and be curious', 'It would love to go somewhere, and it has promised to stay. So it dances. Whoever goes in comes out dizzy, right where they were.', between(FLUIDS.yellow, FLUIDS.green, '#c6f83e')),
  spill('green', 'Teal', 'In between', 'Go, in line', 'Three of them, in a line, on a timetable. You get on at the first and off at the third. That is about four feet.', between(FLUIDS.green, FLUIDS.blue, '#2fd6b4')),
  spill('blue', 'Indigo', 'In between', 'In line, and far away', 'A line of doors. Behind the first stands the next, and it is smaller. Bring a sandwich.', between(FLUIDS.blue, FLUIDS.purple, '#5b6cff')),
  spill('purple', 'Magenta', 'In between', 'Come here, from far away', 'Two of them. They circle each other, and never meet. Go into one, and you come out of the other, facing the wrong way. It is quite sad, and very pretty.', between(FLUIDS.purple, FLUIDS.red, '#ff4fb0')),
]
/** Nothing makes a red, a yellow or a blue: they are what the others are made of. This is what comes of trying. */
const FAKES = Object.fromEntries((['red', 'yellow', 'blue'] as const).map((d) => {
  const [deep, mid, main, pale, white] = FLUIDS[d]
  return [d, spill(d, `Fake ${d}`, 'Unstable', 'Pretends', `Nobody can mix ${d}. Red, yellow and blue are what the others are made of, and not the other way around. This one looks right, says all the right things, and holds its breath for as long as it can. That isn’t long.`, [deep, mid, { red: '#d96a5a', yellow: '#d8c65a', blue: '#6b93b8' }[d] ?? main, pale, white])]
})) as unknown as Record<Drop, Door>
const N = BRIDGE.length
/**
 * The door that comes out of these drops, whether it is any good or not. The game has the same wheel, in web/play/src/rules/things/palette.ts: neighbors
 * do both of theirs, two of the first three make the one between them, the same with some of the old in it makes a true one, and opposites or a crowd make mud. Whatever would come out as
 * red, yellow or blue is a fake.
 */
export function mixed(of: Drop[]): Door {
  const on = BRIDGE.map((d) => of.includes(d))
  const many = on.filter(Boolean).length
  const plain = (d: Drop) => ALONE[d] ?? COLORS.find((c) => c.id === d)!
  /** The one between two others, without any of the old. */
  const made = (i: number) => (i % 2 ? plain(BRIDGE[i]) : FAKES[BRIDGE[i]])
  if (!many) return NONE
  if (many === 1) return plain(of[0])
  if (many === N) return COLORS.find((c) => c.id === 'gold')!
  if (on.some((o, i) => o && on[(i + N / 2) % N])) return MUD
  const mid = BRIDGE.findIndex((_, i) => on[(i + N - 1) % N] && on[(i + 1) % N])
  if (many === 2) return mid >= 0 ? made(mid) : PAIRS[on.findIndex((o, i) => o && on[(i + 1) % N])]
  if (many === 3 && !on[mid]) return MUD
  // some of the old in it makes it a true one, but for orange
  return BRIDGE[mid] === 'orange' ? made(mid) : mid % 2 ? COLORS.find((c) => c.id === BRIDGE[mid])! : made(mid)
}
