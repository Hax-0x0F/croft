import { KeyRound, LoaderCircle } from 'lucide-react'
import { useContext, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ActionButton, Submit } from './button'
import { Glyph } from './content'
import { TextField } from './controls'
import { formats } from './format'
import { NowContext } from './moment'
import { here, type Provider } from './provider'
import { useLeft } from './screen'
import { LangContext, useTexts } from './texts'

/** Who is signed in, as the box names them. `id` tells two people apart, and `note`, such as an e-mail, stands under the
 *  name. */
export type SessionUser = { id: string; name: string; note?: string }
/** How a person signs in again after the end of a session. */
export type SignInAgain = {
  problem?: 'refused' | 'unreachable'
  /** Sent, and not answered yet. */
  busy?: boolean
} & (
  | {
    provider?: never
    /** What another person signs in with: an e-mail address or a user name. */
    login?: 'email' | 'name'
    /** `other` is what another person typed for their e-mail or user name. Without it, the person of the session. */
    onSubmit: (password: string, other?: string) => void
    /** Leave it out when the panel has no passkeys. Without `other`, take only a passkey of the person of the session. */
    onPasskey?: (other: boolean) => void
  }
  | { provider: Provider; login?: never; onSubmit?: never; onPasskey?: never }
)
/** The session of the panel, for `Shell`. `user` is who is signed in, or was when it ended. */
export type Session = { user: SessionUser } & (
  | { ends?: never; onStay?: never; staying?: never; ended?: never }
  /** It is about to end: `ends` is when, and `onStay` makes it longer. `staying` while that is on its way. */
  | { ends: Date; onStay: () => void; staying?: boolean; ended?: never }
  /** It is over. The page is blurred and out of reach until somebody signs in. */
  | { ended: SignInAgain; ends?: never; onStay?: never; staying?: never }
)

/** Internal: of each word its first letter or digit, so that "(lab)" gives "L" and a lone dash gives nothing. */
export const initialsOf = (name: string) => name.split(/[\s.]+/).flatMap((w) => w.match(/[\p{L}\p{N}]/u)?.[0] ?? []).slice(0, 2).join('').toUpperCase()

const everySecond = (changed: () => void) => {
  const timer = setInterval(changed, 1000)
  return () => clearInterval(timer)
}
/** Internal: the row that warns before the end (WCAG 2.2.1). A screen reader hears the hour once, not the count. */
export function EndingRow({ ends, onStay, staying, offline, onLeft }: { ends: Date; onStay: () => void; staying?: boolean; offline: boolean; onLeft: () => void }) {
  const t = useTexts()
  const lang = useContext(LangContext)
  const now = useContext(NowContext)
  const read = () => Math.max(0, Math.ceil((ends.getTime() - now().getTime()) / 1000))
  const left = useSyncExternalStore(everySecond, read, read)
  useLeft(onLeft)
  return (
    <div className="croft-tray-row croft-ending">
      <Glyph tone="warn" />
      <p role="alert"><span aria-hidden="true">{t.endsIn} <span className="croft-countdown">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span></span><span className="croft-only">{t.endsAt(formats(lang, now).clock(ends))}</span></p>
      <div><ActionButton action={{ label: t.stay, busy: staying, disabled: offline && t.stayOffline, onPress: onStay }} /></div>
    </div>
  )
}

/** A button of the box that waits while something is sent. It says nothing about why: a tip would lie under the box. */
function Way({ label, icon, busy, waiting, primary, onPress }: { label: string; icon?: ReactNode; busy?: boolean; waiting?: boolean; primary?: boolean; onPress: () => void }) {
  return (
    <button type="button" className="croft-button" data-kind={primary ? 'primary' : 'secondary'} disabled={busy} data-busy={busy || undefined} aria-disabled={waiting || undefined} onClick={waiting ? undefined : onPress}>
      {busy ? <LoaderCircle className="croft-turning" size={16} aria-hidden /> : icon}{label}
    </button>
  )
}

/** Internal: signing in again, in the box, over the page. A modal dialog of the browser, so that the rest of the page is
 *  out of reach of the keyboard and of a screen reader, whatever lies on it. `dirty`: something waits to be saved, and
 *  it goes if another person signs in. `lost` is the row of the lost connection, which lies behind. */
