import { Menu as BaseMenu } from '@base-ui/react/menu'
import { ChevronDown, Download as Down, LoaderCircle } from 'lucide-react'
import { useContext, useState } from 'react'
import { Glyph } from './content'
import { numberText } from './format'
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
 *  button. While the file is made it turns and keeps the focus. A `DownloadStatus` says how it went. With `iconOnly`
 *  the word and the number are only its name. */
export function DownloadButton({ shown, all, onDownload, busy, iconOnly }: Download & { iconOnly?: boolean }) {
  const t = useTexts()
  const lang = useContext(LangContext)
  const [open, setOpen] = useState(false)
  const number = (n: number) => numberText(n, lang)
  const none = !busy && all === 0 && t.nothingToDownload
  const icon = busy ? <LoaderCircle className="croft-turning" size={16} aria-hidden /> : <Down size={16} aria-hidden />
  const one = all > 0 ? `${t.download} (${number(all)})` : t.download
  return shown === all || all === 0 ? (
    <Tipped text={none}>
      <button type="button" className="croft-button croft-download-button" aria-label={iconOnly ? one : undefined} data-busy={busy || undefined} aria-disabled={busy || none ? true : undefined} onClick={() => { if (!busy && !none) onDownload('all') }}>
        {iconOnly ? icon : <>{icon}{one}</>}
      </button>
    </Tipped>
  ) : (
    <BaseMenu.Root open={open && !busy} onOpenChange={(next) => setOpen(next && !busy)}>
      <BaseMenu.Trigger className="croft-button croft-download-button" aria-label={iconOnly ? t.download : undefined} data-busy={busy || undefined} aria-disabled={busy || undefined}>{icon}{!iconOnly && <>{t.download}<ChevronDown size={16} aria-hidden /></>}</BaseMenu.Trigger>
      <MenuList align="end" items={[
        { label: `${t.shown} (${number(shown)})`, disabled: shown === 0 && t.noMatch, onPress: () => onDownload('shown') },
        { label: `${t.everything} (${number(all)})`, onPress: () => onDownload('all') },
      ]} />
    </BaseMenu.Root>
  )
}

/** Internal: the button with its status, for the row of tools of a wide screen. */
export function DownloadTool(props: Download) {
  return <div className="croft-download"><DownloadButton {...props} /><DownloadStatus busy={props.busy} error={props.error} /></div>
}
