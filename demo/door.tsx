import { useState, type ReactNode } from 'react'
import { SignIn } from '../src'
import { go } from './shared'

/** The sign-in screen of a demo. The password `zle` is refused, and any other asks for a code. The code `000000` is
 *  refused, and any other opens the panel, as the passkey does. `step` starts at the code, for a link to it. */
export function Door({ name, logo, picture, step, login }: { name: string; logo: ReactNode; picture: ReactNode; step?: string; login?: 'name' }) {
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<'refused'>()
  const [asked, setAsked] = useState(step === 'code')
  const [resend, setResend] = useState<'sending' | 'sent'>()
  const answer = (then: () => void) => { setBusy(true); setProblem(undefined); setTimeout(() => { setBusy(false); then() }, 900) }
  const code = asked ? {
    sentTo: 'an…@example.com', resend,
    onSubmit: (digits: string) => { setResend(undefined); answer(() => { if (digits === '000000') setProblem('refused'); else go('#/') }) },
    onResend: () => { setProblem(undefined); setResend('sending'); setTimeout(() => setResend('sent'), 900) },
    onOther: () => { setAsked(false); setProblem(undefined); setResend(undefined) },
  } : undefined
  return (
    <SignIn
      name={name} logo={logo} picture={picture} login={login} busy={busy} problem={problem} forgotHref="#/sign-in" code={code} onPasskey={() => answer(() => go('#/'))}
      onSubmit={(_, password) => answer(() => { if (password === 'zle') setProblem('refused'); else setAsked(true) })}
    />
  )
}

/** A disk with copies, for the backups. */
export const Shelf = () => (
  <svg viewBox="0 0 320 260" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
    {[0, 1, 2].map((i) => <g key={i} opacity={1 - i * 0.28}><rect x="40" y={176 - i * 66} width="240" height="52" rx="12" /><path d={`M66 ${202 - i * 66}h${96 - i * 26}`} /><circle cx="248" cy={202 - i * 66} r="5" fill="currentColor" /></g>)}
  </svg>
)
