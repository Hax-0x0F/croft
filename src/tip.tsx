import { Tooltip } from '@base-ui/react/tooltip'
import { cloneElement, useId, useState, type ReactElement, type ReactNode } from 'react'

/** Internal: a short text on a control, for hover, focus and a press, also a tap. It stays while the pointer is over
 *  it, and Escape closes it (WCAG 1.4.13). Without a `text` the control stays the same element, so that it keeps the
 *  focus when it stops being available. A screen reader has the text as the description of the control. */
export function Tipped({ text, side, children }: { text?: string | false; side?: 'top' | 'left'; children: ReactElement<{ 'aria-describedby'?: string }> }) {
  const id = useId()
  const [open, setOpen] = useState(false)
  if (!text && open) setOpen(false)
  return (
    <Tooltip.Root open={!!text && open} onOpenChange={setOpen} disabled={!text}>
      <Tooltip.Trigger render={text ? cloneElement(children, { 'aria-describedby': id }) : children} delay={250} closeOnClick={false} onClick={() => { if (text) setOpen(true) }} />
      {text && (
        <>
          <span id={id} hidden>{text}</span>
          <Tooltip.Portal>
            {/* A tip beside stays beside and wraps: above or below, it would lie on the next item. */}
            <Tooltip.Positioner side={side ?? 'top'} sideOffset={8} collisionPadding={8} collisionAvoidance={side === 'left' ? { fallbackAxisSide: 'none' } : undefined}>
              <Tooltip.Popup className="croft-tip">{text}</Tooltip.Popup>
            </Tooltip.Positioner>
          </Tooltip.Portal>
        </>
      )}
    </Tooltip.Root>
  )
}

/** One short sentence that explains one thing, on its name or its value. The dotted line says that there is something
 *  to read. Longer text, or text about the whole screen, goes to `Shell help`. Not inside a row or a link that opens
 *  something. @beta */
export function Tip({ text, children }: { text: string; children: ReactNode }) {
  return <Tipped text={text}><button type="button" className="croft-tipped">{children}</button></Tipped>
}
