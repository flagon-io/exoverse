import Link from 'next/link'
import { settings, SOURCE } from '@/lib/site'
import { shared } from '@/lib/share'
import Paper, { Points } from '@/ui/Paper'

export const metadata = shared('/takedown', 'card', 'A small patched-up spaceship passes the rings of Saturn', 'Take it down', 'A model or a home in the game is offensive, or is yours and nobody asked you? How to get it taken down.')

export default async function Takedown() {
  const { contact } = await settings()
  const write = contact ? <a href={`mailto:${contact}?subject=${encodeURIComponent('Take it down')}`}>{contact}</a> : <a href={`${SOURCE}/issues`}>us on GitHub</a>
  return (
    <Paper at="/takedown" title="Take it down" short={[
      'Players bring homes and models of buildings. Some of them shouldn’t be here.',
      'Anybody can ask us to take one down. You need no account.',
      <>Write to {write}, and say what it is and where.</>,
    ]} parts={[
      ['What we take down', <Points key="a" all={[
        <><b>What was taken from somebody:</b> a model, a drawing or a name that whoever brought it had no right to use, or that is here against its license, for example without its author.</>,
        <><b>What is offensive:</b> hateful, sexual or cruel, or made to hurt somebody. The <Link href="/rules">house rules</Link> say what that is.</>,
        <><b>What gives somebody away:</b> your real home, brought by somebody who doesn’t live there, or anything that says who lives where.</>,
        <><b>What is against the law.</b></>,
      ]} />],
      ['What to write', <Points key="a" all={[
        'What it is and where: the name of the home or building, the town, the player who brought it, or a picture of the screen.',
        'What is wrong with it.',
        'How we reach you.',
      ]} />],
      ['If it is your work', <p key="a">Then we also need, as the law on copyright in the US (the DMCA) asks for it:</p>, <Points key="b" all={[
        'Your name, or that of whoever you write for, and that you may write for them. Your full name at the end counts as your signature.',
        'Which work of yours it is, best with a link to it.',
        'That you believe in good faith that nobody allowed this use: not you, not somebody for you, and not the law.',
        'That what you write is correct, and, under penalty of perjury, that the work is yours or that you act for whoever it belongs to.',
      ]} />, 'If all you want is your name on it, say so. That is quickly put right.'],
      ['What happens then', <Points key="a" all={[
        'A person reads it. What is dangerous or plainly wrong goes at once.',
        'Whoever brought it is told that it is gone, and why. We don’t tell them who you are, unless it is about your rights and they object: then the law wants them to know.',
        'The same file can’t be brought again.',
        'Whoever keeps bringing what isn’t theirs is shut out for good.',
      ]} />],
      ['If it was yours, and we took it down', <p key="a">Write to {write}. Say what it was, and why you may use it: that you made it, or the license. If somebody claimed a copyright, we need your name and address, your signature, that you believe under penalty of perjury that it went by mistake, and that you accept the federal court where you live, or that of Flagon, Inc. if you live outside the US. We pass it on to them. If they don’t go to court within 14 business days, it can come back.</p>],
      ['Buildings, maps and other servers', <p key="a">Most buildings are drawn by the game from open maps: <Link href="/credits">Credits</Link> says which. This page is for the official server. Somebody else’s server has rules of its own, so ask whoever runs it.</p>],
    ]} />
  )
}
