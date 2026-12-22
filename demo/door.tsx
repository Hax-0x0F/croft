import { useState, type ReactNode } from 'react'
import { SignIn } from '../src'
import { go } from './shared'

/** The sign-in screen of a demo. The password `zle` is refused, and any other opens the panel. */
export function Door({ name, logo, picture }: { name: string; logo: ReactNode; picture: ReactNode }) {
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<'refused'>()
  const enter = (password: string) => { setBusy(true); setTimeout(() => { setBusy(false); if (password === 'zle') setProblem('refused'); else go('#/') }, 900) }
  return <SignIn name={name} logo={logo} picture={picture} busy={busy} problem={problem} forgotHref="#/sign-in" onSubmit={(_, password) => enter(password)} onPasskey={() => enter('')} />
}

/** A disk with copies, for the backups. */
export const Shelf = () => (
  <svg viewBox="0 0 320 260" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
    {[0, 1, 2].map((i) => <g key={i} opacity={1 - i * 0.28}><rect x="40" y={176 - i * 66} width="240" height="52" rx="12" /><path d={`M66 ${202 - i * 66}h${96 - i * 26}`} /><circle cx="248" cy={202 - i * 66} r="5" fill="currentColor" /></g>)}
  </svg>
)
