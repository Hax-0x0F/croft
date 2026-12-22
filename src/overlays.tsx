import { AlertDialog } from '@base-ui/react/alert-dialog'
import { Dialog } from '@base-ui/react/dialog'
import { Menu as BaseMenu } from '@base-ui/react/menu'
import { ChevronDown } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { TextField } from './controls'
import { useTexts } from './texts'

export type MenuItem = { label: string; onPress: () => void; danger?: boolean }
/** Actions used rarely. Frequent ones stay visible as buttons. */
export function Menu({ label, items }: { label: string; items: readonly MenuItem[] }) {
  return (
    <BaseMenu.Root>
      <BaseMenu.Trigger className="croft-button">{label}<ChevronDown size={18} aria-hidden /></BaseMenu.Trigger>
      <BaseMenu.Portal>
        <BaseMenu.Positioner sideOffset={4} align="end">
          <BaseMenu.Popup className="croft-popup">
            {items.map((i) => <BaseMenu.Item key={i.label} className="croft-item" data-danger={i.danger || undefined} onClick={i.onPress}>{i.label}</BaseMenu.Item>)}
          </BaseMenu.Popup>
        </BaseMenu.Positioner>
      </BaseMenu.Portal>
    </BaseMenu.Root>
  )
}

/** An action that has to say why: a dialog with one text field. */
export function NoteButton({ label, icon, title, field, hint, confirm, onConfirm }: {
  label: string; icon?: ReactNode; title: string; field: string; hint?: string; confirm: string; onConfirm: (note: string) => void
}) {
  const t = useTexts()
  const [note, setNote] = useState('')
  return (
    <Dialog.Root onOpenChange={() => setNote('')}>
      <Dialog.Trigger className="croft-button">{icon}{label}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="croft-backdrop" />
        <Dialog.Popup className="croft-dialog">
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

/** For what cannot be undone, and only for that. `typeToConfirm` asks for the object's name. */
export function ConfirmButton({ label, icon, title, detail, confirm, typeToConfirm, onConfirm }: {
  label: string; icon?: ReactNode; title: string; detail: string; confirm: string
  typeToConfirm?: { label: string; text: string }; onConfirm: () => void
}) {
  const t = useTexts()
  const [typed, setTyped] = useState('')
  const locked = typeToConfirm !== undefined && typed !== typeToConfirm.text
  return (
    <AlertDialog.Root onOpenChange={() => setTyped('')}>
      <AlertDialog.Trigger className="croft-button" data-kind="danger">{icon}{label}</AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="croft-backdrop" />
        <AlertDialog.Popup className="croft-dialog">
          <AlertDialog.Title>{title}</AlertDialog.Title>
          <AlertDialog.Description>{detail}</AlertDialog.Description>
          {typeToConfirm && <TextField label={typeToConfirm.label} value={typed} onChange={setTyped} />}
          <div className="croft-actions">
            <AlertDialog.Close className="croft-button">{t.cancel}</AlertDialog.Close>
            <AlertDialog.Close className="croft-button" data-kind="destroy" disabled={locked} onClick={onConfirm}>{confirm}</AlertDialog.Close>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}
