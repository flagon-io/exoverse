import Link from 'next/link'
import { shared } from '@/lib/share'
import Paper, { Points } from '@/ui/Paper'

export const metadata = shared('/rules', 'card', 'A small patched-up spaceship passes the rings of Saturn', 'House rules', 'How to be a good neighbor on the official server.')

export default function Rules() {
  return (
    <Paper at="/rules" title="House rules" short={['Be somebody you would like to have next door.', 'Never say where somebody really lives.', 'If somebody asks you to stop, stop.']} parts={[
      ['What we don’t want', <Points key="a" all={[
        <><b>Telling on people.</b> Never give away a real name, address, picture, or where somebody’s home stands. This is a game on the real earth, so this one comes first.</>,
        <><b>Hate.</b> Nothing against people for who they are, where they come from, what they believe, whom they love, or what they can’t do.</>,
        <><b>Going after somebody.</b> No threats, no following somebody around, and no calling others to join in.</>,
        <><b>Anything sexual about children.</b> We report it to the authorities.</>,
        <><b>Things that don’t belong here.</b> Nothing sexual or cruel in homes, names or chat. Children see it.</>,
        <><b>Bringing what isn’t yours.</b> A model or a home needs the name of whoever made it, and a license or their word that you may use it.</>,
        <><b>Pretending</b> to be somebody else, or an admin. Names that could be taken for one don’t work here, and trying anyway gets you shut out.</>,
        <><b>Nagging.</b> No ads, no spam, no begging for passwords.</>,
        <><b>Cheating</b> that spoils it for others. If you find a hole, <Link key="s" href="/security">tell us</Link>, and we are grateful.</>,
      ]} />],
      ['How to tell an admin', <>In the chat an admin’s name stands in a gold frame with <b>Admin</b> on it, and the name over their head is on gold. The server puts it there, and nobody else can. <b>No gold, no admin,</b> whatever they call themselves or say. An admin never asks for your password, a code from a letter, or money. If somebody does, report them.</>],
      ['What you can do about somebody', 'Block them: then neither of you hears or sees the other in chat, and they aren’t told. Or report them, and the last things they said to you go along. Somebody reads every report. If it is about somebody’s safety, call the police first.'],
      ['A model or a home that shouldn’t be here', <>Offensive, or taken from somebody? <Link href="/takedown">Ask us to take it down.</Link> You need no account for that.</>],
      ['What we do', 'Depending on what it was: a word, a while outside, or outside for good. Whoever is shut out is told why. If you think that we got it wrong, write to us, and somebody else looks at it where that is possible.'],
      ['On other servers', 'Whoever runs one makes the rules there. These are free to copy.'],
    ]} />
  )
}
