import { KeyRound, LoaderCircle } from 'lucide-react'
import { useContext, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ActionButton, Submit } from './button'
import { Glyph } from './content'
import { TextField } from './controls'
import { formats } from './format'
import { NowContext } from './moment'
import { here, type Provider } from './provider'
import { dropWork, markMoved, useLeft } from './screen'
import { LangContext, useTexts } from './texts'

/** Who is signed in, as the box names them. `id` tells two people apart, and `note`, such as an e-mail, stands under the
 *  name. */
export type SessionUser = { id: string; name: string; note?: string }
/** How the person whose session has ended signs in again. */
export type SignInAgain = {
  problem?: 'refused' | 'unreachable'
  /** Sent, and not answered yet. */
  busy?: boolean
  /** "This is not me": show `SignIn` in place of the `Shell`. Whoever signs in there starts anew, at the start of the
   *  panel, and nothing asks about unsaved changes on the way. */
  onNotMe: () => void
} & (
  | {
    provider?: never
    onSubmit: (password: string) => void
    /** Leave it out when the panel has no passkeys. Take only a passkey of the person of the session. */
    onPasskey?: () => void
  }
  | { provider: Provider; onSubmit?: never; onPasskey?: never }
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
/** Internal: the row that warns before the end (WCAG 2.2.1). A screen reader hears the hour once, not the count, and once
 *  more that the end is near. In the last minute the row grows and its button is the main one (croft.css). */
export function EndingRow({ ends, onStay, staying, offline, onLeft }: { ends: Date; onStay: () => void; staying?: boolean; offline: boolean; onLeft: () => void }) {
  const t = useTexts()
  const lang = useContext(LangContext)
  const now = useContext(NowContext)
  const read = () => Math.max(0, Math.ceil((ends.getTime() - now().getTime()) / 1000))
  const left = useSyncExternalStore(everySecond, read, read)
  useLeft(onLeft)
  return (
    <div className="croft-tray-row croft-ending" data-last={left <= 60 || undefined}>
      <Glyph tone="warn" />
      <p role="alert"><span aria-hidden="true">{t.endsIn} <span className="croft-countdown">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span></span><span className="croft-only">{left > 60 ? t.endsAt(formats(lang, now).clock(ends)) : t.endsSoon}</span></p>
      <div><ActionButton action={{ label: t.stay, busy: staying, disabled: offline && t.stayOffline, onPress: onStay }} kind={left > 60 ? 'secondary' : 'primary'} /></div>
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
 *  out of reach of the keyboard and of a screen reader, whatever lies on it. `lost` is the row of the lost connection,
 *  which lies behind. */
export function Ended({ user, way, lost, home }: {
  user: SessionUser; way: SignInAgain; lost?: ReactNode
  /** Takes the focus when the place where the person was is gone. */
  home: () => void
}) {
  const t = useTexts()
  const id = useId()
  const box = useRef<HTMLDialogElement>(null)
  const [password, setPassword] = useState('')
  const [sent, setSent] = useState(false)
  // A refusal speaks about what was sent, not about what the person types now.
  const [edited, setEdited] = useState(false)
  const { problem, busy, provider } = way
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
      dropWork(false)
      el.close()
      // After the new content is drawn: another person has another page.
      setTimeout(() => {
        const was = from.current
        if (was?.isConnected && was !== document.body) was.focus({ preventScroll: true })
        if (document.activeElement !== was || was === document.body) back.current()
      })
    }
  }, [])
  // Back from the server: the field to correct has the focus. A button that waited let go of it.
  useEffect(() => { if (!busy && problem) first() }, [problem, busy])

  const send = () => {
    setSent(true)
    if (!password) return first()
    setEdited(false)
    way.onSubmit!(password)
  }
  // The sign-in screen takes the focus to its title, and nothing asks about what was typed.
  const leave = () => { dropWork(true); markMoved(); way.onNotMe() }
  const status = wrong === 'unreachable' ? (provider ? t.providerSilent(provider.name) : t.unreachable)
    : wrong === 'refused' && provider ? t.providerRefused(provider.ask)
    : undefined
  return createPortal(
    <dialog
      ref={box} className="croft-signin" data-provider={provider ? '' : undefined} aria-labelledby={id}
      // Signing in is the only way out. Escape or the back gesture of a phone would otherwise close it.
      onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation() } }}
      onCancel={(e) => e.preventDefault()}
      onClose={(e) => { const el = e.currentTarget; if (el.isConnected && !el.open) el.showModal() }}
    >
      {lost}
      <div className="croft-signin-body">
        <div className="croft-signin-head">
          <h2 id={id}>{t.signInAgain}</h2>
          <div className="croft-signin-who"><span className="croft-avatar" aria-hidden="true">{initialsOf(user.name)}</span><span>{user.name}{user.note && <small>{user.note}</small>}</span></div>
          <button type="button" className="croft-link-button" aria-disabled={busy || undefined} onClick={busy ? undefined : leave}>{t.notMe}</button>
        </div>
        <div className="croft-signin-do">
          <div role="alert">{status && <p className="croft-status" data-tone="bad" data-form="sentence"><Glyph tone="bad" />{status}</p>}</div>
          {provider ? (
            <div className="croft-signin-ways">
              <Way primary busy={busy} icon={provider.icon} label={wrong === 'refused' ? t.otherAccount : wrong === 'unreachable' ? t.retry : t.useAccount(provider.name)}
                onPress={() => provider.onPress({ back: here(), other: wrong === 'refused' })} />
            </div>
          ) : (
            <form noValidate onSubmit={(e) => { e.preventDefault(); if (!busy) send() }}>
              {/* A password manager takes the name from here. */}
              <input type="text" autoComplete="username" value={user.note ?? user.name} readOnly hidden />
              <div className="croft-signin-fields">
                <TextField label={t.password} type="password" autoComplete="current-password" value={password} onChange={(v) => { setPassword(v); setEdited(true) }} error={sent && !password ? t.noPassword : wrong === 'refused' ? t.wrongPassword : undefined} />
              </div>
              <div className="croft-signin-ways">
                <Submit label={t.signIn} busy={busy} />
                {way.onPasskey && <Way icon={<KeyRound size={16} aria-hidden />} label={t.passkey} waiting={busy} onPress={() => { setEdited(false); way.onPasskey!() }} />}
              </div>
            </form>
          )}
        </div>
      </div>
    </dialog>, document.body,
  )
}
