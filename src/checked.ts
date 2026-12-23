import { createContext, useContext, useLayoutEffect, useRef, useState } from 'react'

/** How many times "Save" was pressed in the form or the column around a field. `undefined`: there is no "Save". */
export const Sends = createContext<number | undefined>(undefined)

/** The one rule of when a field says what is wrong (docs/forms.md): on "Save", and after that while the person corrects
 *  a field that was refused. `said` is what the field holds, so that a change of it is the person at work. `found` is
 *  what the library itself cannot read. Without a "Save" around it, the error of the app shows as given, and `found`
 *  once the person has `left` the field. Give `ref` to the outermost element of the field. */
export function useChecked(said: unknown, error: string | undefined, found?: string, left?: boolean) {
  const sends = useContext(Sends)
  const ref = useRef<HTMLDivElement & HTMLFieldSetElement>(null)
  // A list or a dialog that a form opens is drawn outside of it, and its fields wait for no "Save".
  const [outside, setOutside] = useState(false)
  useLayoutEffect(() => { setOutside(!ref.current?.closest('.croft-form, .croft-edit')) }, [])
  // A field that appears after "Save" was pressed waits for the next one, like a field that was fine then.
  const [mark, setMark] = useState({ sends: sends ?? 0, said, refused: false, quiet: !!sends })
  const wrong = found ?? error
  if (sends === undefined || outside) return { ref, shown: found && left ? found : error }
  const next = mark.sends !== sends ? { sends, said, refused: !!wrong, quiet: false }
    // A field that was fine at "Save" waits for the next one. One that was refused is checked while it is corrected.
    : !Object.is(mark.said, said) ? { ...mark, said, quiet: !mark.refused }
    // An answer that came later, such as that the name is taken.
    : wrong && !mark.refused && !mark.quiet ? { ...mark, refused: true }
    : mark
  if (next !== mark) setMark(next)
  return { ref, shown: sends > 0 && !next.quiet ? wrong : undefined }
}
