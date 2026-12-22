import { AlertDialog } from '@base-ui/react/alert-dialog'
import { Dialog } from '@base-ui/react/dialog'
import { Menu as BaseMenu } from '@base-ui/react/menu'
import { ChevronDown } from 'lucide-react'
import { useState, type ReactNode, type RefObject } from 'react'
import { TextField } from './controls'
import { useTexts } from './texts'
import type { Action } from './types'

export type MenuItem = Omit<Action, 'busy' | 'href' | 'onPress'> & { danger?: boolean } & ({ onPress: () => void; href?: never } | { href: string; onPress?: never })
/** Internal: the open list of a menu, for every menu of the library. */
export function MenuList({ items, head, side, align, offset = 4 }: {
  items: readonly MenuItem[]; head?: ReactNode; side?: 'top' | 'bottom' | 'right'; align: 'start' | 'end'; offset?: number
}) {
  return (
    <BaseMenu.Portal>
      <BaseMenu.Positioner side={side} sideOffset={offset} align={align}>
        <BaseMenu.Popup className="croft-popup">
          {head}
          {items.map((i) => {
            const body = <span className="croft-item-name">{i.icon}{i.label}</span>
            return i.href !== undefined && !i.disabled
              ? <BaseMenu.LinkItem key={i.label} className="croft-item" href={i.href} closeOnClick data-danger={i.danger || undefined}>{body}</BaseMenu.LinkItem>
              : <BaseMenu.Item key={i.label} className="croft-item" disabled={i.disabled} data-danger={i.danger || undefined} onClick={i.onPress}>{body}</BaseMenu.Item>
          })}
        </BaseMenu.Popup>
      </BaseMenu.Positioner>
    </BaseMenu.Portal>
  )
}
/** Actions used rarely. Frequent ones stay visible as buttons. */
export function Menu({ label, items }: { label: string; items: readonly MenuItem[] }) {
  return (
    <BaseMenu.Root>
      <BaseMenu.Trigger className="croft-button">{label}<ChevronDown size={16} aria-hidden /></BaseMenu.Trigger>
      <MenuList items={items} align="end" />
    </BaseMenu.Root>
  )
}

type Face = { label: string; icon?: ReactNode; disabled?: boolean }
export type Note = { title: string; field: string; hint?: string; confirm: string; onConfirm: (note: string) => void }
export type Question = { title: string; detail: string; confirm: string; typeToConfirm?: { label: string; text: string }; onConfirm: () => void }
/** With a `face` the dialog has its own button. Without one, a menu opens it, and `back` gets the focus afterwards. */
type Opened = { face: Face; open?: never; onOpenChange?: never; back?: never }
  | { face?: never; open: boolean; onOpenChange: (open: boolean) => void; back: RefObject<HTMLElement | null> }

/** Internal: a dialog that asks for a reason. */
export function AskNote({ face, open, onOpenChange, back, title, field, hint, confirm, onConfirm }: Note & Opened) {
  const t = useTexts()
  const [note, setNote] = useState('')
  return (
    <Dialog.Root open={open} onOpenChange={(next) => { setNote(''); onOpenChange?.(next) }}>
      {face && <Dialog.Trigger className="croft-button" disabled={face.disabled}>{face.icon}{face.label}</Dialog.Trigger>}
      <Dialog.Portal>
        <Dialog.Backdrop className="croft-backdrop" />
        <Dialog.Popup className="croft-dialog" finalFocus={back}>
          <Dialog.Title>{title}</Dialog.Title>
          <TextField label={field} hint={hint} value={note} onChange={setNote} />
          <div className="croft-actions">
            <Dialog.Close className="croft-button">{t.cancel}</Dialog.Close>
            <Dialog.Close className="croft-button" data-kind="primary" disabled={!note.trim()} onClick={() => onConfirm(note.trim())}>{confirm}</Dialog.Close>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
/** The app says whether an answer destroys or overwrites something. Required, so that nobody forgets to decide. */
export type Danger = { danger: boolean }
/** Internal: a dialog that asks whether to go on. */
export function AskConfirm({ face, open, onOpenChange, back, danger, title, detail, confirm, typeToConfirm, onConfirm }: Danger & Question & Opened) {
  const t = useTexts()
  const [typed, setTyped] = useState('')
  const locked = typeToConfirm !== undefined && typed !== typeToConfirm.text
  return (
    <AlertDialog.Root open={open} onOpenChange={(next) => { setTyped(''); onOpenChange?.(next) }}>
      {face && <AlertDialog.Trigger className="croft-button" data-kind={danger ? 'danger' : 'secondary'} disabled={face.disabled}>{face.icon}{face.label}</AlertDialog.Trigger>}
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="croft-backdrop" />
        <AlertDialog.Popup className="croft-dialog" finalFocus={back}>
          <AlertDialog.Title>{title}</AlertDialog.Title>
          <AlertDialog.Description>{detail}</AlertDialog.Description>
          {typeToConfirm && <TextField label={typeToConfirm.label} value={typed} onChange={setTyped} />}
          <div className="croft-actions">
            <AlertDialog.Close className="croft-button">{t.cancel}</AlertDialog.Close>
            <AlertDialog.Close className="croft-button" data-kind={danger ? 'destroy' : 'primary'} disabled={locked} onClick={onConfirm}>{confirm}</AlertDialog.Close>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}

/** An action that has to say why: a dialog with one text field. */
export function NoteButton({ label, icon, disabled, ...note }: Face & Note) {
  return <AskNote face={{ label, icon, disabled }} {...note} />
}
/** For what cannot be undone or touches many things. `danger` makes it red, only for what destroys or overwrites.
 *  `typeToConfirm` asks for the object's name. */
export function ConfirmButton({ label, icon, disabled, ...question }: Face & Danger & Question) {
  return <AskConfirm face={{ label, icon, disabled }} {...question} />
}
