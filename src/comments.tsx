import { useLayoutEffect, useRef } from 'react'
import { ActionButton } from './button'
import { useTexts } from './texts'

export type Comment = { who: string; when: string; text: string }

/** What people wrote about one thing, oldest first, with an open field below. The app holds the draft, so that a text
 *  somebody began is still there when they come back to this thing. */
export function Comments({ items, draft, onDraft, onAdd }: {
  items: readonly Comment[]; draft: string; onDraft: (text: string) => void; onAdd: (text: string) => void
}) {
  const t = useTexts()
  const field = useRef<HTMLTextAreaElement>(null)
  // For browsers in which the CSS (`field-sizing`) does not do it.
  useLayoutEffect(() => {
    const el = field.current!
    if (CSS.supports('field-sizing', 'content')) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`
  }, [draft])
  const text = draft.trim()
  // The focus stays in the field: the button switches off, and the next comment may follow.
  const add = () => { if (!text) return; onAdd(text); onDraft(''); field.current?.focus() }
  return (
    <div className="croft-comments">
      {items.length > 0 && (
        <ul role="list">
          {items.map((c, i) => <li key={i}><strong>{c.who}</strong> <small>{c.when}</small><p>{c.text}</p></li>)}
        </ul>
      )}
      <textarea
        ref={field} className="croft-input" rows={1} aria-label={t.comment} placeholder={t.comment} value={draft} onChange={(e) => onDraft(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); add() } }}
      />
      <ActionButton action={{ label: t.addComment, onPress: add, disabled: !text }} />
    </div>
  )
}
