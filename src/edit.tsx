import { useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { ActionButton, Submit } from './button'
import { Sends } from './checked'
import { Glyph, Message } from './content'
import { AskConfirm } from './overlays'
import { Frame, GiveWay, Tray, useLeft, usePhone, workDropped } from './screen'
import { SidePanel, useRoomBelow } from './side'
import { numberText } from './format'
import { LangContext, useTexts } from './texts'

/** The part of the Navigation API that Back needs. A browser without it does not ask on Back. */
type Travel = Event & { navigationType: string; destination: { key: string } }
type Navigation = EventTarget & { traverseTo: (key: string) => unknown }

/** Internal: asks before a link, Back or a closed tab takes unsaved changes away. Cancel and Discard do not ask, because
 *  they say what they do: a link inside `data-leave` passes. In the right column another entry of the list is a way out
 *  too (`entries`). Returns the dialog, and `ask` for other ways out. */
function useUnsaved(changed: boolean, entries = false) {
  const t = useTexts()
  const [asked, setAsked] = useState<{ go: () => void }>()
  const [open, setOpen] = useState(false)
  const passing = useRef(false)
  const back = useRef<HTMLElement>(null)
  const ask = useCallback((go: () => void) => { back.current = document.activeElement as HTMLElement; setAsked({ go }); setOpen(true) }, [])
  useEffect(() => {
    if (!changed) return
    const passed = () => { const was = passing.current; passing.current = false; return was || workDropped() }
    const click = (e: MouseEvent) => {
      const target = e.target as HTMLElement
      const link = target.closest<HTMLAnchorElement>('a[href]')
      if (!link && entries && target.closest('.croft-grid tbody tr:not([data-selected])') && !target.closest('td:has(.croft-tick)')) {
        if (passed()) return
        e.preventDefault()
        e.stopPropagation()
        ask(() => { passing.current = true; target.click() })
        return
      }
      if (!link || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || (link.target && link.target !== '_self') || link.download) return
      if (link.closest('[data-leave]') || link.href === location.href || passed()) return
      e.preventDefault()
      e.stopPropagation()
      ask(() => { passing.current = true; if (link.isConnected) link.click(); else location.assign(link.href) })
    }
    const unload = (e: BeforeUnloadEvent) => { if (!workDropped()) e.preventDefault() }
    const navigation = (window as { navigation?: Navigation }).navigation
    const travel = (event: Event) => {
      const e = event as Travel
      if (e.navigationType !== 'traverse' || !e.cancelable || passed()) return
      e.preventDefault()
      const { key } = e.destination
      ask(() => { passing.current = true; navigation!.traverseTo(key) })
    }
    // Before the app and its router see the press.
    document.addEventListener('click', click, true)
    addEventListener('beforeunload', unload)
    navigation?.addEventListener('navigate', travel)
    return () => {
      document.removeEventListener('click', click, true)
      removeEventListener('beforeunload', unload)
      navigation?.removeEventListener('navigate', travel)
    }
  }, [changed, ask, entries])
  return { ask, dialog: <AskConfirm open={open} onOpenChange={setOpen} back={back} danger title={t.leaveTitle} detail={t.leaveText} confirm={t.leave} onConfirm={() => asked?.go()} /> }
}

/** The marks of a refused field also stand on the boxes around its control, which cannot take the focus. An error of a
 *  whole list of rows marks the place where the person goes on (`data-lead`). */
const REFUSED = '[aria-invalid="true"], [data-invalid], [data-refused] :is([role="checkbox"], [role="radio"]), [data-lead] :is(input, textarea, button)'
/** Internal: the first control with an error. */
export const firstRefused = (form: HTMLElement | null | undefined) => [...(form?.querySelectorAll<HTMLElement>(REFUSED) ?? [])]
  .find((el) => el.matches('input, textarea, button, [role="checkbox"], [role="radio"]') && !el.closest('[aria-hidden="true"]'))
/** After a refused submit the focus goes to the first field with an error (WCAG 3.3.1). */
const toFirstError = (form: RefObject<HTMLElement | null>) => requestAnimationFrame(() => firstRefused(form.current)?.focus())

/** "Save" of a form, of the right column or of a page of settings. While it is on its way, neither the button nor Enter
 *  sends again. When it comes back, the focus goes to the first field that has an error by then, and returns to where
 *  it was when the faded button lost it. A field that holds what cannot be read as a value stops it, and so does a
 *  wrong row of a `RowsField`. `sends` counts the
 *  presses, for the fields, until `reset`. `reason` gives why the last one failed, while that still holds: not while the
 *  next one is on its way, and not after a press that a field has stopped. */
function useSending(form: RefObject<HTMLElement | null>, busy: boolean | undefined, onSend: () => void) {
  const [sends, setSends] = useState(0)
  const [stopped, setStopped] = useState(false)
  const from = useRef<HTMLElement>(null)
  const was = useRef(busy)
  useEffect(() => {
    const back = was.current && !busy
    was.current = busy
    if (!back) return
    requestAnimationFrame(() => {
      const at = document.activeElement
      // Nowhere: the body, or what holds the form, where WebKit puts the focus on a press of a button.
      const nowhere = !at || at.contains(form.current)
      // Otherwise the person has gone on to something outside the form.
      // The bar of a page of settings lies outside of its page, in the box at the bottom.
      if (!nowhere && !form.current?.contains(at) && !at?.closest('.croft-save')) return
      const first = firstRefused(form.current)
      if (first) first.focus()
      else if (nowhere) from.current?.focus()
    })
  }, [busy, form])
  // `again`: "Save" once more, pressed by `Conflict`. `from` stays where the person was at their own press.
  const send = (again?: boolean) => {
    if (busy) return
    if (!again) from.current = document.activeElement as HTMLElement | null
    setSends((n) => n + 1)
    // The app would send without it, and the person would not know.
    const held = !!form.current?.querySelector('[data-unreadable], [data-unsendable]')
    setStopped(held)
    if (!held) onSend()
    toFirstError(form)
  }
  const reason = (error: string | undefined) => (busy || stopped ? undefined : error)
  return { sends, send, from, reason, reset: () => { setSends(0); setStopped(false) } }
}

/** A form with one submit, on a page of its own. The page around it has no `action`. `changed` says that something was
 *  typed or chosen, so that a link, Back or a closed tab asks before it is lost. `busy` while what was sent waits for
 *  an answer: set it in `onSubmit`, before anything that takes time. The fields keep what was typed, so after a failure
 *  the person can send again. @beta */
export function Form({ submit, cancelHref, cancelLabel, changed, busy, error, onSubmit, children }: {
  submit: string; cancelHref: string; cancelLabel?: string; changed: boolean
  /** Sent, and not answered yet. */
  busy?: boolean
  /** Why the last send failed, in a sentence. It stands above the buttons. */
  error?: string
  onSubmit: () => void; children: ReactNode
}) {
  const t = useTexts()
  const form = useRef<HTMLFormElement>(null)
  const { dialog } = useUnsaved(changed)
  const { sends, send, from, reason } = useSending(form, busy, onSubmit)
  const failed = reason(error)
  return (
    <form ref={form} className="croft-form" noValidate onSubmit={(e) => { e.preventDefault(); send() }}>
      <Sends.Provider value={{ sends, busy, send, from }}>{children}</Sends.Provider>
      {/* A new one for each press, so that a screen reader reads the same sentence again. */}
      {failed && <Message key={sends} tone="bad">{failed}</Message>}
      <div className="croft-actions" data-leave>
        <Submit label={submit} busy={busy} />
        <ActionButton action={{ label: cancelLabel ?? t.cancel, href: cancelHref }} />
      </div>
      {dialog}
    </form>
  )
}

/** The fields of one thing while a person changes them. `draft` is what the fields show: the saved thing with the
 *  person's changes over it, so a field they did not touch follows what somebody else saves meanwhile. `changes` holds
 *  only what the person changed and the saved thing does not hold yet. `clashes` holds the saved value of each of
 *  those that somebody else changed too: `Conflict` asks the person about them, and `settle` takes the answer. */
export type Edit<T> = { draft: T; changes: Partial<T>; changed: boolean; set: (change: Partial<T>) => void
  clashes: Partial<T>
  /** `seen` are the other values that the person saw, and `keep` names the fields where theirs stays. */
  settle: (seen: Partial<T>, keep: readonly (keyof T)[]) => void
  /** Forgets every change, for "Discard": each field follows the saved value again. */
  discard: () => void }

const isPlain = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && (Object.getPrototypeOf(x) === Object.prototype || Object.getPrototypeOf(x) === null)
/** Internal: the same value. Lists and plain objects by what they hold, because a server gives new ones each time, and
 *  `null` as `undefined`, because an emptied field comes back from a server as either. */
export const unchanged = (a: unknown, b: unknown): boolean =>
  Object.is(a, b)
  || (a == null && b == null)
  || (a instanceof Date && b instanceof Date && a.getTime() === b.getTime())
  || (Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => unchanged(x, b[i])))
  || (isPlain(a) && isPlain(b) && Object.keys({ ...a, ...b }).every((key) => unchanged(a[key], b[key])))

