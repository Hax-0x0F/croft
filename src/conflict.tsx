// Two people changed the same field. The dialog asks which value stays (docs/forms.md, ADR 0011).
import { AlertDialog } from '@base-ui/react/alert-dialog'
import { Radio } from '@base-ui/react/radio'
import { RadioGroup } from '@base-ui/react/radio-group'
import { useContext, useEffect, useId, useRef, useState } from 'react'
import { ActionButton } from './button'
import { Sends } from './checked'
import { Facts, Glyph } from './content'
import { unchanged, type Edit } from './edit'
import { sinceText, whenText } from './format'
import { NowContext } from './moment'
import { LangContext, useTexts } from './texts'

// The bundler of the app replaces it, as it does for React.
declare const process: { env: { NODE_ENV?: string } }

type Named<T> = { [K in keyof T]-?: { label: string; text: (value: T[K]) => string } }
/** One field that both changed, ready to show. */
type Row = { key: string; label: string; mine: string; theirs: string; value: unknown }
type Settle = (keep: readonly string[]) => void

/** Stands among the fields of a `Form`, an `EditPane` or a `Page` with `save`, with the fields kept by `useEdit`. When
 *  the person and somebody else changed the same field, "Save" opens a dialog with both values, and sends nothing
 *  until the person has chosen. A field that only one of them changed asks nothing. It opens both when the app had the
 *  newer value at the press, and when the server refused and the app gave the newer value afterwards. `by` is who saved
 *  the thing last, and when. `fields` names each field and writes its value: with a thing that holds more than the
 *  person changes, give `useEdit` the type of what they change, such as `useEdit<Pick<Task, 'who' | 'due'>>(task)`.
 *  @beta */
export function Conflict<T extends object>({ edit, by, fields }: { edit: Edit<T>; by: { who: string; at: Date }; fields: Named<NoInfer<T>> }) {
  const t = useTexts()
  const around = useContext(Sends)
  const mark = useRef<HTMLSpanElement>(null)
  const [open, setOpen] = useState(false)
  const clashing = Object.keys(edit.clashes).length > 0
  const seen = useRef(around?.sends ?? 0)
  /** What the last "Save" was for, while it may still turn out that somebody else was first. */
  const waiting = useRef<Partial<T>>(undefined)
  /** Chosen, and to be sent when the fields show the answer. */
  const answered = useRef(false)
  // What the dialog shows stays while it fades out.
  const view = useRef(edit)
  if (clashing) view.current = edit
  if (!around?.send && process.env.NODE_ENV !== 'production') throw new Error('Conflict stands among the fields of a Form, an EditPane or a Page with save.')

  useEffect(() => {
    if (!around?.send) return
    if (answered.current) {
      answered.current = false
      // Where the person was, so that a failed send gives the focus back there.
      around.from?.current?.focus()
      around.send()
      return
    }
    if (around.sends > seen.current) waiting.current = edit.changes
    seen.current = around.sends
    if (open && !clashing) setOpen(false)
    const sent = waiting.current
    if (!sent) return
    // The person went on working, so that press is over.
    const draft = edit.draft as Record<string, unknown>
    if (Object.keys(edit.changes).some((key) => !(key in sent)) || Object.entries(sent).some(([key, value]) => !unchanged(draft[key], value))) waiting.current = undefined
    else if (clashing && !around.busy) {
      waiting.current = undefined
      const form = mark.current!.closest<HTMLElement>('.croft-form, .croft-edit, .croft-page[data-save]')
      // After "Save" gave the focus to a wrong field, so that the dialog takes it from there. Text that cannot be read is
      // not in the value yet, so the person corrects it first. An error of the app does not wait: it may stay until the
      // next send, and then nothing would ever be sent.
      requestAnimationFrame(() => { if (!form?.querySelector('[data-unreadable]')) setOpen(true) })
    }
  })

  const shown = view.current
  const draft = shown.draft as Record<string, unknown>
  const rows: Row[] = Object.entries(shown.clashes).map(([key, value]) => {
    const { label, text } = fields[key as keyof T] as { label: string; text: (value: unknown) => string }
    return { key, label, value, mine: text(draft[key]) || t.none, theirs: text(value) || t.none }
  })
  const settle: Settle = (keep) => {
    edit.settle(Object.fromEntries(rows.map((r) => [r.key, r.value])) as Partial<T>, keep as (keyof T)[])
    setOpen(false)
  }
  return (
    <>
      {/* Holds "Save" back, as a wrong row does. */}
      {clashing && <span ref={mark} data-unsendable hidden />}
      <AlertDialog.Root open={open && clashing} onOpenChange={setOpen}>
        <AlertDialog.Portal>
          <AlertDialog.Backdrop className="croft-backdrop" />
          <AlertDialog.Popup className="croft-dialog" data-clash={rows.length > 1 ? 'several' : 'one'} finalFocus={around?.from}>
            <AlertDialog.Title>{t.clashTitle}</AlertDialog.Title>
            {rows.length === 1
              ? <One row={rows[0]} by={by} onTheirs={() => settle([])} onMine={() => { settle([rows[0].key]); answered.current = true }} />
              : <Several rows={rows} by={by} onSave={(keep) => { settle(keep); answered.current = true }} />}
          </AlertDialog.Popup>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </>
  )
}

