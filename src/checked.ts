import { createContext, useContext, useId, useLayoutEffect, useRef, useState, type RefObject } from 'react'

/** The "Save" around a field: of a form, of the fields in the right column, or of the bar of a page of settings. */
export type Around = {
  /** How many times it was pressed. */
  sends: number
  /** What was sent is not answered yet. */
  busy?: boolean
  /** Presses "Save" for the person, and `from` is where they were at their own last press: for `Conflict`. */
  send?: (again: true) => void
  from?: RefObject<HTMLElement | null>
  /** Of a page of settings only: how many times "Discard" was pressed, and where a field says that it holds typed text
   *  that cannot be read. The app has no change to count then, and the bar has to be there all the same. */
  discards?: number
  hold?: (id: string, held: boolean) => void
}
/** `undefined`: there is no "Save". */
export const Sends = createContext<Around | undefined>(undefined)

/** What a field reads from typed text itself: why it cannot be read, whether the person has left the field, whether
 *  the text is one they typed, and how to forget it. */
type Own = { problem?: string; left: boolean; typed: boolean; drop: () => void }

/** The one rule of when a field says what is wrong (docs/forms.md): on "Save", and after that while the person corrects
 *  a field that was refused. `said` is what the field holds, so that a change of it is the person at work. Without a
 *  "Save" around it, the error of the app shows as given, and that of `own` once the person has left the field. Give
 *  `ref` to the outermost element of the field. */
export function useChecked(said: unknown, error: string | undefined, own?: Own) {
  const around = useContext(Sends)
  const ref = useRef<HTMLDivElement & HTMLFieldSetElement>(null)
  // A list or a dialog that a form opens is drawn outside of it, and its fields wait for no "Save".
  const [outside, setOutside] = useState(false)
  useLayoutEffect(() => { setOutside(!ref.current?.closest('.croft-form, .croft-edit, .croft-page[data-save], .croft-band')) }, [])
  const inside = around !== undefined && !outside
  const sends = around?.sends
  // A field that appears after "Save" was pressed waits for the next one, like a field that was fine then.
  const [mark, setMark] = useState({ sends: sends ?? 0, said, refused: false, quiet: !!sends })
  const id = useId()
  const hold = inside ? around.hold : undefined
  const held = !!own?.typed && !!own.problem
  useLayoutEffect(() => {
    if (!hold || !held) return
    hold(id, true)
    return () => hold(id, false)
  }, [hold, held, id])
  // "Discard" takes the typed text too, also when the saved value stays the same.
  const [discards, setDiscards] = useState(around?.discards)
  if (discards !== around?.discards) {
    setDiscards(around?.discards)
    if (inside) own?.drop()
  }
  const wrong = own?.problem ?? error
  if (!inside) return { ref, shown: own?.problem && own.left ? own.problem : error }
  const next = mark.sends !== around.sends ? { sends: around.sends, said, refused: !!wrong, quiet: false }
    // A field that was fine at "Save" waits for the next one. One that was refused is checked while it is corrected.
    : !Object.is(mark.said, said) ? { ...mark, said, quiet: !mark.refused }
    // An answer that came later, such as that the name is taken.
    : wrong && !mark.refused && !mark.quiet ? { ...mark, refused: true }
    : mark
  if (next !== mark) setMark(next)
  return { ref, shown: around.sends > 0 && !next.quiet ? wrong : undefined }
}
