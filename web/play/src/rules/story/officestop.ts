/** Head office (office.ts): what stands there, who is there, and what one does. In feet, in the frame of the castle; the rooms are in sites.ts. */
import { DEEP, GATE, SHEETS, TILDAS } from '../places/sites'
import type { Folk, Prop, Stop } from './stops'

/** The floor of the great hall. */
const LOW = 0.5
const GUARD: Folk['wears'] = { top: 'jacket', topColor: '#33476b', bottom: 'trousers', bottomColor: '#2f3440', shoes: '#2f3440', hat: 'cap', hatColor: '#33476b', eyewear: 'none', build: 'broad' }
const clerk = (topColor: string, more: Folk['wears'] = {}): Folk['wears'] => ({ top: 'shirt', topColor, bottom: 'trousers', bottomColor: '#4a4f5c', shoes: '#2f3440', hat: 'none', ...more })
const BEHIND: Record<(typeof SHEETS)[number]['id'], string> = {
  step: 'A step. It has been minded for so long that it is as good as new',
  touch: 'Another sheet. That one says PLEASE',
  large: 'Something large. It has a sheet of its own, and you leave it its dignity',
  larger: 'A ladder, and somebody’s lunch. The sandwich is from another century',
  back: 'A chair, and a note: BACK SOON. The chair has given up on it',
  paint: '',
}
/** Who sits at the other desks: where the desk is, and on which side of it they are. */
const desk = (id: string, name: string, x: number, z: number, side: 1 | -1, busy: 'type' | 'stamp', who: number, wears: Folk['wears'], ...lines: string[]): Folk => ({ id, name, x: x + (busy === 'type' ? 0.6 : 0), z: z + side * 2.7, y: DEEP, who, wears, busy, faces: side > 0 ? 0 : 180, lines })
export const CASTLE_STOP: Stop = {
  on: { mark: 'castle' }, quest: 'office', name: 'Washington: the red castle', say: 'Closed for renovation. Please go in',
  land: [-5.5, 128], look: [-5.5, 40], door: [22, 112, 0],
  props: [
    ...SHEETS.map(({ id, board, x, z }): Prop => ({ id, kind: 'spot', x: id === 'paint' ? x - 1 : x, z: z + (id === 'paint' ? 0 : z > 0 ? -3.4 : 3.4), y: LOW, name: `A sheet that says ${board}` })),
    { id: 'closet', kind: 'spot', x: 12, z: -5, y: DEEP, name: 'The door of the broom closet' },
    { id: 'ear', kind: 'spot', x: 12, z: 5.4, y: DEEP, name: 'Tilda, in your ear' },
    { id: 'glass', kind: 'spot', x: GATE.x + 3.6, z: GATE.z + 5, y: DEEP, name: 'A lump of blue glass' },
    { id: 'signs', kind: 'spot', x: GATE.x + 3.6, z: GATE.z - 5, y: DEEP, name: 'The signs around the ring' },
    { id: 'bell', kind: 'spot', x: GATE.x + 6, z: GATE.z + 10.5, y: DEEP, name: 'A bell with no address' },
    { id: 'cup', kind: 'spot', x: TILDAS[0] - 2.6, z: TILDAS[1] - 1.6, y: DEEP, name: 'A cup' },
    { id: 'plant', kind: 'spot', x: TILDAS[0] + 2.8, z: TILDAS[1] - 1.6, y: DEEP, name: 'A plant, dried out' },
    { id: 'reports', kind: 'spot', x: TILDAS[0], z: TILDAS[1] - 2.2, y: DEEP, name: 'Six years of reports' },
  ],
  folk: [
    { id: 'painter', name: 'Somebody with a brush', x: -30, z: 4, y: LOW, who: 62, wears: { top: 'coat', topColor: '#f1ead6', bottom: 'trousers', bottomColor: '#f1ead6', hat: 'cap', hatColor: '#f1ead6' }, lines: ['We are nearly done. We were nearly done when I started, and my father was nearly done before me.', 'I only do the signs. Nobody has ever asked me for a wall.'] },
    { id: 'guard', name: 'The guard with the cough', x: 24, z: -9, y: DEEP, who: 47, wears: GUARD, way: [[24, -9], [50, -9]], pace: 3.4, lines: ['Ahem. Excuse me. It’s the dust. They’ve been renovating.', 'I look at everybody twice. It’s the same twice, mostly.'] },
    { id: 'openings', name: 'Somebody from Openings', x: -14, z: -22, y: DEEP, who: 15, wears: clerk('#c9784a', { cut: 'bun' }), lines: ['We open it. Nine to five, and until noon on Fridays.'] },
    { id: 'glassworks', name: 'Somebody from Glass', x: -33, z: 3.6, y: DEEP, who: 29, wears: clerk('#5b8fa8', { cut: 'short', eyewear: 'big' }), lines: ['It is the glass that does it. We polish it. I’m told that helps.'] },
    { id: 'stones', name: 'Somebody from Stones', x: -52, z: -22, y: DEEP, who: 73, wears: clerk('#7a8a5c', { cut: 'curls', hair: '#c9c2b4' }), lines: ['We dust the ring. Clockwise. Somebody tried the other way once, and there was a meeting.'] },
    desk('typist', 'Somebody who is very busy', -14, 0, 1, 'type', 88, clerk('#a86a8a', { cut: 'long' }), 'I’m finding out how it works. I’m on page four thousand. So far it is a list of people to ask.'),
    desk('meetings', 'Somebody from Meetings', -52, 0, 1, 'type', 12, clerk('#d9a441', { cut: 'bun', eyewear: 'cat' }), 'There is a meeting at three. It is about the one at two.', 'We had to meet about what to call this department. It was close.'),
    desk('answers', 'Somebody who types the answers', -33, 10.6, 1, 'type', 34, clerk('#6f8f6a', { cut: 'short' }), '“Thank you for your question.” I do forty of those before lunch.', 'The questions come by tube. Nobody has ever found out where one takes them out.'),
    desk('sticky', 'Somebody with a broken key', -14, 10.6, 1, 'type', 55, clerk('#c9542f', { cut: 'curls' }), 'One of my keys sticks. I type around it. You would b surpris d.'),
    desk('minutes', 'Somebody with a long report', -52, 10.6, 1, 'type', 66, clerk('#8a7ab0', { cut: 'long', eyewear: 'big' }), 'This is the report on why there was no report.', 'They want it by Friday. They have wanted it by Friday since spring.'),
    desk('found', 'Somebody from Lost Property', -33, -18.5, -1, 'stamp', 9, clerk('#5b8fa8', { cut: 'short', hair: '#c9c2b4' }), 'Somebody lost one sock. Only one! We have a theory, and it is a very large theory.', 'We had a whole portal gun in here once. On paper.'),
    desk('read', 'Somebody with a stamp that says READ', -52, -29, -1, 'stamp', 23, clerk('#b3322a', { cut: 'bun' }), 'I don’t read them. I do READ.', 'Six years of them came in on one day. I had to buy ink.'),
    desk('urgent', 'Somebody with a stamp that says URGENT', -33, -29, -1, 'stamp', 77, clerk('#4f7f8f', { cut: 'curls' }), 'These have all been urgent since 1951. I do them again when it wears off.'),
    desk('okay', 'Somebody with a stamp that says OK', -14, -29, -1, 'stamp', 44, clerk('#a9884a', { cut: 'short', eyewear: 'half' }), 'Mine only says OK. It took them eleven years to agree on that.'),
    { id: 'head', name: 'The head of head office', x: -98, z: 9, y: DEEP, who: 51, wears: { top: 'jacket', topColor: '#39415a', bottom: 'trousers', bottomColor: '#39415a', shoes: '#2f3440', hat: 'none', hair: '#c9c2b4', cut: 'short', eyewear: 'half', frame: '#d9a441' }, lines: ['We built it ourselves, you know. In 1951. It was in the ground at the time.', 'If you have come about the draft: that is the gate. It has always done that.'] },
  ],
  tasks: {
    'visit:castle': { do: 'arrive' },
    'office:paint': { do: 'pick', of: SHEETS.map((s) => s.id), right: 'paint', hint: 'E to look behind it', wrong: 'Dust', tell: BEHIND },
    'office:past': { do: 'sneak', at: 'closet', past: 'guard', sees: 46, hint: 'E to slip along to it', caught: '“Ahem,” says the guard. “Visitors are on Thursdays.” Wait until the cough has gone by' },
    'office:closet': { do: 'reach', spot: [12, 3.4], y: DEEP, within: 4, hint: 'Into the closet' },
    'office:sorry': {
      do: 'talk', to: 'ear', quiet: true,
      lines: ['The camera. Yes.', 'I knew about it. I knew about it yesterday.', 'I thought that you’d say no.'],
      options: ['I might have', 'You could have asked', 'Say nothing'],
      replies: [
        'I know. That’s why I should have told you. I’ve done that before. Sent somebody through without telling them everything. I said I’d never do it again, and it took me until lunch. From now on I’ll ask. All right?',
        'I could have. I’ve done that before. Sent somebody through without telling them everything. I said I’d never do it again, and it took me until lunch. From now on I’ll ask. All right?',
        'You’re right. I’ve done that before. Sent somebody through without telling them everything. I said I’d never do it again, and it took me until lunch. From now on I’ll ask. You can still say no.',
      ],
    },
    'office:ask': {
      do: 'ask', hint: 'E to ask how the gate works',
      of: [
        { at: 'openings', who: 'Somebody from Openings', lines: ['How it works? We only open it. At nine, with a key. It was open already, but we have the key.', 'You want Glass. They know. We’ve always said so.'], options: ['Has Glass told you that?', 'So you don’t know', 'Can I have the key?'], right: 0, yes: '“No,” they say, slowly. “We told them.” They write that down, and look at it', no: '“We have a form for that,” they say, and give you one. It is for umbrellas' },
        { at: 'glassworks', who: 'Somebody from Glass', lines: ['The blue bit? We polish it. What it does in there is the ring’s business.', 'Ask Stones. They have diagrams.'], options: ['Is it broken?', 'Who made the glass?', 'Have you seen the diagrams?'], right: 2, yes: '“I’ve seen the folder,” they say. “It is a very thick folder.” They have stopped polishing', no: '“That would be Stones,” they say. They say it the way one says good night' },
        { at: 'stones', who: 'Somebody from Stones', lines: ['We have diagrams of the whole ring. Every stone has a number.', 'How it goes from here to there is another matter. That happens when it opens. So that would be Openings.'], options: ['What are the diagrams of?', 'I’ve just been to Openings', 'Nice numbers'], right: 1, yes: '“And they sent you to Glass.” “And Glass sent me here.” It gets quiet at four desks around you. Somebody puts down a pencil', no: '“Thank you,” they say. “We’re on our third set”' },
      ],
    },
    'office:gate': { do: 'touch', of: ['glass', 'signs', 'bell'], hint: 'E to look at it', sound: 'click', tell: {
      glass: ['One lump, as big as a loaf, and nobody has ever broken it. Tilda’s is half of one just like it. It hums the same note as the grip of your gun.'],
      signs: ['They go all the way around: very small, very even, and worn smooth in the places where a hand would go. Under them, on a brass plate: BUILT HERE, 1951. The plate is held by one screw.'],
      bell: ['A bell, the kind that hangs next to a front door. There is a place for a name under it, and the name is empty. Nobody here has ever rung it. They have filed that under Noise.'],
    } },
    'office:desk': { do: 'touch', of: ['cup', 'plant', 'reports'], hint: 'E to look at it', sound: 'click', tell: {
      cup: ['It says WORLD’S OKAYEST ENGINEER. There is a ring of tea in it from the day somebody didn’t come back for it.'],
      plant: ['It has dried out, politely, facing the door.'],
      reports: ['Six years of them, one for every week. They are about different things: a crate, a door in a field, a phone call. The last line is always the same.', 'You should not use it for that.', 'On every one is a stamp that says READ. The ink is newer than the paper.'],
    } },
    'office:signs': {
      do: 'talk', to: 'head', lines: ['The signs? Not our department.', 'We have looked into which department it would be. That was not our department, either.'],
      options: ['It says so on your own gate', 'You said that you built it', 'Has anybody ever seen them somewhere else?'],
      replies: [
        'It does, yes. We think of it as a pattern. But there was somebody, years ago, who saw the same kind on a slip of paper. Across the lawn, at the Archives. Behind the Declaration of Independence. Nobody followed it up. It was a Friday.',
        'We did build it. We built it out of a hole. But there was somebody, years ago, who saw the same kind of signs on a slip of paper. Across the lawn, at the Archives. Behind the Declaration of Independence. Nobody followed it up. It was a Friday.',
        'Now that is a good question, and I was hoping nobody would ask it. Once. On a slip of paper, across the lawn, at the Archives. Behind the Declaration of Independence. Nobody followed it up. It was a Friday.',
      ],
    },
  },
}
