// A long text, cut at the end. What is long and where it is cut: docs/text.md.
import { Tooltip } from '@base-ui/react/tooltip'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'

/** A text of more characters than this is a long one. A shorter one wraps, as words do. The app has no say. */
const LONG = 40
export const isLongText = (text: string) => text.length > LONG

// One observer for all cut texts, because a long list has many of them.
const watched = new WeakMap<Element, () => void>()
let observer: ResizeObserver | undefined
function watch(el: Element, look: () => void) {
  observer ??= new ResizeObserver((all) => { for (const one of all) watched.get(one.target)?.() })
  watched.set(el, look)
  observer.observe(el)
  return () => { observer!.unobserve(el); watched.delete(el) }
}

/** Whether the box shows less than the whole text, at the end of its one line or of its last one. */
function isCut(el: HTMLElement) {
  if (el.scrollWidth > el.clientWidth) return true
  if (getComputedStyle(el).getPropertyValue('-webkit-line-clamp') === 'none') return false
  // WebKit says nothing about the lines that a limit hides, so the text is measured without it, before it is painted.
  const limited = el.clientHeight
  el.style.setProperty('-webkit-line-clamp', 'none')
  const whole = el.scrollHeight
  el.style.removeProperty('-webkit-line-clamp')
  return whole > limited + 1
}

/** Internal: a text that is cut at the end where it has no room; croft.css says where that is. While it is cut, and only
 *  then, the whole of it is in a tip, on hover and on focus. A screen reader needs no tip, because the whole text stays
 *  on the page. A link or a button around it is the one stop of the keyboard. `stop`: nothing around it takes the focus,
 *  so the cut text does, and a tap opens the tip. `side`: where the tip stands. */
export function Cut({ text, stop, side, children = text }: { text: string; stop?: boolean; side?: 'right'; children?: ReactNode }) {
  const own = useRef<HTMLSpanElement>(null)
  const [cut, setCut] = useState(false)
  const [open, setOpen] = useState(false)
  if (!cut && open) setOpen(false)
  const look = () => { if (own.current) setCut(isCut(own.current)) }
  // A change of the words may not change the size of the box.
  useLayoutEffect(look)
  useEffect(() => watch(own.current!, look), []) // eslint-disable-line react-hooks/exhaustive-deps
  const up = useRef(false)
  useLayoutEffect(() => { up.current = cut && open })
  // The focus of the link or button around it is the focus of the text. A press is not: it goes where the press leads.
  // Escape closes the tip alone, not also the sheet or the column that the text stands in (WCAG 1.4.13).
  useEffect(() => {
    const around = own.current!.parentElement?.closest<HTMLElement>('a[href]:not([tabindex="-1"]), button')
    const at = around ?? own.current!
    const show = () => { if (around?.matches(':focus-visible')) setOpen(true) }
    const hide = () => setOpen(false)
    const escape = (e: KeyboardEvent) => { if (e.key === 'Escape' && up.current) { e.stopPropagation(); e.preventDefault(); setOpen(false) } }
    at.addEventListener('focus', show)
    at.addEventListener('blur', hide)
    at.addEventListener('keydown', escape)
    return () => { at.removeEventListener('focus', show); at.removeEventListener('blur', hide); at.removeEventListener('keydown', escape) }
  }, [])
  const stops = stop && cut
  return (
    <Tooltip.Root open={cut && open} onOpenChange={setOpen} disabled={!cut}>
      <Tooltip.Trigger
        render={<span ref={own} className="croft-cut" role={stops ? 'button' : undefined} tabIndex={stops ? 0 : undefined} />}
        delay={250} closeOnClick={false} onClick={() => setOpen(!!stop)}
        onKeyDown={(e) => { if (stops && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); setOpen(true) } }}
      >{children}</Tooltip.Trigger>
      <Tooltip.Portal>
        {/* A press on the tip is not a press on the row or the link that React has around it. */}
        <Tooltip.Positioner side={side ?? 'top'} sideOffset={8} collisionPadding={8} onClick={(e) => e.stopPropagation()}>
          <Tooltip.Popup className="croft-tip croft-whole">{text}</Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  )
}
