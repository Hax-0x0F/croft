// The session of the backups demo, all made up. The account menu switches it, and so does the event `demo-session`, which
// the screen test sends: 'warn', 'minute', 'under', 'end', 'end-provider' and 'end-refused', where "Klon" has refused the
// account. The password `zle` is wrong. "To nie ja" leads to the sign-in screen, where whoever signs in is Marek Wrona,
// unless they give the e-mail of Anna. "Użyj innego konta" of the made-up provider "Klon" gives Marek Wrona too.
import { Leaf } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { Session, SignInAgain } from '../src'
import { YOU } from './backups'
import { NOW } from './shared'

const ANNA = { id: 'anna', name: YOU, note: 'anna@example.com' }
const MAREK = { id: 'marek', name: 'Marek Wrona', note: 'marek@example.com' }
/** How long before the end the warning comes: as usual, two seconds before the last minute, and within it. */
const LEFT = { warn: 300_000, minute: 62_000, under: 45_000 }
type Mode = 'on' | 'end' | 'end-provider'
type Asked = keyof typeof LEFT | Mode

export function useDemoSession(lost: boolean) {
  const [user, setUser] = useState(ANNA)
  const [mode, setMode] = useState<Mode | 'warn'>('on')
  const [warning, setWarning] = useState({ since: 0, left: LEFT.warn })
  const [busy, setBusy] = useState<'stay' | 'enter'>()
  const [problem, setProblem] = useState<'refused' | 'unreachable'>()
  const change = (next: Asked) => {
    setProblem(undefined)
    setBusy(undefined)
    if (next === 'warn' || next === 'minute' || next === 'under') { setWarning({ since: Date.now(), left: LEFT[next] }); setMode('warn') }
    else setMode(next)
  }
  useEffect(() => {
    const hear = (e: Event) => {
      const { detail } = e as CustomEvent<Asked | 'end-refused'>
      change(detail === 'end-refused' ? 'end-provider' : detail)
      if (detail === 'end-refused') setProblem('refused')
    }
    addEventListener('demo-session', hear)
    return () => removeEventListener('demo-session', hear)
  }, [])
  useEffect(() => {
    if (mode !== 'warn') return
    const timer = setTimeout(() => change('end'), warning.left)
    return () => clearTimeout(timer)
  }, [mode, warning])
  const later = (what: typeof busy, then: () => void) => {
    setBusy(what)
    setProblem(undefined)
    setTimeout(() => { setBusy(undefined); then() }, 900)
  }
  // The provider can give another account than the one asked for, and the library then starts the panel anew.
  const enter = (who: typeof ANNA) => later('enter', () => { setMode('on'); setUser(who) })
  const refuse = (why: 'refused' | 'unreachable') => later('enter', () => setProblem(why))
  // The sign-in screen has an address of its own here, so the panel goes there. The session stays ended until somebody
  // has signed in, so Back shows the box again.
  const way = (door: string): Pick<SignInAgain, 'busy' | 'problem' | 'onNotMe'> => ({ busy: busy === 'enter', problem, onNotMe: () => location.assign(door) })
  const session: Session = mode === 'end' ? {
    user, ended: {
      ...way('#/sign-in'),
      onSubmit: (password) => (lost ? refuse('unreachable') : password === 'zle' ? refuse('refused') : enter(user)),
      onPasskey: () => enter(user),
    },
  } : mode === 'end-provider' ? {
    user, ended: {
      ...way('#/sign-in/provider'),
      provider: { name: 'Klon', icon: <Leaf size={16} aria-hidden />, ask: 'Anna Lis', onPress: ({ other }) => (lost ? refuse('unreachable') : enter(other ? (user === ANNA ? MAREK : ANNA) : user)) },
    },
  } : mode === 'warn' ? {
    user, ends: new Date(NOW.getTime() + warning.left), staying: busy === 'stay', onStay: () => later('stay', () => setMode('on')),
  } : { user }
  /** The clock of the demo stands still. While the warning is up it goes, so that the count goes down. */
  const now = () => (mode === 'warn' ? new Date(NOW.getTime() + Date.now() - warning.since) : NOW)
  /** Somebody signed in on the sign-in screen. After a session that had ended they are who they say, or Marek. */
  const arrive = (mail?: string) => {
    if (mode !== 'end' && mode !== 'end-provider') return
    setUser(mail === ANNA.note ? ANNA : MAREK)
    change('on')
  }
  const switches = [
    { label: 'Udaj: sesja zaraz się skończy', onPress: () => change('warn') },
    { label: 'Udaj: została niecała minuta sesji', onPress: () => change('under') },
    { label: 'Udaj: sesja się skończyła', onPress: () => change('end') },
    { label: 'Udaj: koniec sesji, konto Klon', onPress: () => change('end-provider') },
  ]
  return { user, session, now, switches, arrive }
}
