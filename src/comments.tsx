import { useId, useLayoutEffect, useRef, useState } from 'react'
import { ActionButton } from './button'
import { CellValue } from './content'
import type { Moment } from './format'
import { useTexts } from './texts'

export type Comment = { who: string; when: Moment; text: string }

/** What people wrote about one thing, oldest first, with an open field below. The app holds the draft, so that a text
 *  somebody began is still there when they come back to this thing. @beta */
export function Comments({ items, draft, onDraft, onAdd }: {
  items: readonly Comment[]; draft: string; onDraft: (text: string) => void; onAdd: (text: string) => void
}) {
  const t = useTexts()
  const field = useRef<HTMLTextAreaElement>(null)
  const id = useId()
  const [tried, setTried] = useState(false)
  // For browsers in which the CSS (`field-sizing`) does not do it.
  useLayoutEffect(() => {
    const el = field.current!
    if (CSS.supports('field-sizing', 'content')) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`
  }, [draft])
  const text = draft.trim()
  const empty = tried && !text
  // The focus stays in the field, also after an error: the next comment may follow.
  const add = () => { setTried(!text); field.current?.focus(); if (!text) return; onAdd(text); onDraft('') }
  return (
    <div className="croft-comments">
      {items.length > 0 && (
        <ul role="list">
          {items.map((c, i) => <li key={i}><strong>{c.who}</strong> <small><CellValue value={c.when} /></small><p>{c.text}</p></li>)}
        </ul>
      )}
      <textarea
        ref={field} className="croft-input" rows={1} aria-label={t.comment} placeholder={t.comment} value={draft} aria-invalid={empty || undefined} aria-describedby={empty ? id : undefined} onChange={(e) => { setTried(false); onDraft(e.target.value) }}
        onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); add() } }}
      />
      {empty && <p id={id} className="croft-error" role="alert">{t.noComment}</p>}
      <ActionButton action={{ label: t.addComment, onPress: add }} />
    </div>
  )
}
