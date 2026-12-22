import { Menu } from '@base-ui/react/menu'
import { Tooltip } from '@base-ui/react/tooltip'
import { Bell, ChevronRight, CircleHelp, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react'
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactElement, type ReactNode } from 'react'
import { Glyph } from './content'
import { useCurrentPlace, useNoticed } from './motion'
import type { MenuItem } from './overlays'
import { AppName, markMoved } from './screen'
import { useTexts } from './texts'
import type { UpTo5 } from './types'

export type NavItem = { href: string; label: string; icon: ReactNode }
export type NavGroup = { title: string; items: readonly NavItem[] }
/** `note` says where and when. `href` leads to the place where it can be fixed. */
export type Notice = { id: string; tone: 'bad' | 'warn' | 'off'; text: string; note?: string; href?: string }
export type HelpItem = { title: string; text: string }
export type Account = { name: string; role?: string; items: readonly MenuItem[] }

const WEIGHT = { bad: 0, warn: 1, off: 2 }
const useMedia = (query: string) => useSyncExternalStore(
  (changed) => { const m = matchMedia(query); m.addEventListener('change', changed); return () => m.removeEventListener('change', changed) },
  () => matchMedia(query).matches,
)
function useStored(key: string, initial: string) {
  const [value, setValue] = useState(() => { try { return localStorage.getItem(key) ?? initial } catch { return initial } })
  return [value, (next: string) => { setValue(next); try { localStorage.setItem(key, next) } catch { /* storage off: this visit only */ } }] as const
}

/** The name of an icon-only control, on hover and focus. */
function Named({ name, side = 'bottom', children }: { name: string; side?: 'bottom' | 'right'; children: ReactElement }) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger render={children} />
      <Tooltip.Portal><Tooltip.Positioner side={side} sideOffset={8}><Tooltip.Popup className="croft-tip">{name}</Tooltip.Popup></Tooltip.Positioner></Tooltip.Portal>
    </Tooltip.Root>
  )
}

/** App frame. A sidebar on desktop that the person can fold to icons, a bottom bar on a phone. The top right corner
 *  holds what belongs to the whole app: notices and help, which open in one column. The account is at the bottom of
 *  the sidebar, and on a phone, which has none, in the corner. */
