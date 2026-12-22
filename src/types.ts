import type { ReactNode } from 'react'

/** A list the compiler caps at five entries. `First` is for a first entry that may hold less than the others. */
export type UpTo5<T, First = T> =
  | readonly [First] | readonly [First, T] | readonly [First, T, T] | readonly [First, T, T, T] | readonly [First, T, T, T, T]

export type Tone = 'ok' | 'warn' | 'bad' | 'off' | 'busy'

/** The state of a thing as a word, drawn as `Status`. */
export type CellState = { tone: Tone; text: string }
/** What stands in a cell of a table: one value or one state, never markup. `''` is an empty cell. */
export type Cell = string | number | CellState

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
