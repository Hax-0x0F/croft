// What works on a list: its search, filters and download. A `Workbench` and a `DataTable` draw them with this.
import { Dialog } from '@base-ui/react/dialog'
import { Search, SlidersHorizontal, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { ActionButton } from './button'
import { InSheet } from './controls'
import { DownloadButton, DownloadTool, type Download } from './download'
import { clearAll, Filters, inUse, SheetFilters, type AnyFilter } from './filter'
import { useTexts } from './texts'
import type { Action } from './types'

export type SearchBox = { label: string; value: string; onChange: (value: string) => void }

/** @beta */
export function SearchField({ label, value, onChange }: SearchBox) {
  return (
    <label className="croft-search">
      <Search size={16} aria-hidden />
      {/* An unseen copy of the hint gives the field its width: no engine but Chromium sizes a field to its hint. */}
      <span data-hint={label}><input type="search" size={1} aria-label={label} placeholder={label} value={value} onChange={(e) => onChange(e.target.value)} /></span>
    </label>
  )
}

/** Internal: what the search and the filters hide rows with. `view` changes with them, and `clear` is there while one
 *  of them hides something. */
export function narrowingOf(search: SearchBox | undefined, filters: readonly AnyFilter[] = []) {
  return {
    view: [search?.value ?? '', ...filters.map((f) => ('range' in f ? `${f.range?.from.getTime()}-${f.range?.to.getTime()}` : f.values.join()))].join('\n'),
    clear: search?.value.trim() || inUse(filters) > 0 ? () => { search?.onChange(''); clearAll(filters) } : undefined,
  }
}

type Row = {
  search?: SearchBox
  add?: Action & { icon: ReactNode }
  tools?: ReactNode
  filters?: readonly AnyFilter[]
  download?: Download
  /** The button of the entries that wait. */
  show?: Action
  /** How many rows the list shows now, for the button that closes the sheet. */
  count?: string
  /** The list puts its order into the sheet. */
  sorts: boolean
  setPlace: (el: HTMLElement | null) => void
}

/** On a phone: the search and the buttons in one row. The rest opens from the bottom, over the list. */
function PhoneTools({ search, add, tools, filters = [], download, count, sorts, setPlace }: Row) {
  const t = useTexts()
  const used = inUse(filters)
  // Without tools, filters and an order there is no button: a sheet called "Filters" would hold none.
  const sheet = !!tools || filters.length > 0 || sorts
  return (
    <>
      {search && <SearchField {...search} />}
      {sheet && (
        <Dialog.Root>
          <Dialog.Trigger className="croft-button"><SlidersHorizontal size={16} aria-hidden />{used ? `${t.filter}: ${used}` : t.filter}</Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Backdrop className="croft-backdrop" />
            <Dialog.Popup className="croft-sheet">
              <header><Dialog.Title>{t.filter}</Dialog.Title><Dialog.Close className="croft-icon" aria-label={t.close}><X size={18} aria-hidden /></Dialog.Close></header>
              <InSheet value={true}>
                <div>{tools}<SheetFilters filters={filters} /><div className="croft-order" ref={setPlace} /></div>
              </InSheet>
              <footer>
                <Dialog.Close className="croft-button" data-kind="primary">{count === undefined ? t.show : `${t.show}: ${count}`}</Dialog.Close>
                {used > 0 && <ActionButton action={{ label: t.clear, onPress: () => clearAll(filters) }} />}
              </footer>
            </Dialog.Popup>
          </Dialog.Portal>
        </Dialog.Root>
      )}
      {download && <DownloadButton {...download} iconOnly={!!search} />}
      {add && <ActionButton action={add} iconOnly />}
    </>
  )
}

/** Internal: what stands in a row of tools, or nothing when there is nothing to put there. */
export function toolRow(phone: boolean, row: Row) {
  const { search, add, tools, filters, download, show, sorts } = row
  if (phone) return (search || add || tools || filters || sorts || download) && <PhoneTools {...row} />
  // Always there, so that the first new entry does not push the filters aside.
  return (search || add || tools || filters || show || download) && <>{add && <ActionButton action={add} />}{search && <SearchField {...search} />}{tools}{show && <ActionButton action={show} />}{filters && <Filters filters={filters} />}{download && <DownloadTool {...download} />}</>
}