function One({ row, by, onMine, onTheirs }: { row: Row; by: { who: string; at: Date }; onMine: () => void; onTheirs: () => void }) {
  const t = useTexts()
  const lang = useContext(LangContext)
  const now = useContext(NowContext)
  return (
    <>
      <AlertDialog.Description render={<div />}>
        <Facts items={[[t.clashField, row.label], [t.clashMine, row.mine], [`${by.who}, ${sinceText(by.at, { now: now(), lang, keepHour: true })}`, row.theirs]]} />
      </AlertDialog.Description>
      <div className="croft-actions">
        <AlertDialog.Close className="croft-button">{t.cancel}</AlertDialog.Close>
        <ActionButton action={{ label: t.clashTheirs, onPress: onTheirs }} />
        <ActionButton action={{ label: t.clashKeep, onPress: onMine }} kind="primary" />
      </div>
    </>
  )
}

function Several({ rows, by, onSave }: { rows: readonly Row[]; by: { who: string; at: Date }; onSave: (keep: readonly string[]) => void }) {
  const t = useTexts()
  const lang = useContext(LangContext)
  const now = useContext(NowContext)
  const id = useId()
  // Nothing is chosen at first. A choice holds the other value it was made against, so a newer one has none.
  const [picks, setPicks] = useState<Readonly<Record<string, { side: 'mine' | 'theirs'; value: unknown }>>>({})
  const [tried, setTried] = useState(false)
  const groups = useRef(new Map<string, HTMLElement>())
  const sideOf = (row: Row) => (picks[row.key] && unchanged(picks[row.key].value, row.value) ? picks[row.key].side : null)
  const save = () => {
    const missing = rows.find((r) => !sideOf(r))
    if (!missing) return onSave(rows.filter((r) => sideOf(r) === 'mine').map((r) => r.key))
    setTried(true)
    groups.current.get(missing.key)?.querySelector<HTMLElement>('[role="radio"]')?.focus()
  }
  return (
    <>
      <AlertDialog.Description>{`${by.who}, ${whenText(by.at, { now: now(), lang, keepHour: true })}. ${t.clashPick}`}</AlertDialog.Description>
      {rows.map((row, i) => {
        const wrong = tried && !sideOf(row)
        const name = `${id}-${i}`
        return (
          <div key={row.key} className="croft-clash" data-refused={wrong || undefined}>
            <span id={name} className="croft-label">{row.label}</span>
            <RadioGroup
              ref={(el: HTMLElement | null) => { if (el) groups.current.set(row.key, el); else groups.current.delete(row.key) }}
              className="croft-clash-sides" aria-labelledby={name} aria-describedby={wrong ? `${name}-bad` : undefined} aria-invalid={wrong || undefined}
              value={sideOf(row)} onValueChange={(side) => setPicks({ ...picks, [row.key]: { side: side as 'mine' | 'theirs', value: row.value } })}
            >
              {(['mine', 'theirs'] as const).map((side) => (
                <label key={side} className="croft-clash-side">
                  <Radio.Root value={side} className="croft-circle" aria-labelledby={`${name}-${side}`} />
                  <span id={`${name}-${side}`}><small>{side === 'mine' ? t.clashYou : by.who}</small>{row[side]}</span>
                </label>
              ))}
            </RadioGroup>
            {wrong && <p id={`${name}-bad`} className="croft-status" data-tone="bad" data-form="sentence"><Glyph tone="bad" />{t.clashOne}</p>}
          </div>
        )
      })}
      <div className="croft-actions">
        <AlertDialog.Close className="croft-button">{t.cancel}</AlertDialog.Close>
        <ActionButton action={{ label: t.save, onPress: save }} kind="primary" />
      </div>
    </>
  )
}
