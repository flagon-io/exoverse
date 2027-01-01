/**
 * Who tells which comic, and from when on. Somebody who was there tells it in chapters: talking to them brings the next one, once the
 * story is far enough along for it. The server counts it, by the same rule. A chapter is handed out by content/comics/<issue>/issue.json,
 * which asks for `who/<id>`, so nobody stands in here before their comic is drawn.
 */
export type Teller = { /** As in content/lore/who. */ id: string; /** What they are called where they stand. */ name: string; /** The comic, as the player is told of it. */ comic: string; chapters: { /** The quest that has to be behind one. */ after: string; /** How they begin. */ says: string }[] }
export const TELLERS: Teller[] = [
  { id: 'fourth-car', name: 'Fourth Car', comic: 'Scenery', chapters: [
    { after: 'sisters', says: 'You came on foot, the last bit. I once knew somebody who did that. He held a gate open for me. I didn’t have one for him' },
    { after: 'pillars', says: 'You are back. Then you may as well hear about Middling. They had laid a place for each of us' },
    { after: 'shell', says: 'I had stopped. Between two floors. I will tell you what he said, and what I did with nine hours' },
  ] },
  { id: 'moreth', name: 'Sill Vane', comic: 'Nine Lamps, Out', chapters: [
    { after: 'shell', says: 'Mind the board. It is his move, and it has been for a while. You have carried a shell, so you will know what is quiet. This is the log' },
    { after: 'slow', says: 'I had stopped at the candle. Everybody does. Hold the cloth, and I will read you the rest' },
  ] },
  { id: 'orlind', name: 'Orlind', comic: 'The Last Portal', chapters: [
    { after: 'door', says: 'You opened one, and then you walked. Nobody does that. I knew one who did. Sit down. Not on that chair' },
    { after: 'edge', says: 'You have been to the edge. Then you are on the list, and I may tell you what it is for. It begins at six o’clock' },
  ] },
  { id: 'number-one', name: 'Number One', comic: 'Directions', chapters: [
    { after: 'downstairs', says: 'You have been down, and you are back. Then you look like somebody who asks the way. I asked, once. I had been told to be done by noon. Sit' },
    { after: 'door', says: 'You have made one of your own, and you still say where you are going. I didn’t. I will tell you the rest' },
  ] },
  { id: 'merrit', name: 'Merrit', comic: 'The Last Portal', chapters: [{ after: 'edge', says: 'Mind the bees. You have heard about the one with the wheel, then. We have one about him, too. We tell it when it snows' }] },
  { id: 'dolores', name: 'Dolores', comic: 'Table Four', chapters: [{ after: 'downstairs', says: 'You have been down there, hon. I can tell by the shoes. Sit. I will tell you about table four' }] },
]
export const tellerOf = (name: string) => TELLERS.find((t) => t.name === name)
/** The chapters by what one learns from it, as the server has them. */
export const TOLD: Record<string, string[]> = Object.fromEntries(TELLERS.map((t) => [`who/${t.id}`, t.chapters.map((c) => c.after)]))
