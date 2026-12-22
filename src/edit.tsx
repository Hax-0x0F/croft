import { useCallback, useContext, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { ActionButton, Submit } from './button'
import { AskConfirm } from './overlays'
import { Frame, GiveWay, usePhone } from './screen'
import { SidePanel, useRoomBelow } from './side'
import { useTexts } from './texts'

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
    const passed = () => { const was = passing.current; passing.current = false; return was }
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
    const unload = (e: BeforeUnloadEvent) => e.preventDefault()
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

/** After a refused submit the focus goes to the first field with an error (WCAG 3.3.1). */
const toFirstError = (form: RefObject<HTMLElement | null>) => requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid], [data-refused] [role="checkbox"]')?.focus())

/** A form with one submit, on a page of its own. The page around it has no `action`. `changed` says that something was
 *  typed or chosen, so that a link, Back or a closed tab asks before it is lost. */
export function Form({ submit, cancelHref, cancelLabel, changed, onSubmit, children }: {
  submit: string; cancelHref: string; cancelLabel?: string; changed: boolean; onSubmit: () => void; children: ReactNode
}) {
  const t = useTexts()
  const form = useRef<HTMLFormElement>(null)
  const { dialog } = useUnsaved(changed)
  return (
    <form ref={form} className="croft-form" noValidate onSubmit={(e) => { e.preventDefault(); onSubmit(); toFirstError(form) }}>
      {children}
      <div className="croft-actions" data-leave>
        <Submit label={submit} />
        <ActionButton action={{ label: cancelLabel ?? t.cancel, href: cancelHref }} />
      </div>
      {dialog}
    </form>
  )
}

/** Changes a few values of the thing on screen, in the right column, while the page or the list stays in view. Show it
 *  while the person edits, also when a filter or a search hides the thing in the list: the library cannot keep what
 *  the app stops drawing. A new thing, or an edit that needs more room than a column, gets a page with a `Form`. */
export function EditPane({ title, changed, busy, onSave, onClose, children }: {
  title: string
  /** Something differs from what is saved. */
  changed: boolean
  /** Sent, and not answered yet. */
  busy?: boolean
  onSave: () => void; onClose: () => void; children: ReactNode
}) {
  const t = useTexts()
  const frame = useContext(Frame)
  const giveWay = useContext(GiveWay)
  const phone = usePhone()
  const id = useId()
  const form = useRef<HTMLFormElement>(null)
  const { ask, dialog } = useUnsaved(changed, true)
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
        <footer className="croft-panel-foot">
          <Submit label={t.save} busy={busy} form={id} />
          <ActionButton action={{ label: t.cancel, onPress: onClose }} />
        </footer>
      }
    >
      <form id={id} ref={form} className="croft-edit" noValidate onSubmit={(e) => { e.preventDefault(); if (!busy) onSave(); toFirstError(form) }}>{children}</form>
      {dialog}
    </SidePanel>, frame,
  )
}

/** What waits on a page of settings. `changes` counts the values that differ from what is saved. */
export type Save = { changes: number; onSave: () => void; onDiscard: () => void
  /** Sent, and not answered yet. */
  busy?: boolean
  /** Why the last save failed. The changes stay on the page. */
  error?: string }
function Waiting({ changes, busy, error, onSave, onDiscard, onLeft }: Save & { onLeft: () => void }) {
  const t = useTexts()
  const bar = useRef<HTMLDivElement>(null)
  useRoomBelow(bar, '--bar')
  // The bar takes its pressed button away, and the focus must not fall out of the page.
  const left = useRef(onLeft)
  useEffect(() => { left.current = onLeft })
  useEffect(() => () => { setTimeout(() => { if (document.activeElement === document.body) left.current() }) }, [])
  return (
    <div className="croft-toast croft-save" ref={bar} role="group" aria-label={t.unsaved}>
      <p role={error ? 'alert' : undefined}>{error ?? `${t.unsaved}: ${changes}`}</p>
      <ActionButton action={{ label: t.save, onPress: onSave, busy }} kind="primary" />
      <ActionButton action={{ label: t.discard, onPress: onDiscard, disabled: busy && t.saving }} />
    </div>
  )
}
/** Internal: the bar of a page of settings, there only while something waits. */
export function SaveBar({ onLeft, ...save }: Save & { onLeft: () => void }) {
  const t = useTexts()
  const [sent, setSent] = useState(false)
  const { dialog } = useUnsaved(save.changes > 0)
  return (
    <>
      <span className="croft-only" role="status">{sent && save.changes === 0 ? t.saved : ''}</span>
      {save.changes > 0 && <Waiting {...save} onLeft={onLeft} onSave={() => { setSent(true); save.onSave() }} onDiscard={() => { setSent(false); save.onDiscard() }} />}
      {dialog}
    </>
  )
}
