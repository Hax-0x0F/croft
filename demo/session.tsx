// The session of the backups demo, all made up. The account menu switches it, and so does the event `demo-session`, which
// the screen test sends: 'warn', 'end', 'end-provider' and
// 'end-refused', where "Klon" has refused the account. The password `zle` is wrong. Another person is Marek Wrona:
// "To nie ja" and any other e-mail, or another account of the made-up provider "Klon".
import { Leaf } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { Session, SignInAgain } from '../src'
import { YOU } from './backups'
import { NOW } from './shared'

const ANNA = { id: 'anna', name: YOU, note: 'anna@example.com' }
const MAREK = { id: 'marek', name: 'Marek Wrona', note: 'marek@example.com' }
/** How long the warning stands before the end. */
const WARNED = 300_000

export function useDemoSession(lost: boolean) {
  const [user, setUser] = useState(ANNA)
  const [mode, setMode] = useState<'on' | 'warn' | 'end' | 'end-provider'>('on')
  const [warned, setWarned] = useState(0)
  const [busy, setBusy] = useState<'stay' | 'enter'>()
  const [problem, setProblem] = useState<'refused' | 'unreachable'>()
  const change = (next: typeof mode) => { setProblem(undefined); setBusy(undefined); setWarned(Date.now()); setMode(next) }
  useEffect(() => {
    const hear = (e: Event) => {
      const { detail } = e as CustomEvent<typeof mode | 'end-refused'>
      change(detail === 'end-refused' ? 'end-provider' : detail)
      if (detail === 'end-refused') setProblem('refused')
    }
    addEventListener('demo-session', hear)
    return () => removeEventListener('demo-session', hear)
  }, [])
  useEffect(() => {
    if (mode !== 'warn') return
    const timer = setTimeout(() => change('end'), WARNED)
    return () => clearTimeout(timer)
  }, [mode, warned])
  const later = (what: typeof busy, then: () => void) => {
    setBusy(what)
    setProblem(undefined)
    setTimeout(() => { setBusy(undefined); then() }, 900)
  }
  // Another person stays on the same screen, which the library starts anew. An app may also lead them elsewhere.
  const enter = (who: typeof ANNA) => later('enter', () => { setMode('on'); setUser(who) })
  const refuse = (why: 'refused' | 'unreachable') => later('enter', () => setProblem(why))
  const way: Pick<SignInAgain, 'busy' | 'problem'> = { busy: busy === 'enter', problem }
  const session: Session = mode === 'end' ? {
    user, ended: {
      ...way,
      onSubmit: (password, other) => (lost ? refuse('unreachable') : password === 'zle' ? refuse('refused') : enter(other === undefined || other === user.note ? user : other === ANNA.note ? ANNA : MAREK)),
      onPasskey: (other) => enter(other ? (user === ANNA ? MAREK : ANNA) : user),
    },
  } : mode === 'end-provider' ? {
    user, ended: {
      ...way,
      provider: { name: 'Klon', icon: <Leaf size={16} aria-hidden />, ask: 'Anna Lis', onPress: ({ other }) => (lost ? refuse('unreachable') : enter(other ? (user === ANNA ? MAREK : ANNA) : user)) },
    },
  } : mode === 'warn' ? {
    user, ends: new Date(NOW.getTime() + WARNED), staying: busy === 'stay', onStay: () => later('stay', () => setMode('on')),
  } : { user }
  /** The clock of the demo stands still. While the warning is up it goes, so that the count goes down. */
  const now = () => (mode === 'warn' ? new Date(NOW.getTime() + Date.now() - warned) : NOW)
  const switches = [
    { label: 'Udaj: sesja zaraz się skończy', onPress: () => change('warn') },
    { label: 'Udaj: sesja się skończyła', onPress: () => change('end') },
    { label: 'Udaj: koniec sesji, konto Klon', onPress: () => change('end-provider') },
  ]
  return { user, session, now, switches }
}
