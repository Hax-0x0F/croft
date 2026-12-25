// What an action on the selected rows did not do, row by row (docs/lists.md).
import { Dialog } from '@base-ui/react/dialog'
import type { RefObject } from 'react'
import { Facts } from './content'
import { useTexts } from './texts'

/** For an action that failed for some rows. `text` stands in the bar of selected rows, such as "3 of 6 assigned. 3 not
 *  assigned.", and a dialog with `title` lists each row with its reason. The app leaves these rows selected and no
 *  others, so that `onRetry` tries them again. It takes `failures` away while it tries, and gives what came of it. */
export type Failures = { text: string; title: string; items: readonly { name: string; reason: string }[]; onRetry: () => void }

/** Internal. `back` takes the focus when the dialog closes. */
export function FailureDialog({ failures: { title, items, onRetry }, open, onOpenChange, back }: {
  failures: Failures; open: boolean; onOpenChange: (open: boolean) => void; back: RefObject<HTMLElement | null>
}) {
  const t = useTexts()
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="croft-backdrop" />
        <Dialog.Popup className="croft-dialog" finalFocus={back}>
          <Dialog.Title>{title}</Dialog.Title>
          <Facts items={items.map((i) => [i.name, i.reason] as const)} />
          <div className="croft-actions">
            <Dialog.Close className="croft-button">{t.close}</Dialog.Close>
            <Dialog.Close className="croft-button" data-kind="primary" onClick={onRetry}>{t.retry}</Dialog.Close>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
