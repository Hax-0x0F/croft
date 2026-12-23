import { Eye, EyeOff } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { Glyph } from './content'
import { useCopy } from './copy'
import { useTexts } from './texts'

/** Stands for a hidden value. The same for every value, so it does not tell how long the value is. */
const DOTS = '••••••••'

/** Internal: a value such as a key, hidden at first. While it is hidden the page does not hold it, so no screen reader
 *  can read it, and it can be copied all the same. `once` is for a value that is shown only now, after it was made: it
 *  is shown at once, with a sentence that says so. */
export function Secret({ name, value, once }: { name: string; value: string; once: boolean }) {
  const t = useTexts()
  const shown = useRef<HTMLSpanElement>(null)
  // What the person chose holds for this value only. A new one is hidden again, or shown when it was just made.
  const [chosen, choose] = useState<{ value: string; open: boolean }>()
  const open = chosen?.value === value ? chosen.open : once
  const sentence = useId()
  const { button, refused } = useCopy({ name, value, shown, hidden: !open, about: once ? sentence : undefined })
  return (
    <span className="croft-copyable">
      <span className="croft-secret">
        <span className="croft-copyline">
          {open
            ? <span key="value" className="croft-code" ref={shown}>{value}</span>
            : <span key="dots" className="croft-code"><span aria-hidden="true">{DOTS}</span><span className="croft-only">{t.hiddenValue}</span></span>}
          {button}
        </span>
        <button type="button" className="croft-button" aria-label={`${open ? t.hide : t.show}: ${name}`} onClick={() => choose({ value, open: !open })}>
          {open ? <EyeOff size={16} aria-hidden /> : <Eye size={16} aria-hidden />}{open ? t.hide : t.show}
        </button>
      </span>
      {refused}
      {once && <span id={sentence} className="croft-status" data-tone="warn" data-form="sentence"><Glyph tone="warn" />{t.onlyNow}</span>}
    </span>
  )
}
