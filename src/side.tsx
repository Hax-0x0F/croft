import { Menu as BaseMenu } from '@base-ui/react/menu'
import { ChevronDown, ChevronLeft } from 'lucide-react'
import { useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { ActionButton } from './button'
import { AskConfirm, AskNote, MenuList, type Danger, type Note, type Question } from './overlays'
import { useTexts } from './texts'
import type { Action } from './types'

/** Tells the shell how much room something at the bottom takes, so that nothing else there covers it. */
export function useRoomBelow(ref: RefObject<HTMLElement | null>, name: '--bar' | '--toast' | '--foot' | '--editfoot' | '--tray' | '--fresh') {
  useLayoutEffect(() => {
    const el = ref.current!
    const shell = el.closest<HTMLElement>('.croft-shell')
    if (!shell) return
    const observer = new ResizeObserver(() => shell.style.setProperty(name, `${el.offsetHeight && el.offsetHeight + 16}px`))
    observer.observe(el)
    return () => { observer.disconnect(); shell.style.removeProperty(name) }
  }, [ref, name])
}

/** Tells the shell what stands in the right column, so that the layout makes room for it: details beside a list,
 *  details over it, or the column of a map. Not a `:has()` in the CSS: in Safari the room stayed after the column left. */
export function useColumn(ref: RefObject<HTMLElement | null>, column: 'details' | 'over' | 'map' | undefined) {
  useLayoutEffect(() => {
    const shell = ref.current?.closest<HTMLElement>('.croft-shell')
    if (!shell || !column) return
    shell.dataset.column = column
    return () => { delete shell.dataset.column }
  }, [ref, column])
}

/** Internal: the one right column, for details, for a map and for help. White, from the top of the window to its
 *  bottom and right edge. Its title and its actions stay in view while the body scrolls. */
export function SidePanel({ title, heading, status, back, end, foot, open, editing, onKeyDown, children }: {
  title: string; heading?: RefObject<HTMLHeadingElement | null>; status?: ReactNode; back?: { label: string; onPress: () => void }
  /** The button in its top right corner. */
  end?: ReactNode; foot?: ReactNode; open?: boolean
  /** Fields, which lie over the details of the same thing and under help. */
  editing?: boolean; onKeyDown?: (e: React.KeyboardEvent) => void; children: ReactNode
}) {
  return (
    <aside className="croft-panel" data-editing={editing || undefined} data-open={open || undefined} aria-label={title} onKeyDown={onKeyDown}>
      <header className="croft-panel-head">
        <div>
          {back && <button type="button" className="croft-back" onClick={back.onPress}><ChevronLeft size={18} aria-hidden />{back.label}</button>}
          <h2 ref={heading} tabIndex={heading && -1}>{title}</h2>{status}
        </div>
        {end}
      </header>
      <div className="croft-panel-body">{children}</div>
      {foot}
    </aside>
  )
}

type Face = Pick<Action, 'label' | 'icon' | 'disabled'>
/** What can be done with the thing in the column: run or open something, or first ask for a reason (`note`) or a
 *  confirmation (`question`). `danger` is for what destroys or overwrites, and a question has to say it. */
export type SideAction =
  | (Action & { danger?: boolean; note?: never; question?: never })
  | (Face & { note: Note; question?: never; onPress?: never; href?: never })
  | (Face & Danger & { question: Question; note?: never; onPress?: never; href?: never })

const MOST = 2
const kind = (a: SideAction, first: boolean) => (first ? 'primary' : 'danger' in a && a.danger ? 'danger' : 'secondary')

/** Internal: the actions in one row. Two stay in view and the rest go to a menu. When they do not fit, the icons go
 *  first, because the word carries the action, and then the second button. */
export function SideFoot({ primary, actions }: { primary?: Action; actions: readonly SideAction[] }) {
  const t = useTexts()
  const foot = useRef<HTMLElement>(null)
  const ruler = useRef<HTMLDivElement>(null)
  const more = useRef<HTMLButtonElement>(null)
  const [fit, setFit] = useState<'all' | 'words' | 'one'>('all')
  const [asked, setAsked] = useState<{ action: SideAction; open: boolean }>()
  useRoomBelow(foot, '--foot')
  useLayoutEffect(() => {
    const [row, full] = [foot.current!, ruler.current!]
    const measure = () => {
      const style = getComputedStyle(row)
      const room = row.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
      const icons = [...full.querySelectorAll('svg:first-child')].reduce((sum, icon) => sum + icon.clientWidth + parseFloat(getComputedStyle(icon.parentElement!).columnGap), 0)
      setFit(full.offsetWidth <= room ? 'all' : full.offsetWidth - icons <= room ? 'words' : 'one')
    }
    const observer = new ResizeObserver(measure)
    observer.observe(row)
    observer.observe(full)
    return () => observer.disconnect()
  }, [])

  const all: readonly SideAction[] = primary ? [primary, ...actions] : actions
  const [seen, rest] = fit === 'one' ? [all.slice(0, 1), all.slice(1)] : [all.slice(0, MOST), all.slice(MOST)]
  // A pressed button can leave or switch off. The focus then goes to the next one, unless the app has moved it.
  const settle = () => requestAnimationFrame(() => {
    const at = document.activeElement
    if (at === document.body || at?.matches('.croft-panel-foot :disabled')) foot.current?.querySelector<HTMLElement>('button:enabled:not([aria-disabled]), a')?.focus({ preventScroll: true })
  })
  const run = (action: Action) => (action.onPress ? { ...action, onPress: () => { action.onPress(); settle() } } : action)
  // The newest action of that name, because the app may have drawn it again since the press.
  const ask = asked && (all.find((a) => a.label === asked.action.label) ?? asked.action)
  const dialog = { open: asked?.open ?? false, onOpenChange: (open: boolean) => setAsked((a) => a && { ...a, open }), back: more }
  return (
    <footer className="croft-panel-foot" ref={foot} data-words={fit === 'words' || undefined}>
      <div className="croft-panel-ruler" ref={ruler} aria-hidden="true">
        {all.slice(0, MOST).map((a) => <span key={a.label} className="croft-button">{a.icon}{a.label}</span>)}
        {all.length > MOST && <span className="croft-button"><span>{t.more}</span><ChevronDown size={16} /></span>}
      </div>
      {seen.map((a) => (a.note
        ? <AskNote key={a.label} face={a} {...a.note} />
        : a.question ? <AskConfirm key={a.label} face={a} danger={a.danger} {...a.question} /> : <ActionButton key={a.label} action={run(a)} kind={kind(a, a === primary)} />))}
      {rest.length > 0 && (
        <BaseMenu.Root>
          <BaseMenu.Trigger className="croft-button" ref={more}><span>{t.more}</span><ChevronDown size={16} aria-hidden /></BaseMenu.Trigger>
          <MenuList align="end" items={rest.map((a) => {
            const danger = kind(a, false) === 'danger'
            if (a.note || a.question) return { label: a.label, icon: a.icon, disabled: a.disabled, danger, onPress: () => setAsked({ action: a, open: true }) }
            return { ...run(a), danger }
          })} />
        </BaseMenu.Root>
      )}
      {ask?.note && <AskNote {...dialog} {...ask.note} />}
      {ask?.question && <AskConfirm {...dialog} danger={ask.danger} {...ask.question} />}
    </footer>
  )
}
