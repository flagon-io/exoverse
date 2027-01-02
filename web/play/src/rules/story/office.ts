/**
 * Head office: what one does there. It is the second half of the episode that begins in the capital, and the first time that Tilda doesn't tell
 * somebody everything. Where things stand is in officestop.ts, the rooms are in rules/places/sites.ts. See docs/progression.md.
 */
import type { Quest } from './story'

export const OFFICE: Quest = { id: 'office', chapter: 'The good buildings', name: 'Head office', after: ['capital'],
  say: 'The capital doesn’t know what the signs say. Head office has to. It is in the red castle on the Mall in Washington, which has been closed for renovation for as long as anybody can remember.',
  hello: ['Washington. Of course they send you to Washington. I worked there for six years. It’s the red one with nine towers, and no two alike. They couldn’t agree.', 'I can’t go in, my picture hangs by the door. But I can come along. Here, put this in your ear. It was a hearing aid. Now it’s a hearing aid with me in it.', 'I know every step of that building, and I’ll tell you each one in time. What they say about the signs, I don’t know. That’s why you’re going.'],
  steps: [
    { say: 'Take the tour from any blue door, to the red castle in Washington', on: ['visit:castle'], then: 'CLOSED FOR RENOVATION, says the sign. The sign has been renovated twice' },
    { say: 'Something in the great hall goes down. Look behind the dust sheets', on: ['office:paint'], then: 'The paint is dry. It has been dry since 1951. Behind it is a lift' },
    { say: 'Take the lift down. The broom closet is halfway along the corridor: get to its door while the guard looks the other way', on: ['office:past'], then: '“Third tile from the left, it squeaks. Wait for the cough,” says Tilda in your ear. Over your head something goes click. “And duck,” says Tilda' },
    { say: 'Into the broom closet, quick', on: ['office:closet'], then: 'You stand between two mops, with your heart going. The guard walks by, and stops, and walks on' },
    { say: 'There was a camera. Ask Tilda about it', on: ['office:sorry'], then: 'Nobody feels very good about it. You go on' },
    { say: 'A whole floor is hard at work down here. Ask around how the gate works: three departments should do', on: ['office:ask'], many: 3, then: 'Openings asks Glass, Glass asks Stones, and Stones asks Openings. It has been a very good system. At the end of the floor, a door gives up' },
    { say: 'The gate is in the cellar. Look at the glass, the signs and the bell', on: ['office:gate'], many: 3, then: 'They say that they built it. It has mud in it' },
    { say: 'Somebody has put a sheet over a desk in the corner. Look at what is under it', on: ['office:desk'], many: 3, then: 'It is quiet in your ear. “Is the plant dead?” says Tilda. You say that it is resting' },
    { say: 'Ask the head of head office what the signs say', on: ['office:signs'], then: 'That is all they know. It is across the lawn: a slip of paper, behind the most famous letter in the country' },
  ], pays: { cash: 100 } }