export function Shell({ name, logo, nav, more = [], current, sidebar = 'open', notices, help, account, children }: {
  name: string; logo?: ReactNode; nav: UpTo5<NavItem>; more?: readonly NavGroup[]; current: string
  /** How it starts; the person's own choice is remembered. A medium-wide window starts with icons. */
  sidebar?: 'open' | 'icons'
  notices?: readonly Notice[]
  /** About the screen in view. This is the only place for explanations. */
  help?: readonly HelpItem[]
  account?: Account; children: ReactNode
}) {
  const t = useTexts()
  const main = useRef<HTMLElement>(null)
  const menu = useRef<HTMLElement>(null)
  const place = useCurrentPlace(menu, current)
  useEffect(() => { addEventListener('hashchange', markMoved); return () => removeEventListener('hashchange', markMoved) }, [])

  const phone = useMedia('(width < 720px)')
  const medium = useMedia('(width < 1100px)')
  const [chosen, choose] = useStored(`croft-sidebar:${name}`, sidebar)
  const [openMedium, setOpenMedium] = useState(false)
  const icons = !phone && (medium ? !openMedium : chosen === 'icons')
  const flip = () => (medium ? setOpenMedium(icons) : choose(icons ? 'open' : 'icons'))

  const [panel, setPanel] = useState<'notices' | 'help'>()
  const opener = useRef<HTMLButtonElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const covering = useMedia('(width < 1160px)')
  useEffect(() => { if (panel) heading.current?.focus({ preventScroll: true }) }, [panel])
  const close = () => { setPanel(undefined); opener.current?.focus() }
  const toggle = (which: 'notices' | 'help', button: HTMLButtonElement) => { opener.current = button; setPanel(panel === which ? undefined : which) }

  const initials = account?.name.split(/[\s.]+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()
  const sorted = notices?.toSorted((a, b) => WEIGHT[a.tone] - WEIGHT[b.tone]) ?? []
  const waiting = sorted.filter((n) => n.tone !== 'off').length
  const badge = useRef<HTMLSpanElement>(null)
  useNoticed(badge, String(waiting), false)

  const link = (n: NavItem) => {
    const props = { href: n.href, 'aria-current': n.href === current ? 'page' as const : undefined }
    return icons
      ? <Named key={n.href} name={n.label} side="right"><a {...props} aria-label={n.label}>{n.icon}</a></Named>
      : <a key={n.href} {...props}>{n.icon}{n.label}</a>
  }
  const buttons = (notices ? 1 : 0) + (help ? 1 : 0) + (account && phone ? 1 : 0)
  const alone = phone || icons
  const person = account && (
    <Menu.Trigger className="croft-account" aria-label={alone ? `${initials}, ${t.account}: ${account.name}` : undefined}>
      <span className="croft-avatar" aria-hidden="true">{initials}</span>
      {!alone && <span className="croft-account-name"><span className="croft-only">{t.account}: </span>{account.name}{account.role && <small>{account.role}</small>}</span>}
    </Menu.Trigger>
  )
  const accountMenu = account && person && (
    <Menu.Root>
      {icons ? <Named name={account.name} side="right">{person}</Named> : person}
      <Menu.Portal>
        <Menu.Positioner side={phone ? 'bottom' : icons ? 'right' : 'top'} sideOffset={8} align={phone || icons ? 'end' : 'start'}>
          <Menu.Popup className="croft-popup">
            {alone && <div className="croft-who"><strong>{account.name}</strong>{account.role && <span>{account.role}</span>}</div>}
            {account.items.map((i) => <Menu.Item key={i.label} className="croft-item" data-danger={i.danger || undefined} onClick={i.onPress}>{i.label}</Menu.Item>)}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
  return (
    <Tooltip.Provider delay={250}>
      <div
        className="croft-shell" data-side={icons ? 'icons' : 'open'} data-panel={panel} style={{ '--corner': panel && !covering ? '0px' : `calc(${buttons} * (var(--control) + 4px) + 16px)` } as CSSProperties}
        onClickCapture={(e) => { if ((e.target as Element).closest('a[href]')) { markMoved(); if (covering) setPanel(undefined) } }}
      >
        <button type="button" className="croft-button croft-skip" onClick={() => main.current?.focus()}>{t.skip}</button>
        <aside className="croft-side">
          <div className="croft-brand">
            {logo}<span>{name}</span>
            <Named name={icons ? t.unfold : t.fold} side="right">
              <button type="button" className="croft-icon" aria-label={icons ? t.unfold : t.fold} onClick={flip}>{icons ? <PanelLeftOpen size={18} aria-hidden /> : <PanelLeftClose size={18} aria-hidden />}</button>
            </Named>
          </div>
          <nav className="croft-nav" ref={menu} aria-label={name} data-many={more.length > 0 || undefined}>
            {place && <span className="croft-nav-mark" style={{ width: place.w, height: place.h, transform: `translate(${place.x}px, ${place.y}px)` }} />}
            {nav.map(link)}
            {more.map((g) => (
              <div key={g.title} className="croft-nav-group" role="group" aria-label={g.title}><p aria-hidden="true">{g.title}</p>{g.items.map(link)}</div>
            ))}
          </nav>
          {!phone && accountMenu}
        </aside>
        <main className="croft-main" ref={main} tabIndex={-1}><AppName value={name}>{children}</AppName></main>

        {buttons > 0 && (
          <div className="croft-corner">
            {notices && (
              <Named name={t.notices}>
                <button type="button" className="croft-icon" aria-label={`${t.notices}: ${waiting}`} aria-expanded={panel === 'notices'} onClick={(e) => toggle('notices', e.currentTarget)}>
                  <Bell size={20} aria-hidden />
                  {waiting > 0 && <span ref={badge} className="croft-badge" data-tone={sorted[0].tone} aria-hidden="true">{waiting}</span>}
                </button>
              </Named>
            )}
            {help && (
              <Named name={t.help}>
                <button type="button" className="croft-icon" aria-label={t.help} aria-expanded={panel === 'help'} onClick={(e) => toggle('help', e.currentTarget)}><CircleHelp size={20} aria-hidden /></button>
              </Named>
            )}
            {phone && accountMenu}
          </div>
        )}
        {panel && (
          <aside className="croft-panel" aria-label={panel === 'help' ? t.help : t.notices} onKeyDown={(e) => { if (e.key === 'Escape') close() }}>
            <header>
              <h2 ref={heading} tabIndex={-1}>{panel === 'help' ? t.help : t.notices}</h2>
              <button type="button" className="croft-icon" aria-label={t.close} onClick={close}><X size={18} aria-hidden /></button>
            </header>
            {panel === 'help'
              ? <dl className="croft-help">{help?.map((h) => <div key={h.title}><dt>{h.title}</dt><dd>{h.text}</dd></div>)}</dl>
              : sorted.length === 0 ? <p className="croft-panel-none">{t.nothing}</p> : (
                <ul className="croft-feed">
                  {sorted.map((n) => {
                    const body = <><Glyph tone={n.tone} /><span>{n.text}{n.note && <small>{n.note}</small>}</span>{n.href && <ChevronRight size={18} aria-hidden />}</>
                    return <li key={n.id}>{n.href ? <a href={n.href} data-tone={n.tone}>{body}</a> : <div data-tone={n.tone}>{body}</div>}</li>
                  })}
                </ul>
              )}
          </aside>
        )}
      </div>
    </Tooltip.Provider>
  )
}
