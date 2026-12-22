import type { ReactNode } from 'react'

/** A list the compiler caps at five entries. */
export type UpTo5<T> =
  | readonly [T] | readonly [T, T] | readonly [T, T, T] | readonly [T, T, T, T] | readonly [T, T, T, T, T]

export type Tone = 'ok' | 'warn' | 'bad' | 'off' | 'busy'

/** What a button does: goes somewhere or runs something, never both. */
export type Action = { label: string; icon?: ReactNode; disabled?: boolean
  /** Sent, and not answered yet: the button turns and cannot be pressed again. */
  busy?: boolean } & (
  | { href: string; onPress?: never }
  | { onPress: () => void; href?: never }
)