/** A field the person touched: what it held when they first did, what it holds now, and whether the saved value was
 *  the same as `now` when they last typed. */
type Touched = Readonly<Record<string, { was: unknown; now: unknown; same: boolean }>>

/** For `EditPane`, and for the fields of a `Form` or of a page of settings. `saved` is the thing as it is now. Give the
 *  component a `key` for each thing, so that the changes of one do not pass to the next. @beta */
export function useEdit<T extends object>(saved: T): Edit<T> {
  const [touched, setTouched] = useState<Touched>({})
  const is = (key: string) => saved[key as keyof T] as unknown
  // The saved value came to what the person holds, or left it: the save worked, or both ended alike. From here the
  // field follows the saved value. Typing through the other value does not do this.
  const over = Object.keys(touched).filter((key) => unchanged(is(key), touched[key].now) !== touched[key].same)
  if (over.length) setTouched((before) => Object.fromEntries(Object.entries(before).filter(([key]) => !over.includes(key))))
  const set = (change: Partial<T>) => setTouched((before) => {
    const next = { ...before }
    for (const [key, now] of Object.entries(change)) {
      const was = key in next ? next[key].was : is(key)
      // Back to what it was, and nobody has saved another value: nothing to send, and the field follows the saved one.
      if (unchanged(now, was) && unchanged(is(key), was)) delete next[key]
      else next[key] = { was, now, same: unchanged(is(key), now) }
    }
    return next
  })
  const settle = (seen: Partial<T>, keep: readonly (keyof T)[]) => setTouched((before) => {
    const next = { ...before }
    for (const [key, value] of Object.entries(seen)) {
      if (!(key in next)) continue
      // Theirs is now what the person started from, so a still newer value asks again.
      if (keep.includes(key as keyof T)) next[key] = { ...next[key], was: value }
      else delete next[key]
    }
    return next
  })
  const ahead = Object.entries(touched).filter(([key, field]) => !unchanged(is(key), field.now))
  const changes = Object.fromEntries(ahead.map(([key, field]) => [key, field.now])) as Partial<T>
  const clashes = Object.fromEntries(ahead.filter(([key, field]) => !unchanged(is(key), field.was)).map(([key]) => [key, is(key)])) as Partial<T>
  const draft = { ...saved, ...Object.fromEntries(Object.entries(touched).map(([key, field]) => [key, field.now])) }
  return { draft, changes, changed: ahead.length > 0, set, clashes, settle, discard: () => setTouched({}) }
}