export function Ended({ user, way, dirty, lost, home }: {
  user: SessionUser; way: SignInAgain; dirty: boolean; lost?: ReactNode
  /** Takes the focus when the place where the person was is gone. */
  home: () => void
}) {
  const t = useTexts()
  const id = useId()
  const box = useRef<HTMLDialogElement>(null)
  const [other, setOther] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [sent, setSent] = useState(false)
  // A refusal speaks about what was sent, not about what the person types now.
  const [edited, setEdited] = useState(false)
  const { problem, busy, provider } = way
  const byName = !provider && way.login === 'name'
  const wrong = busy || edited ? undefined : problem
  const first = () => box.current?.querySelector<HTMLElement>('input:not([hidden]), .croft-signin-ways > .croft-button')?.focus()

  const from = useRef<HTMLElement>(null)
  const back = useRef(home)
  useEffect(() => { back.current = home })
  useLayoutEffect(() => {
    const el = box.current!
    from.current ??= document.activeElement as HTMLElement | null
    el.showModal()
    first()
    return () => {
      el.close()
      // After the new content is drawn: another person has another page.
      setTimeout(() => {
        const was = from.current
        if (was?.isConnected && was !== document.body) was.focus({ preventScroll: true })
        if (document.activeElement !== was || was === document.body) back.current()
      })
    }
  }, [])
  const shown = useRef(other)
  useEffect(() => {
    if (shown.current === other) return
    shown.current = other
    first()
  }, [other])
  // Back from the server: the field to correct has the focus. A button that waited let go of it.
  useEffect(() => {
    if (busy || !problem) return
    const field = box.current?.querySelector<HTMLElement>(problem === 'refused' && !other ? 'input[type="password"]' : 'input:not([hidden])')
    if (field) field.focus()
    else first()
  }, [problem, busy, other])

  const swap = () => { setOther(!other); setEmail(''); setPassword(''); setSent(false); setEdited(true) }
  const send = () => {
    setSent(true)
    if (other && !email.trim()) return box.current?.querySelector<HTMLElement>('input:not([hidden])')?.focus()
    if (!password) return box.current?.querySelector<HTMLElement>('input[type="password"]')?.focus()
    setEdited(false)
    way.onSubmit!(password, other ? email.trim() : undefined)
  }
  const status = wrong === 'unreachable' ? (provider ? t.providerSilent(provider.name) : t.unreachable)
    : wrong === 'refused' ? (provider ? t.providerRefused(provider.ask) : other ? (byName ? t.refusedName : t.refused) : undefined)
    : undefined
  const loses = dirty && (other ? t.willBeLost(user.name) : provider && t.otherLoses)
  return createPortal(
    <dialog
      ref={box} className="croft-signin" data-other={other || undefined} data-provider={provider ? '' : undefined} aria-labelledby={id}
      // Signing in is the only way out. Escape or the back gesture of a phone would otherwise close it.
      onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation() } }}
      onCancel={(e) => e.preventDefault()}
      onClose={(e) => { const el = e.currentTarget; if (el.isConnected && !el.open) el.showModal() }}
    >
      {lost}
      <div className="croft-signin-body">
        <div className="croft-signin-head">
          <h2 id={id}>{other ? t.signInOwn : t.signInAgain}</h2>
          {!other && <div className="croft-signin-who"><span className="croft-avatar" aria-hidden="true">{initialsOf(user.name)}</span><span>{user.name}{user.note && <small>{user.note}</small>}</span></div>}
          <div role="status">{loses && <p className="croft-status" data-tone="warn" data-form="sentence"><Glyph tone="warn" />{loses}</p>}</div>
          {!other && <button type="button" className="croft-link-button" aria-disabled={busy || undefined} onClick={busy ? undefined : swap}>{t.notMe}</button>}
        </div>
        <div className="croft-signin-do">
          <div role="alert">{status && <p className="croft-status" data-tone="bad" data-form="sentence"><Glyph tone="bad" />{status}</p>}</div>
          {provider ? (
            <div className="croft-signin-ways">
              <Way primary busy={busy} icon={provider.icon} label={wrong === 'refused' ? t.otherAccount : wrong === 'unreachable' ? t.retry : other ? t.otherAccount : t.useAccount(provider.name)}
                onPress={() => { setEdited(false); provider.onPress({ back: here(), other: other || wrong === 'refused' }) }} />
              {other && <button type="button" className="croft-link-button" aria-disabled={busy || undefined} onClick={busy ? undefined : swap}>{t.backTo(user.name)}</button>}
            </div>
          ) : (
            <form noValidate autoCapitalize={byName ? 'none' : undefined} spellCheck={byName ? false : undefined} onSubmit={(e) => { e.preventDefault(); if (!busy) send() }}>
              {/* A password manager takes the name from here, when the field for it is not asked. */}
              {!other && <input type="text" autoComplete="username" value={user.note ?? user.name} readOnly hidden />}
              <div className="croft-signin-fields">
                {other && <TextField key="who" label={byName ? t.userName : t.email} type={byName ? 'text' : 'email'} autoComplete="username" value={email} onChange={(v) => { setEmail(v); setEdited(true) }} error={sent && !email.trim() ? (byName ? t.noUserName : t.noEmail) : undefined} />}
                <TextField key="password" label={t.password} type="password" autoComplete="current-password" value={password} onChange={(v) => { setPassword(v); setEdited(true) }} error={sent && !password ? t.noPassword : wrong === 'refused' && !other ? t.wrongPassword : undefined} />
              </div>
              <div className="croft-signin-ways">
                <Submit label={t.signIn} busy={busy} />
                {way.onPasskey && <Way icon={<KeyRound size={16} aria-hidden />} label={t.passkey} waiting={busy} onPress={() => { setEdited(false); way.onPasskey!(other) }} />}
                {other && <button type="button" className="croft-link-button" aria-disabled={busy || undefined} onClick={busy ? undefined : swap}>{t.backTo(user.name)}</button>}
              </div>
            </form>
          )}
        </div>
      </div>
    </dialog>, document.body,
  )
}
