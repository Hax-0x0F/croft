import { KeyRound } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import { ActionButton, Submit } from './button'
import { Glyph } from './content'
import { TextField } from './controls'
import { useScreen } from './screen'
import { useTexts } from './texts'

/** The sign-in screen, in place of the Shell. The name stands on the accent, with room for a `picture` of what the panel
 *  is about. The library writes the errors, because an app could say which of the two was wrong and so reveal who has
 *  an account. After signing in, the app returns to the address that the person came from. */
export function SignIn({ name, logo, picture, problem, busy, forgotHref, onSubmit, onPasskey }: {
  name: string; logo?: ReactNode
  /** Drawn in `currentColor`. It decorates, so a screen reader skips it, and a phone has no room for it. */
  picture?: ReactNode
  problem?: 'refused' | 'unreachable'
  /** Sent, and not answered yet. */
  busy?: boolean
  forgotHref?: string
  onSubmit: (email: string, password: string) => void
  /** Leave it out when the panel has no passkeys. */
  onPasskey?: () => void
}) {
  const t = useTexts()
  const heading = useScreen(`${t.signIn} – ${name}`)
  const form = useRef<HTMLFormElement>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [sent, setSent] = useState(false)
  const submit = () => {
    setSent(true)
    if (email.trim() && password) onSubmit(email.trim(), password)
    else requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid]')?.focus())
  }
  return (
    <div className="croft-gate">
      <div className="croft-gate-side"><p>{logo}{name}</p>{picture && <div aria-hidden="true">{picture}</div>}</div>
      <main>
        <form ref={form} noValidate onSubmit={(e) => { e.preventDefault(); if (!busy) submit() }}>
          <h1 ref={heading} tabIndex={-1}>{t.signIn}</h1>
          <div role="alert">{problem && !busy && <p className="croft-status" data-tone="bad" data-form="sentence"><Glyph tone="bad" />{t[problem]}</p>}</div>
          <TextField label={t.email} type="email" autoComplete="username" value={email} onChange={setEmail} error={sent && !email.trim() ? t.noEmail : undefined} />
          <TextField label={t.password} type="password" autoComplete="current-password" value={password} onChange={setPassword} error={sent && !password ? t.noPassword : undefined} />
          <Submit label={t.signIn} busy={busy} />
          {forgotHref && <a href={forgotHref}>{t.forgot}</a>}
          {onPasskey && <><p className="croft-or">{t.or}</p><ActionButton action={{ label: t.passkey, icon: <KeyRound size={16} aria-hidden />, onPress: onPasskey, disabled: busy }} /></>}
        </form>
      </main>
    </div>
  )
}
