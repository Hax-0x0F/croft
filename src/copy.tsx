import { Check, Copy } from 'lucide-react'
import { useEffect, useState, type MouseEvent, type RefObject } from 'react'
import { Glyph } from './content'
import { useTexts } from './texts'

/** How long the check mark stands before the button offers to copy again. */
const MARK = 2500

/** The older way, which also works on plain http. The text goes in at the `copy` event, so nothing is drawn, the focus
 *  stays, and no other listener of the page gets the text. Without the event nothing was copied. WebKit runs the
 *  command only while something is selected, so an unseen character beside the button is, and then the selection of the
 *  person comes back. */
function byCommand(text: string, beside: Element) {
  let taken = false
  const take = (e: ClipboardEvent) => {
    if (!e.clipboardData) return
    e.clipboardData.setData('text/plain', text)
    e.preventDefault()
    e.stopImmediatePropagation()
    taken = true
  }
  const selection = getSelection()!
  const before = Array.from({ length: selection.rangeCount }, (_, i) => selection.getRangeAt(i).cloneRange())
  const spot = beside.appendChild(document.createElement('span'))
  spot.className = 'croft-only'
  spot.textContent = '.'
  selection.selectAllChildren(spot)
  addEventListener('copy', take, true)
  try { return document.execCommand('copy') && taken } catch { return false } finally {
    removeEventListener('copy', take, true)
    spot.remove()
    selection.removeAllRanges()
    for (const range of before) selection.addRange(range)
  }
}
/** Writes to the clipboard and says whether the text got there. Only a secure page, with https or on localhost, has
 *  `navigator.clipboard`, and a panel in a home network often runs on plain http. */
async function toClipboard(text: string, beside: Element) {
  if (navigator.clipboard) {
    try { await navigator.clipboard.writeText(text); return true } catch { /* the older way may still do it */ }
  }
  return byCommand(text, beside)
}

/** Internal: the one copy button, what a screen reader hears, and what stands when the browser refuses. A check mark
 *  is there only after a copy. `name` says what is copied. `shown` is the element that holds the value on screen: after
 *  a refusal its text is selected, so that the person can copy it by hand. While the value is hidden it holds none.
 *  `about` is the id of a sentence about the value, which the button is described by. */
export function useCopy({ name, value, shown, hidden, about }: { name: string; value: string; shown: RefObject<HTMLElement | null>; hidden?: boolean; about?: string }) {
  const t = useTexts()
  const [done, setDone] = useState<{ value: string; ok: boolean }>()
  // A mark never stands beside another value than the one that was copied.
  const state = done?.value !== value ? 'idle' : done.ok ? 'copied' : 'refused'
  useEffect(() => {
    if (state !== 'copied') return
    const timer = setTimeout(() => setDone(undefined), MARK)
    return () => clearTimeout(timer)
  }, [state, done])
  // Also when a hidden value was refused and the person shows it afterwards.
  useEffect(() => {
    if (state === 'refused' && !hidden && shown.current) getSelection()?.selectAllChildren(shown.current)
  }, [state, done, hidden, shown])
  const copy = async ({ currentTarget: button }: MouseEvent<HTMLButtonElement>) => {
    const beside = button.parentElement!
    // Empties what a screen reader heard, so that it says the next answer also when it is the same.
    setDone(undefined)
    const ok = await toClipboard(value, beside)
    setDone({ value, ok })
  }
  return {
    button: (
      <>
        <button type="button" className="croft-icon croft-copy" data-state={state} aria-label={`${t.copy}: ${name}`} aria-describedby={about} onClick={copy}>
          {state === 'copied' ? <Check size={16} aria-hidden /> : state === 'refused' ? <Glyph tone="warn" /> : <Copy size={16} aria-hidden />}
        </button>
        <span className="croft-only" role="status">{state === 'copied' ? `${t.copied}: ${name}` : ''}</span>
      </>
    ),
    refused: state === 'refused' && <span className="croft-refused" role="alert">{hidden ? t.copyHidden : t.copySelected}</span>,
  }
}
