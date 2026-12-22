import type { ReactNode } from 'react'

/** A list the compiler caps at five entries. */
export type UpTo5<T> =
  | readonly [T] | readonly [T, T] | readonly [T, T, T] | readonly [T, T, T, T] | readonly [T, T, T, T, T]

export type Tone = 'ok' | 'warn' | 'bad' | 'off' | 'busy'

/** Why a control cannot be used now, and who can do it when that is about permission. `false` or nothing: it can.
 *  Never `true`: a control that is faded always says why. Work under way is `busy` and needs no reason. */
export type Reason = string | false

/** What a button does: goes somewhere or runs something, never both. */
export type Action = { label: string; icon?: ReactNode; disabled?: Reason
  /** Sent, and not answered yet: the button turns and cannot be pressed again. */
  busy?: boolean } & (
  | { href: string; onPress?: never }
  | { onPress: () => void; href?: never }
)