/** Changes a few values of the thing on screen, or adds a thing with up to six fields, in the right column, while the
 *  page or the list stays in view. Show it while the person edits, also when a filter or a search hides the thing in
 *  the list: the library cannot keep what the app stops drawing. More fields, or an edit that needs more room than a
 *  column, get a page with a `Form`. @beta */
export function EditPane<T extends object>({ title, submit, busy, error, onClose, children, ...kept }: {
  title: string
  /** What the main button says, such as "Add" for a new thing. Without it, "Save". */
  submit?: string
  /** Sent, and not answered yet. */
  busy?: boolean
  /** Why the last send failed, in a sentence. It stands above the buttons and stays in view with them. */
  error?: string
  onClose: () => void; children: ReactNode
} & (
  /** Fields kept by `useEdit`. "Save" then gives only what the person changed, so that it does not undo what somebody
   *  else changed in the other fields. */
  | { edit: Edit<T>; onSave: (changes: Partial<T>) => void; changed?: never }
  | {
    /** Something differs from what is saved. */
    changed: boolean; onSave: () => void; edit?: never }
)) {
  const changed = kept.edit ? kept.edit.changed : kept.changed
  const save = () => (kept.edit ? kept.onSave(kept.edit.changes) : kept.onSave())
  const t = useTexts()
  const frame = useContext(Frame)
  const giveWay = useContext(GiveWay)
  const phone = usePhone()
  const id = useId()
  const form = useRef<HTMLFormElement>(null)
  const { ask, dialog } = useUnsaved(changed, true)
  const { sends, send, from, reason } = useSending(form, busy, save)
  const failed = reason(error)
  const ready = !!frame
  const opener = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    if (!frame) return
    // Read before the next line hides what the fields cover, the pressed button included. Once: React runs this twice
    // in development, and then a field already has the focus.
    opener.current ??= document.activeElement as HTMLElement | null
    frame.dataset.edit = ''
    return () => { delete frame.dataset.edit }
  }, [frame])
  useEffect(() => {
    if (!ready) return
    giveWay()
    form.current?.querySelector<HTMLElement>('input, textarea, button')?.focus({ preventScroll: true })
    // The page may have drawn the button again, so this waits for it. The app can also have moved the focus itself.
    return () => { setTimeout(() => { if (document.activeElement === document.body && opener.current?.isConnected) opener.current.focus({ preventScroll: true }) }) }
  }, [ready, giveWay])
  // On a phone the column covers everything but the menu.
  useEffect(() => {
    if (!frame || !phone) return
    const under = [...frame.querySelectorAll<HTMLElement>(':scope > :is(.croft-main, .croft-corner)')]
    for (const el of under) el.inert = true
    return () => { for (const el of under) el.inert = false }
  }, [frame, phone])
  return frame && createPortal(
    <SidePanel
      title={title} editing
      // Not for a key that a list of a field has sent here through React.
      onKeyDown={(e) => { if (e.key !== 'Escape' || !e.currentTarget.contains(e.target as Node)) return; e.stopPropagation(); if (changed) ask(onClose); else onClose() }}
      foot={
        <EditFoot>
          {failed && <Message key={sends} tone="bad">{failed}</Message>}
          <Submit label={submit ?? t.save} busy={busy} form={id} />
          <ActionButton action={{ label: t.cancel, onPress: onClose }} />
        </EditFoot>
      }
    >
      <form id={id} ref={form} className="croft-edit" noValidate onSubmit={(e) => { e.preventDefault(); send() }}><Sends.Provider value={{ sends, busy, send, from }}>{children}</Sends.Provider></form>
      {dialog}
    </SidePanel>, frame,
  )
}

