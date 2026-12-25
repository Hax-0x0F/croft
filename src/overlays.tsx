import { AlertDialog } from '@base-ui/react/alert-dialog'
import { Dialog } from '@base-ui/react/dialog'
import { Menu as BaseMenu } from '@base-ui/react/menu'
import { ChevronDown } from 'lucide-react'
import { Fragment, useState, type ReactNode, type RefObject } from 'react'
import { TextField } from './controls'
import { useTexts } from './texts'
import { Tipped } from './tip'
import type { Action, Reason } from './types'

export type MenuItem = Omit<Action, 'busy' | 'href' | 'onPress'> & { danger?: boolean } & ({ onPress: () => void; href?: never } | { href: string; onPress?: never })
/** Internal: the open list of a menu, for every menu of the library. */
export function MenuList({ items, head, side, align, offset = 4, anchor, finalFocus, label }: {
  /** `stay`: the menu stays open after the press. `apart`: a line stands above the item. */
  items: readonly (MenuItem & { busy?: boolean; stay?: boolean; apart?: boolean })[]; head?: ReactNode; side?: 'top' | 'bottom' | 'right'; align: 'start' | 'center' | 'end'; offset?: number
  /** For a menu without a button of the library: where it stands, what gets the focus back, and its name. */
  anchor?: RefObject<HTMLElement | null>; finalFocus?: RefObject<HTMLElement | null>; label?: string
}) {
  return (
    <BaseMenu.Portal>
      <BaseMenu.Positioner anchor={anchor} side={side} sideOffset={offset} align={align} collisionPadding={8}>
        <BaseMenu.Popup className="croft-popup" aria-label={label} finalFocus={finalFocus}>
          {head}
          {items.map((i) => {
            const body = <span className="croft-item-name">{i.icon}{i.label}</span>
            if (i.href !== undefined && !i.disabled) return <BaseMenu.LinkItem key={i.label} className="croft-item" href={i.href} closeOnClick data-danger={i.danger || undefined}>{body}</BaseMenu.LinkItem>
            // An item that cannot be used stays in the order of the arrows, and says why beside the menu, over no other item.
            const item = (
              <Tipped key={i.label} text={!i.busy && i.disabled} side="left">
                <BaseMenu.Item className="croft-item" disabled={i.busy} aria-disabled={i.disabled || i.busy ? true : undefined} closeOnClick={!i.disabled && !i.stay} data-danger={i.danger || undefined} onClick={i.disabled ? undefined : i.onPress}>{body}</BaseMenu.Item>
              </Tipped>
            )
            return i.apart ? <Fragment key={i.label}><BaseMenu.Separator className="croft-item-line" />{item}</Fragment> : item
          })}
        </BaseMenu.Popup>
      </BaseMenu.Positioner>
    </BaseMenu.Portal>
  )
}
/** Actions used rarely. Frequent ones stay visible as buttons. @beta */
export function Menu({ label, items }: { label: string; items: readonly MenuItem[] }) {
  return (
    <BaseMenu.Root>
      <BaseMenu.Trigger className="croft-button">{label}<ChevronDown size={16} aria-hidden /></BaseMenu.Trigger>
      <MenuList items={items} align="end" />
    </BaseMenu.Root>
  )
}

type Face = { label: string; icon?: ReactNode; disabled?: Reason }
export type Note = { title: string; field: string; hint?: string; confirm: string; onConfirm: (note: string) => void }
export type Question = { title: string; detail: string; confirm: string; typeToConfirm?: { label: string; text: string }; onConfirm: () => void }
/** With a `face` the dialog has its own button. Without one, a menu opens it, and `back` gets the focus afterwards. */
type Opened = { face: Face; open?: never; onOpenChange?: never; back?: never }
  | { face?: never; open: boolean; onOpenChange: (open: boolean) => void; back: RefObject<HTMLElement | null> }

/** Internal: a dialog that asks for a reason. */
export function AskNote({ face, open, onOpenChange, back, title, field, hint, confirm, onConfirm }: Note & Opened) {
  const t = useTexts()
  const [note, setNote] = useState('')
  const [empty, setEmpty] = useState(false)
  return (
    <Dialog.Root open={open} onOpenChange={(next) => { setNote(''); setEmpty(false); onOpenChange?.(next) }}>
      {face && (
        <Tipped text={face.disabled}>
          <Dialog.Trigger className="croft-button" aria-disabled={face.disabled ? true : undefined} onClick={(e) => { if (face.disabled) e.preventBaseUIHandler() }}>{face.icon}{face.label}</Dialog.Trigger>
        </Tipped>
      )}
      <Dialog.Portal>
        <Dialog.Backdrop className="croft-backdrop" />
        <Dialog.Popup className="croft-dialog" finalFocus={back}>
          <Dialog.Title>{title}</Dialog.Title>
          <TextField label={field} hint={hint} value={note} onChange={setNote} error={empty && !note.trim() ? t.noText : undefined} />
          <div className="croft-actions">
            <Dialog.Close className="croft-button">{t.cancel}</Dialog.Close>
            <Dialog.Close className="croft-button" data-kind="primary" onClick={(e) => {
              if (note.trim()) return onConfirm(note.trim())
              e.preventBaseUIHandler()
              setEmpty(true)
              e.currentTarget.closest('.croft-dialog')?.querySelector('input')?.focus()
            }}>{confirm}</Dialog.Close>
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
      {face && (
        <Tipped text={face.disabled}>
          <AlertDialog.Trigger className="croft-button" data-kind={danger ? 'danger' : 'secondary'} aria-disabled={face.disabled ? true : undefined} onClick={(e) => { if (face.disabled) e.preventBaseUIHandler() }}>{face.icon}{face.label}</AlertDialog.Trigger>
        </Tipped>
      )}
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="croft-backdrop" />
        <AlertDialog.Popup className="croft-dialog" finalFocus={back}>
          <AlertDialog.Title>{title}</AlertDialog.Title>
          <AlertDialog.Description>{detail}</AlertDialog.Description>
          {typeToConfirm && <TextField label={typeToConfirm.label} value={typed} onChange={setTyped} />}
          <div className="croft-actions">
            <AlertDialog.Close className="croft-button">{t.cancel}</AlertDialog.Close>
            <Tipped text={locked && `${t.typeFirst} ${typeToConfirm.text}`}>
              <AlertDialog.Close className="croft-button" data-kind={danger ? 'destroy' : 'primary'} aria-disabled={locked || undefined} onClick={(e) => { if (locked) e.preventBaseUIHandler(); else onConfirm() }}>{confirm}</AlertDialog.Close>
            </Tipped>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}

/** An action that has to say why: a dialog with one text field. @beta */
export function NoteButton({ label, icon, disabled, ...note }: Face & Note) {
  return <AskNote face={{ label, icon, disabled }} {...note} />
}
/** For what cannot be undone or touches many things. `danger` makes it red, only for what destroys or overwrites.
 *  `typeToConfirm` asks for the object's name. @beta */
export function ConfirmButton({ label, icon, disabled, ...question }: Face & Danger & Question) {
  return <AskConfirm face={{ label, icon, disabled }} {...question} />
}
