import { Leaf } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { returnAddress, SignIn } from '../src'
import { go } from './shared'

/** The sign-in screen of a demo. The password `zle` is refused, and any other asks for a code. The code `000000` is
 *  refused, and any other opens the panel, as the passkey does. `step` starts at the code, for a link to it. */
export function Door({ name, logo, picture, step, login, onIn }: {
  name: string; logo: ReactNode; picture: ReactNode; step?: string; login?: 'name'
  /** Somebody got in, with the e-mail that they typed, if they typed one. */
  onIn?: (who?: string) => void
}) {
  if (step?.startsWith('provider')) return <OutsideDoor name={name} logo={logo} picture={picture} step={step} onIn={onIn} />
  return <PasswordDoor name={name} logo={logo} picture={picture} step={step} login={login} onIn={onIn} />
}

/** A panel that signs people in through "Klon", a made-up provider. Nobody leaves the page: the button waits a moment,
 *  as if the person went there and came back. `provider-refused` and `provider-silent` start with that problem, which the
 *  next press clears. `?back=` is the address that the person came from, as a provider would give it back: the panel
 *  trusts only what `returnAddress` lets through. */
function OutsideDoor({ name, logo, picture, step, onIn }: { name: string; logo: ReactNode; picture: ReactNode; step: string; onIn?: () => void }) {
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState(step === 'provider-refused' ? 'refused' as const : step === 'provider-silent' ? 'unreachable' as const : undefined)
  const enter = () => {
    setBusy(true)
    setProblem(undefined)
    setTimeout(() => { setBusy(false); onIn?.(); location.assign(returnAddress(new URLSearchParams(location.hash.split('?')[1]).get('back'), '#/')) }, 900)
  }
  return <SignIn name={name} logo={logo} picture={picture} busy={busy} problem={problem} provider={{ name: 'Klon', icon: <Leaf size={16} aria-hidden />, ask: 'Anna Lis', onPress: enter }} />
}

function PasswordDoor({ name, logo, picture, step, login, onIn }: { name: string; logo: ReactNode; picture: ReactNode; step?: string; login?: 'name'; onIn?: (who?: string) => void }) {
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<'refused'>()
  const [asked, setAsked] = useState(step === 'code')
  const [resend, setResend] = useState<'sending' | 'sent'>()
  const [who, setWho] = useState<string>()
  const enter = (mail?: string) => { onIn?.(mail); go('#/') }
  const answer = (then: () => void) => { setBusy(true); setProblem(undefined); setTimeout(() => { setBusy(false); then() }, 900) }
  const code = asked ? {
    sentTo: 'an…@example.com', resend,
    onSubmit: (digits: string) => { setResend(undefined); answer(() => { if (digits === '000000') setProblem('refused'); else enter(who) }) },
    onResend: () => { setProblem(undefined); setResend('sending'); setTimeout(() => setResend('sent'), 900) },
    onOther: () => { setAsked(false); setProblem(undefined); setResend(undefined) },
  } : undefined
  return (
    <SignIn
      name={name} logo={logo} picture={picture} login={login} busy={busy} problem={problem} forgotHref="#/sign-in" code={code} onPasskey={() => answer(() => enter())}
      onSubmit={(mail, password) => answer(() => { if (password === 'zle') setProblem('refused'); else { setWho(mail); setAsked(true) } })}
    />
  )
}

/** A disk with copies, for the backups. */
export const Shelf = () => (
  <svg viewBox="0 0 320 260" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
    {[0, 1, 2].map((i) => <g key={i} opacity={1 - i * 0.28}><rect x="40" y={176 - i * 66} width="240" height="52" rx="12" /><path d={`M66 ${202 - i * 66}h${96 - i * 26}`} /><circle cx="248" cy={202 - i * 66} r="5" fill="currentColor" /></g>)}
  </svg>
)
