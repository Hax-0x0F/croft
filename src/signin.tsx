import { KeyRound, LoaderCircle } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { ActionButton, Submit } from './button'
import { Glyph } from './content'
import { CodeField, TextField } from './controls'
import { useScreen } from './screen'
import { useTexts } from './texts'

/** The second step: a code of six digits that the server has sent. */
export type OneTimeCode = {
  /** Where it went, as the app writes it, such as `an…@example.com`. */
  sentTo: string
  onSubmit: (code: string) => void
  /** Sends a new code. */
  onResend: () => void
  /** `'sending'` until the server answers, `'sent'` when the new code has gone out. */
  resend?: 'sending' | 'sent'
  /** Leads to another way to sign in, such as back to the password and the passkey. */
  onOther: () => void
}

function Problem({ text }: { text?: string }) {
  return <div role="alert">{text && <p className="croft-status" data-tone="bad" data-form="sentence"><Glyph tone="bad" />{text}</p>}</div>
}

function CodeStep({ heading, problem, busy, code: { sentTo, onSubmit, onResend, resend, onOther } }: {
  heading: RefObject<HTMLHeadingElement | null>; problem?: 'refused' | 'unreachable'; busy?: boolean; code: OneTimeCode
}) {
  const t = useTexts()
  const form = useRef<HTMLFormElement>(null)
  const [value, setValue] = useState('')
  const [sent, setSent] = useState(false)
  // A refusal speaks about what was sent, not about what the person types now.
  const [edited, setEdited] = useState(false)
  const error = sent && value.length < 6 ? t.codeShort : problem === 'refused' && !busy && !edited ? t.codeRefused : undefined
  const field = () => form.current!.querySelector('input')!
  useEffect(() => { field().focus() }, [])
  // Back in the field with the code selected, so that the next digit starts over.
  useEffect(() => { if (problem === 'refused' && !busy) { field().focus(); field().select() } }, [problem, busy])
  const submit = () => {
    setSent(true)
    if (value.length < 6) return field().focus()
    setEdited(false)
    onSubmit(value)
  }
  const fresh = () => { if (resend === 'sending') return; setValue(''); setSent(false); setEdited(true); onResend() }
  return (
    <form ref={form} noValidate onSubmit={(e) => { e.preventDefault(); if (!busy) submit() }}>
      <h1 ref={heading} tabIndex={-1}>{t.code}</h1>
      <Problem text={problem === 'unreachable' && !busy ? t.unreachable : undefined} />
      <CodeField label={t.codeLabel} lead={`${t.sentTo} ${sentTo}.`} error={error} value={value} onChange={(next) => { setValue(next); setSent(false); setEdited(true) }} />
      <div className="croft-resend">
        <button type="button" className="croft-link-button" aria-disabled={resend === 'sending' || undefined} onClick={fresh}>
          {resend === 'sending' && <LoaderCircle className="croft-turning" size={14} aria-hidden />}{t.resend}
        </button>
        <p role="status">{resend === 'sent' && t.resent}</p>
      </div>
      <Submit label={t.signIn} busy={busy} />
      <p className="croft-or">{t.or}</p>
      <ActionButton action={{ label: t.otherWay, onPress: onOther, disabled: busy && t.signingIn }} />
    </form>
  )
}

/** The sign-in screen, in place of the Shell. The name stands on the accent, with room for a `picture` of what the panel
 *  is about. The library writes the errors, because an app could say which of the two was wrong and so reveal who has
 *  an account. After signing in, the app returns to the address that the person came from. @beta */
export function SignIn({ name, logo, picture, login = 'email', problem, busy, forgotHref, onSubmit, onPasskey, code }: {
  name: string; logo?: ReactNode
  /** Drawn in `currentColor`. It decorates, so a screen reader skips it, and a phone has no room for it. */
  picture?: ReactNode
  /** What a person signs in with, beside the password: an e-mail address or a user name of the panel. */
  login?: 'email' | 'name'
  problem?: 'refused' | 'unreachable'
  /** Sent, and not answered yet. */
  busy?: boolean
  forgotHref?: string
  /** `who` is the e-mail or the user name, without the spaces around it. */
  onSubmit: (who: string, password: string) => void
  /** Leave it out when the panel has no passkeys. */
  onPasskey?: () => void
  /** Set when the password was right and the server asks for a code. `problem` and `busy` then speak about the code. */
  code?: OneTimeCode
}) {
  const t = useTexts()
  const heading = useScreen(`${code ? t.code : t.signIn} – ${name}`)
  const form = useRef<HTMLFormElement>(null)
  const byName = login === 'name'
  const [who, setWho] = useState('')
  const [password, setPassword] = useState('')
  const [sent, setSent] = useState(false)
  // Back from the code, the button that was pressed is gone, and the focus must not fall out of the page.
  const step = useRef(!!code)
  useEffect(() => {
    if (step.current === !!code) return
    step.current = !!code
    if (!code) heading.current?.focus()
  }, [code, heading])
  const submit = () => {
    setSent(true)
    if (who.trim() && password) onSubmit(who.trim(), password)
    else requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid]')?.focus())
  }
  return (
    <div className="croft-gate">
      <div className="croft-gate-side"><p>{logo}{name}</p>{picture && <div aria-hidden="true">{picture}</div>}</div>
      <main>
        {code ? <CodeStep heading={heading} problem={problem} busy={busy} code={code} /> : (
        // A phone would start a user name with a capital and correct it. The fields take both from the form.
        <form ref={form} noValidate autoCapitalize={byName ? 'none' : undefined} spellCheck={byName ? false : undefined} onSubmit={(e) => { e.preventDefault(); if (!busy) submit() }}>
          <h1 ref={heading} tabIndex={-1}>{t.signIn}</h1>
          <Problem text={!problem || busy ? undefined : problem === 'refused' && byName ? t.refusedName : t[problem]} />
          <TextField label={byName ? t.userName : t.email} type={byName ? 'text' : 'email'} autoComplete="username" value={who} onChange={setWho} error={sent && !who.trim() ? (byName ? t.noUserName : t.noEmail) : undefined} />
          <TextField label={t.password} type="password" autoComplete="current-password" value={password} onChange={setPassword} error={sent && !password ? t.noPassword : undefined} />
          <Submit label={t.signIn} busy={busy} />
          {forgotHref && <a href={forgotHref}>{t.forgot}</a>}
          {onPasskey && <><p className="croft-or">{t.or}</p><ActionButton action={{ label: t.passkey, icon: <KeyRound size={16} aria-hidden />, onPress: onPasskey, disabled: busy && t.signingIn }} /></>}
        </form>
        )}
      </main>
    </div>
  )
}
