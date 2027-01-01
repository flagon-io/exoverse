import { shared } from '@/lib/share'
import { SOURCE } from '@/lib/site'
import Paper, { Points } from '@/ui/Paper'

export const metadata = shared('/security', 'card', 'A small patched-up spaceship passes the rings of Saturn', 'Security', 'Found a hole? How to tell us, and what we do to have few of them.')

export default function Security() {
  return (
    <Paper at="/security" title="Security" short={[
      <>Found a way to somebody’s account, home or place? <a key="a" href={`${SOURCE}/security/advisories/new`}>Report it privately on GitHub.</a></>,
      'Please don’t open an issue about it, and don’t show others before it is fixed.',
      'Whoever looks in good faith has nothing to fear from us.',
    ]} parts={[
      ['How to tell us', <p key="a">Use <a href={`${SOURCE}/security/advisories/new`}>Report a vulnerability</a> on GitHub. Only you and we can read it. Say what you did, what happened, and which version. We answer as soon as we can, tell you what we make of it, and name you when it is fixed, if you like. We are a small team, and there is no money for it.</p>],
      ['What is fine, and what isn’t', <Points key="a" all={[
        <>Best try it on <a key="h" href="/host">a server of your own.</a> It is the same program, and nobody else is on it.</>,
        'On ours use only accounts of your own. If you come across somebody else’s data, stop there, keep nothing, and tell us.',
        'No flooding, no tricking people, no trying to get into the services that we use.',
        'If you keep to that, we see it as help, and won’t take you to court for it.',
      ]} />],
      ['What we do', <Points key="a" all={[
        'All of the source is open, so you can check every word of this.',
        'Passwords are kept as argon2id hashes. Of cookies, links and keys for apps we only keep a hash, too.',
        'Everything travels over https, and the cookie can’t be read by any script.',
        'The pages of the game run no script but our own.',
        'Whoever tries passwords is slowed down. A new password signs out every other browser.',
        'The server decides what is yours, and never takes the browser’s word for it.',
        'What admins do is written into a log that can only grow. Logs and statistics have no names, addresses or places in them.',
      ]} />],
      ['What you can do', <Points key="a" all={['Use a password that you have nowhere else.', 'Look at Account now and then: it lists every browser and app that is signed in, and signs any of them out.', 'Look at the server above the sign-in before you type. Ours has a mark, and its address is play.exoverse.io.']} />],
    ]} />
  )
}