/** The buttons of the fields in the right column. On a phone the box at the bottom stands above them. */
function EditFoot({ children }: { children: ReactNode }) {
  const foot = useRef<HTMLElement>(null)
  useRoomBelow(foot, '--editfoot')
  return <footer className="croft-panel-foot" ref={foot}>{children}</footer>
}

/** What waits on a page of settings. `changes` counts the values that differ from what is saved. */
export type Save = { changes: number; onSave: () => void; onDiscard: () => void
  /** Sent, and not answered yet. */
  busy?: boolean
  /** Why the last save failed. The changes stay on the page. */
  error?: string }
function Waiting({ sends, changes, busy, error, onSave, onDiscard, onLeft }: Save & { sends: number; onLeft: () => void }) {
  const t = useTexts()
  const lang = useContext(LangContext)
  const slot = useContext(Tray)
  // The bar takes its pressed button away, and the focus must not fall out of the page.
  useLeft(onLeft)
  const row = (
    <div className="croft-tray-row croft-save" role="group" aria-label={t.unsaved} data-bad={error ? '' : undefined}>
      {error && <Glyph tone="bad" />}
      <p key={error ? sends : 'count'} role={error ? 'alert' : undefined}>{error ?? `${t.unsaved}: ${numberText(changes, lang)}`}</p>
      <div>
        <ActionButton action={{ label: t.save, onPress: onSave, busy }} kind="primary" />
        <ActionButton action={{ label: t.discard, onPress: onDiscard, disabled: busy && t.saving }} />
      </div>
    </div>
  )
  // In the box at the bottom of the Shell, or without one in a box of its own.
  return slot === undefined ? <div className="croft-tray">{row}</div> : slot && createPortal(row, slot)
}
/** Internal: what a page needs for `Page save`. `page` is its outermost element, `around` is for its fields, and `bar`
 *  is there only while something waits. */
