/** Whom one meets, each with a picture in public/film/who-<id>.webp. tone: what stands behind them. */
export type Who = { id: string; name: string; does: string; where: string; words: string; line: string; tone: string }
export const CAST: Who[] = [
  { id: 'tilda', name: 'Tilda', does: 'Your neighbor', where: 'Which house is hers she won’t say', words: 'She got a door to work for the government, saw what they wanted it for, and quit. The one that a person can carry she kept to herself.', line: 'You know what is wrong with your house? It is only on one planet.', tone: '#ffb52e' },
  { id: 'gus', name: 'Gus', does: 'Brings the mail', where: 'Your street, except Thursdays', words: 'Some letters arrive before they are sent. He blames the sorting machine.', line: 'There is a parcel for you. It is ticking, but politely.', tone: '#4b8fe0' },
  { id: 'mechanic', name: 'The mechanic', does: 'Fixes ships, disapproves of them', where: 'The Layover', words: 'Two arms for the wrench, two for the coffee, the rest for pointing at what you did wrong.', line: 'No ship has ever come back from the edge. Bad pilots.', tone: '#ff6f4a' },
  { id: 'keeper', name: 'The keeper', does: 'Runs the counter', where: 'The Lost and Found', words: 'Now and then something is handed in that nobody could have lost. It goes on a separate shelf.', line: 'Next.', tone: '#7fb8a2' },
  { id: 'cook', name: 'The cook', does: 'Soup', where: 'The Layover', words: 'Tall, green, and unwilling to discuss the menu.', line: 'We have soup, and we have what the soup was before.', tone: '#7ecb52' },
  { id: 'dolores', name: 'Dolores', does: 'Pours the last coffee', where: 'The Last Stop', words: 'Has the late shift next to a black hole, where time is slow. It is a long one.', line: 'Take your time, hon. There is a lot of it here.', tone: '#2fb8a8' },
  { id: 'dame', name: 'A dame of Umbra', does: 'Guards the gate', where: 'A sunspot', words: 'Full armor, on the sun. Nobody has dared to ask.', line: 'Mind the light.', tone: '#a8547e' },
  { id: 'wick', name: 'Wick', does: 'Nights', where: 'Umbra, at the lever', words: 'Turns the sun on in the morning, and off in the evening. The relief went for milk in 1741.', line: 'Do not lean on it.', tone: '#5468c4' },
  { id: 'waiter', name: 'Clatterbox', does: 'Head of Cutlery', where: 'The Last Stop', words: 'A small robot with a large title. Counts the spoons, out loud, for anybody who comes in. Nobody has asked yet.', line: 'I do not mind the end. I would like to have the spoons back first.', tone: '#e8485c' },
]
