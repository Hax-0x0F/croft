import { LoaderCircle } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Action } from './types'

type Kind = 'primary' | 'secondary' | 'danger'

/** Internal: the only way to get `primary`, used by Page. */
export function ActionButton({ action, kind = 'secondary' }: { action: Action; kind?: Kind }) {
  const { label, icon, disabled, busy, href, onPress } = action
  if (href !== undefined && !disabled) return <a className="croft-button" data-kind={kind} href={href}>{icon}{label}</a>
  return <button type="button" className="croft-button" data-kind={kind} disabled={disabled || busy} data-busy={busy || undefined} onClick={onPress}>{busy ? <LoaderCircle className="croft-turning" size={16} aria-hidden /> : icon}{label}</button>
}

/** The usual button. The primary one is `Page action` or `Form submit`. `danger` is only for what destroys or
 *  overwrites. */
export function Button({ danger, ...action }: Action & { danger?: boolean }) {
  return <ActionButton action={action as Action} kind={danger ? 'danger' : 'secondary'} />
}

export function Actions({ children }: { children: ReactNode }) {
  return <div className="croft-actions">{children}</div>
}
