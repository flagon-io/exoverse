/** The stop at the launch site: who is there, and what they say. Where everything stands, and how the flight goes, is in launch.ts. */
import { FLAT, HIGH, RAIL, TOP, WHITE } from '../space/launch'
import type { Folk, Stop } from './stops'

const F = FLAT + 0.1
const CREW: Folk['wears'] = { top: 'jacket', topColor: '#f6f2e8', bottom: 'trousers', bottomColor: '#f6f2e8', shoes: '#f4f1e8', hat: 'cap', hatColor: '#ff8f45' }
const YARDS: Folk['wears'] = { top: 'jacket', topColor: '#ff8f45', bottom: 'trousers', bottomColor: '#33476b', shoes: '#8a5a3c', hat: 'helmet', hatColor: '#f6f2e8' }
export const PAD: Stop = {
  on: { mark: 'launchpad' }, quest: 'launch', name: 'Florida: the Altitude Administration', say: 'A seat that is on nobody’s list',
  land: [-26, 6868], look: [-1100, 0], door: [22, 6838, 0],
  later: { after: 'pad:see', land: [-17, 588], look: [-10, 300], door: [-38, 566, 0] },
  props: [{ id: 'swipe', kind: 'swipe', x: -8.4, z: 490.2, y: F, name: 'A lock that wants to see a badge' }],
  folk: [
    { id: 'caller', name: 'Somebody with a microphone', x: -16, z: 6804, y: FLAT, who: 61, wears: { ...CREW, hat: 'none' }, lines: ['That is the freighter, on the left. Oranges, soup and a birthday cake for the station. Nobody is in it, so nobody is nervous.', 'You will see it long before you hear it. It is a mile and a quarter away, and sound takes its time.', 'And the large one, straight ahead, is for the moon. Four people and a crate. The bus over there goes to it, if you have a badge.'] },
    { id: 'coffee', name: 'Somebody who sells coffee', x: 56.4, z: 6826, y: FLAT, who: 23, wears: { hat: 'none', topColor: '#ff8f45' }, lines: ['Hold on to the cup when it goes. The table does not.', 'Eleven years I have been selling coffee here, and I have never seen one go up. That is when they all want coffee.'] },
    { id: 'fan', name: 'Somebody with binoculars', x: 9, z: 6806, y: FLAT, who: 47, lines: ['I have seen every one of them since I was six. I still cry. Don’t look.', 'The crate? It is on every flight. It says OFFICE on it. They have an office up there, I suppose.'] },
    { id: 'child', name: 'Somebody very small', x: 4.6, z: 6809, y: FLAT, who: 12, wears: { tall: 4.3, beard: 'none', hat: 'helmet', hatColor: '#dfe3e6' }, lines: ['When it goes it makes a noise, but the noise is late.', 'I am going too. Not today. I have school.'] },
    { id: 'doorman', name: 'Somebody who holds the door', x: -53, z: 487, y: FLAT, who: 34, wears: YARDS, lines: ['Badge? No? Then it is the front, like everybody.', 'Those boxes have been lying there since breakfast. Everybody walks past them. If somebody came with one of them I would kiss them.'] },
    { id: 'desk', name: 'Somebody at the front desk', x: 10, z: 497.4, y: F, who: 55, wears: { top: 'jacket', topColor: '#2f7f8a', hat: 'none', eyewear: 'half' }, lines: ['Welcome to the Altitude Administration. We go up.', 'Sign here. And here. That one is for the coffee.'] },
    { id: 'late', name: 'Somebody who is late', x: -38, z: 480, y: F, who: 8, wears: CREW, way: [[-38, 480], [38, 480], [38, 477.6], [-38, 477.6]], pace: 6, lines: ['Can’t stop. I left the checklist somewhere, and it is not on the checklist.', 'Suits are through there. Somebody will know what to do with you. Somebody always does.'] },
    { id: 'tailor', name: 'The tailor', x: -25, z: 457, y: F, who: 71, wears: { ...CREW, hat: 'none', eyewear: 'half', hair: '#c9c2b4' }, lines: ['You are the spare? There is always a spare. Nobody has ever told me whose.', 'Take the one that fits. The rest of them belong to people, and people are funny about it.', 'Move your arms. Now sneeze. If you can sneeze in it, it fits.'] },
    { id: 'hose', name: 'Somebody with a very long list', x: 26, z: 92, y: TOP, who: 19, wears: YARDS, way: [[26, 92], [86, 92], [86, 40], [40, 60]], pace: 3, lines: ['Three thousand one hundred and four things to check. This is number nine. It is: does it have a rocket. Yes.', 'The white stuff that runs down it is only fog. It is so cold in there that the air gives up.'] },
    { id: 'wrench', name: 'Somebody with one screw left', x: -24, z: 58, y: TOP, who: 66, wears: YARDS, lines: ['I have one screw left over. I am not going to say anything about it. I am only going to stand here.', 'The lift is over there. It takes half a minute. Nobody talks in it.'] },
    { id: 'closer', name: 'The one who shuts the hatch', x: -19, z: 6.4, y: HIGH, who: 29, wears: CREW, lines: ['Mind your head, mind your feet, and please don’t touch anything red. Or green.', 'I am the last face they see down here. So I comb my hair.', 'The spare goes next to the crate. In you get. It takes a while to find one’s legs.'] },
  ],
  tasks: {
    'pad:see': { do: 'own', spot: [-6, 6806], y: FLAT },
    'pad:badge': { do: 'touch', of: ['swipe'], hint: 'E to hold up the badge, with a thumb on the photo', sound: 'chime', tell: { swipe: ['It thinks about it. It has never seen a thumb with a tin foil hat on.', 'Then it says: WELCOME BACK, T. IT HAS BEEN 13,875 DAYS.'] } },
    'pad:carry': { do: 'own', spot: [-66, 508], y: FLAT },
    'pad:ask': { do: 'talk', to: 'desk', lines: ['Good morning! Are you on the list?'], options: ['I am on the list.', 'Excuse me, where is the restroom?', 'I am here about the crate.'], right: 1, replies: ['They read the list to you. It has four names on it, and they know all four, and one of them is their cousin.', '“Oh, you poor thing. Through there, down the corridor. If you end up in the suits you have gone too far.” The door opens.', '“Everybody is here about the crate,” they say. “And then nobody is.” They go on looking at you.'] },
    'pad:suit': { do: 'pick', of: RAIL.x.map((_, i) => `suit${i}`), right: 'suit2', hint: 'E to try it on', wrong: '', tell: {
      suit0: 'It says ODD. The sleeves go on for a while after you have stopped', suit1: 'It says PIP. You get one arm in, and need help to get it out again', suit3: 'It says BIG SAL. You could bring a friend', suit4: 'It says SLIM. It shuts, as long as nobody breathes',
    } },
    'pad:lift': { do: 'reach', spot: [(WHITE.x0 + WHITE.x1) / 2, 3], y: HIGH, within: 5, hint: '' },
    'pad:seat': { do: 'own', spot: [WHITE.x1 - 0.4, 3], y: HIGH },
    // the ride tells these. Whoever got up in the middle of it finds the seat where it was
    ...Object.fromEntries(['ride:go', 'ride:stage', 'ride:switch', 'ride:window'].map((on) => [on, { do: 'own' as const, spot: [WHITE.x1 - 0.4, 3] as [number, number], y: HIGH }])),
  },
}
PAD.props.push(...RAIL.x.map((x, i) => ({ id: `suit${i}`, kind: 'spot' as const, x, z: RAIL.z + 0.6, y: F, name: 'A suit, on a hanger' })))
