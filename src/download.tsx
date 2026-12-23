import { Menu as BaseMenu } from '@base-ui/react/menu'
import { ChevronDown, Download as Down, LoaderCircle } from 'lucide-react'
import { useContext, useState } from 'react'
import { Glyph } from './content'
import { MenuList } from './overlays'
import { LangContext, useTexts } from './texts'
import { Tipped } from './tip'

/** The export of a list. The app makes the file. Leave it out while the list is loading or did not load. */
export type Download = {
  /** How many rows the list shows now, with its search and filters. */
  shown: number
  /** How many rows it has without them. */
  all: number
  onDownload: (what: 'shown' | 'all') => void
  /** The file is being made. */
  busy?: boolean
  /** Why there is no file: what happened and what to do. */
  error?: string
}

/** Internal: what a screen reader hears while the file is made, and why there is none. It is there before it has
 *  anything to say, so that a screen reader hears what comes into it. */
export function DownloadStatus({ busy, error, className }: Pick<Download, 'busy' | 'error'> & { className?: string }) {
  const t = useTexts()
  return (
    <div role="status" className={className}>
      {busy ? <span className="croft-only">{t.preparing}</span> : error && <p className="croft-status" data-tone="bad" data-form="sentence"><Glyph tone="bad" />{error}</p>}
    </div>
  )
}

/** Internal: "Download" of a list. While filters hide rows it is a menu that asks what to take, and otherwise one
 *  button. While the file is made it turns and keeps the focus. The `DownloadStatus` beside it says how it went. */
export function DownloadButton({ shown, all, onDownload, busy }: Download) {
  const t = useTexts()
  const lang = useContext(LangContext)
  const [open, setOpen] = useState(false)
  const number = (n: number) => n.toLocaleString(lang)
  const none = !busy && all === 0 && t.nothingToDownload
  const face = <>{busy ? <LoaderCircle className="croft-turning" size={16} aria-hidden /> : <Down size={16} aria-hidden />}{t.download}</>
  return shown === all || all === 0 ? (
    <Tipped text={none}>
      <button type="button" className="croft-button croft-download-button" data-busy={busy || undefined} aria-disabled={busy || none ? true : undefined} onClick={() => { if (!busy && !none) onDownload('all') }}>
        {face}{all > 0 && ` (${number(all)})`}
      </button>
    </Tipped>
  ) : (
    <BaseMenu.Root open={open && !busy} onOpenChange={(next) => setOpen(next && !busy)}>
      <BaseMenu.Trigger className="croft-button croft-download-button" data-busy={busy || undefined} aria-disabled={busy || undefined}>{face}<ChevronDown size={16} aria-hidden /></BaseMenu.Trigger>
      <MenuList align="end" items={[
        { label: `${t.shown} (${number(shown)})`, disabled: shown === 0 && t.noMatch, onPress: () => onDownload('shown') },
        { label: `${t.everything} (${number(all)})`, onPress: () => onDownload('all') },
      ]} />
    </BaseMenu.Root>
  )
}

/** Internal: the button with its status, for a row of tools and a sheet. */
export function DownloadTool(props: Download) {
  return <div className="croft-download"><DownloadButton {...props} /><DownloadStatus busy={props.busy} error={props.error} /></div>
}
