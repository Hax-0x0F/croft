import { LoaderCircle } from 'lucide-react'
import type { ReactNode } from 'react'
import { Tipped } from './tip'
import type { Action } from './types'

type Kind = 'primary' | 'secondary' | 'danger'

/** Internal: the only way to get `primary`, used by Page. `iconOnly` where there is no room for the word. */
export function ActionButton({ action, kind = 'secondary', iconOnly }: { action: Action; kind?: Kind; iconOnly?: boolean }) {
  const { label, icon, disabled, busy, href, onPress } = action
  const name = iconOnly ? label : undefined
  if (href !== undefined && !disabled) return <a className="croft-button" data-kind={kind} href={href} aria-label={name}>{icon}{!iconOnly && label}</a>
  // Not `disabled`, unless it works now: the keyboard has to reach a button to learn why it cannot be used.
  const why = !busy && disabled
  return (
    <Tipped text={why}>
      <button type="button" className="croft-button" data-kind={kind} disabled={busy} aria-disabled={why ? true : undefined} data-busy={busy || undefined} aria-label={name} onClick={disabled ? undefined : onPress}>
        {busy ? <LoaderCircle className="croft-turning" size={16} aria-hidden /> : icon}{!iconOnly && label}
      </button>
    </Tipped>
  )
}

/** Internal: the main button of a form. `form` is the id of a form that does not contain it. */
export function Submit({ label, busy, form }: { label: string; busy?: boolean; form?: string }) {
  return <button type="submit" form={form} className="croft-button" data-kind="primary" disabled={busy} data-busy={busy || undefined}>{busy && <LoaderCircle className="croft-turning" size={16} aria-hidden />}{label}</button>
}

/** The usual button. The primary one is `Page action` or `Form submit`. `danger` is only for what destroys or
 *  overwrites. @beta */
export function Button({ danger, ...action }: Action & { danger?: boolean }) {
  return <ActionButton action={action as Action} kind={danger ? 'danger' : 'secondary'} />
}

/** @beta */
export function Actions({ children }: { children: ReactNode }) {
  return <div className="croft-actions">{children}</div>
}