export function useSettings(save: Save | undefined, onLeft: () => void) {
  const t = useTexts()
  const page = useRef<HTMLDivElement>(null)
  // Where the last "Save" got to: pressed, on its way, or worked. A refused one is forgotten.
  const [saving, setSaving] = useState<'sent' | 'busy' | 'saved'>()
  const [discards, setDiscards] = useState(0)
  // Fields that hold typed text which cannot be read.
  const [held, setHeld] = useState<ReadonlySet<string>>(new Set())
  const hold = useCallback((id: string, on: boolean) => setHeld((before) => {
    const next = new Set(before)
    if (on) next.add(id)
    else next.delete(id)
    return next
  }), [])
  const changes = save ? save.changes || held.size : 0
  const { sends, send, from, reason, reset } = useSending(page, save?.busy, () => { setSaving('sent'); save!.onSave() })
  // For `Conflict`, which may answer when nothing is left to save.
  const latest = useRef({ changes, send })
  useLayoutEffect(() => { latest.current = { changes, send } })
  const again = useCallback(() => { if (latest.current.changes) latest.current.send(true) }, [])
  // The bar is gone, after "Discard" or a save: every field begins again.
  if (!changes && sends) reset()
  const settings = !!save
  const busy = save?.busy
  // It worked when nothing waits once nothing is on its way. It was refused when changes are left then and the save has
  // ended, or the app or a field says why. Without this, a person who takes a refused change back would hear "Saved".
  const error = save?.error
  useEffect(() => {
    if (saving === 'saved') { if (changes) setSaving(undefined) }
    else if (!saving) return
    else if (busy) setSaving('busy')
    // Nothing waits also when the person took the change back while it was on its way, and then it was refused.
    else if (!changes && !(saving === 'busy' && error)) setSaving('saved')
    else if (saving === 'busy' || error || firstRefused(page.current) || page.current?.querySelector('[data-unsendable]')) setSaving(undefined)
  })
  const around = useMemo(() => (settings ? { sends, busy, discards, hold, send: again, from } : undefined), [settings, sends, busy, discards, hold, again, from])
  const { dialog } = useUnsaved(changes > 0)
  const bar = save && (
    <>
      <span className="croft-only" role="status">{saving === 'saved' && changes === 0 ? t.saved : ''}</span>
      {changes > 0 && <Waiting {...save} sends={sends} changes={changes} error={reason(save.error)} onLeft={onLeft} onSave={() => send()}
        onDiscard={() => { setSaving(undefined); setDiscards((n) => n + 1); save.onDiscard() }} />}
      {dialog}
    </>
  )
  return { page, around, bar }
}
