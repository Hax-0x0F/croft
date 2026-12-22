import { Menu } from '@base-ui/react/menu'
import { Popover } from '@base-ui/react/popover'
import { Tooltip } from '@base-ui/react/tooltip'
import { Bell, ChevronRight, CircleHelp, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactElement, type ReactNode, type RefObject } from 'react'
import { Glyph, Meter } from './content'
import { useCurrentInView, useCurrentPlace, useNoticed } from './motion'
import { MenuList, type MenuItem } from './overlays'
import { ActionButton } from './button'
import { AppName, Frame, GiveWay, markMoved, useMedia, usePhone } from './screen'
import { SidePanel, useRoomBelow } from './side'
import { useTexts } from './texts'
import type { UpTo5 } from './types'

export type NavItem = { href: string; label: string; icon: ReactNode }
export type NavGroup = { title: string; items: readonly NavItem[] }
/** `note` says where and when. `href` leads to the place where it can be fixed. */
export type Notice = { id: string; tone: 'bad' | 'warn' | 'off'; text: string; note?: string; href?: string }
/** Work that runs longer than anyone looks at it, such as a copy or an update. When it ends, the app takes it away and
 *  puts its result into the notices. */
export type Work = { id: string; label: string
  /** From 0 to 100. Leave it out when nobody knows. */
  percent?: number
  /** How long it still takes, or what it does now. */
  note?: string
  /** The page of the thing it works on. */
  href?: string
  onStop?: () => void }
/** `since` is the time of the data on screen, as the app writes a time. */
export type Lost = { since: string; onRetry: () => void
  /** Trying now. */
  busy?: boolean }
export type HelpItem = { title: string; text: string }
export type Account = { name: string; role?: string; items: readonly MenuItem[] }

const WEIGHT = { bad: 0, warn: 1, off: 2 }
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

/** Says on every screen that the data is old. Croft does not know which buttons need the connection: the app switches
 *  them off. */
function LostBar({ since, onRetry, busy }: Lost) {
  const t = useTexts()
  const bar = useRef<HTMLDivElement>(null)
  useRoomBelow(bar, '--lost')
  return <div className="croft-toast croft-lost" ref={bar}><Glyph tone="warn" /><p>{t.lost} {since}</p><ActionButton action={{ label: t.connect, onPress: onRetry, busy }} /></div>
}

/** One long work in the list under the bell. */
function Running({ work: { label, percent, note, href, onStop }, follow }: { work: Work; follow: (href: string) => void }) {
  const t = useTexts()
  const name = percent === undefined ? <span>{label}</span> : <Meter label={label} value={percent} max={100} text={`${Math.floor(percent)} %`} limits={false} />
  return (
    <li className="croft-running">
      {href ? <a href={href} onClick={() => follow(href)}>{name}</a> : name}
      {(note || onStop) && <div><small>{note}</small>{onStop && <button type="button" className="croft-button" aria-label={`${t.stop}: ${label}`} onClick={onStop}>{t.stop}</button>}</div>}
    </li>
  )
}

/** The bell and the list it opens: what runs now, then everything that waits for a person, worst first. */
function Bells({ notices, work, corner }: { notices: readonly Notice[]; work: readonly Work[]; corner: RefObject<HTMLElement | null> }) {
  const t = useTexts()
  const sorted = notices.toSorted((a, b) => WEIGHT[a.tone] - WEIGHT[b.tone])
  const waiting = sorted.filter((n) => n.tone !== 'off').length
  const badge = useRef<HTMLSpanElement>(null)
  useNoticed(badge, String(waiting), false)
  const [open, setOpen] = useState(false)
  // After a notice that leads elsewhere the new screen takes the focus, not the bell.
  const left = useRef(false)
  const follow = (href: string) => { left.current = new URL(href, location.href).href !== location.href; setOpen(false) }
  return (
    <Popover.Root open={open} onOpenChange={(next) => { left.current = false; setOpen(next) }}>
      <Named name={t.notices}>
        <Popover.Trigger className="croft-icon" aria-label={`${t.notices}: ${waiting}${work.length ? `. ${t.running}: ${work.length}` : ''}`}>
          <Bell size={20} aria-hidden />
          {work.length > 0 && <svg className="croft-orbit" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="23" pathLength="100" /><circle cx="24" cy="24" r="23" pathLength="100" /></svg>}
          {waiting > 0 && <span ref={badge} className="croft-badge" data-tone={sorted[0].tone} aria-hidden="true">{waiting}</span>}
        </Popover.Trigger>
      </Named>
      <Popover.Portal>
        {/* In line with the end of the corner, not of the bell: a strip of the page's main button would show beside it. */}
        <Popover.Positioner anchor={corner} side="bottom" align="end" sideOffset={6} collisionPadding={8}>
          <Popover.Popup className="croft-popup croft-notices" finalFocus={() => !left.current}>
            <Popover.Title>{t.notices}</Popover.Title>
            {sorted.length + work.length === 0 ? <p>{t.nothing}</p> : (
              // Safari drops the list from what VoiceOver says when the list has no bullets, unless the role is given.
              <ul role="list">
                {work.map((w) => <Running key={w.id} work={w} follow={follow} />)}
                {sorted.map((n) => {
                  const body = <><Glyph tone={n.tone} /><span>{n.text}{n.note && <small>{n.note}</small>}</span>{n.href && <ChevronRight size={18} aria-hidden />}</>
                  return <li key={n.id}>{n.href ? <a href={n.href} data-tone={n.tone} onClick={() => follow(n.href!)}>{body}</a> : <div data-tone={n.tone}>{body}</div>}</li>
                })}
              </ul>
            )}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}

/** App frame. A sidebar on desktop that the person can fold to icons, a bottom bar on a phone. The top right corner
 *  holds what belongs to the whole app: notices, which open in a list under the bell, and help, which opens in the
 *  right column in the place of the details. The account is at the bottom of the sidebar, and on a phone, which has
 *  none, in the corner. */
export function Shell({ name, logo, nav, more = [], current, sidebar = 'open', notices, work = [], lost, help, account, children }: {
  name: string; logo?: ReactNode; nav: UpTo5<NavItem>; more?: readonly NavGroup[]; current: string
  /** How it starts; the person's own choice is remembered. A medium-wide window starts with icons. */
  sidebar?: 'open' | 'icons'
  notices?: readonly Notice[]
  /** What runs now for minutes or longer. The bell shows a ring, and its list the progress, on every screen. */
  work?: readonly Work[]
  /** Set while the panel has no connection. The app also switches off what cannot be sent. */
  lost?: Lost
  /** About the screen in view. This is the only place for explanations. */
  help?: readonly HelpItem[]
  account?: Account; children: ReactNode
}) {
  const t = useTexts()
  const main = useRef<HTMLElement>(null)
  const menu = useRef<HTMLElement>(null)
  const place = useCurrentPlace(menu, current)
  useCurrentInView(menu, current)
  useEffect(() => { addEventListener('hashchange', markMoved); return () => removeEventListener('hashchange', markMoved) }, [])

  const phone = usePhone()
  const [frame, setFrame] = useState<HTMLElement | null>(null)
  const bell = !!notices || work.length > 0
  const medium = useMedia('(width < 1100px)')
  const [chosen, choose] = useStored(`croft-sidebar:${name}`, sidebar)
  const [openMedium, setOpenMedium] = useState(false)
  const icons = !phone && (medium ? !openMedium : chosen === 'icons')
  const flip = () => (medium ? setOpenMedium(icons) : choose(icons ? 'open' : 'icons'))

  const [helping, setHelping] = useState(false)
  const opener = useRef<HTMLButtonElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const back = useRef(false)
  const corner = useRef<HTMLDivElement>(null)
  const covering = useMedia('(width < 1160px)')
  useEffect(() => {
    if (helping) heading.current?.focus({ preventScroll: true })
    else if (back.current) { back.current = false; opener.current?.focus() }
  }, [helping])
  const close = () => { back.current = true; setHelping(false) }
  const giveWay = useCallback(() => setHelping(false), [])

  const initials = account?.name.split(/[\s.]+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()

  const link = (n: NavItem) => {
    const props = { href: n.href, 'aria-current': n.href === current ? 'page' as const : undefined }
    return icons
      ? <Named key={n.href} name={n.label} side="right"><a {...props} aria-label={n.label}>{n.icon}</a></Named>
      : <a key={n.href} {...props}>{n.icon}{n.label}</a>
  }
  const buttons = (bell ? 1 : 0) + (help ? 1 : 0) + (account && phone ? 1 : 0)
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
      <MenuList
        items={account.items} side={phone ? 'bottom' : icons ? 'right' : 'top'} align={phone || icons ? 'end' : 'start'} offset={8}
        head={alone && <div className="croft-who"><strong>{account.name}</strong>{account.role && <span>{account.role}</span>}</div>}
      />
    </Menu.Root>
  )
  return (
    <Tooltip.Provider delay={250}>
      <div
        ref={setFrame} className="croft-shell" data-side={icons ? 'icons' : 'open'} data-help={helping || undefined} style={{ '--corner': `calc(${buttons} * (var(--target) + 4px) + 16px)` } as CSSProperties}
        onClickCapture={(e) => {
          const link = (e.target as Element).closest<HTMLAnchorElement>('a[href]')
          if (!link) return
          if (link.href !== location.href) markMoved()
          if (covering) setHelping(false)
        }}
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
        <main className="croft-main" ref={main} tabIndex={-1}><AppName value={name}><GiveWay value={giveWay}><Frame value={frame}>{children}</Frame></GiveWay></AppName></main>

        {buttons > 0 && (
          // On a phone help lies over the corner.
          <div className="croft-corner" ref={corner} inert={helping && phone}>
            {bell && <Bells notices={notices ?? []} work={work} corner={corner} />}
            {help && (
              <Named name={t.help}>
                <button type="button" className="croft-icon" ref={opener} aria-label={t.help} aria-expanded={helping} onClick={() => (helping ? close() : setHelping(true))}><CircleHelp size={20} aria-hidden /></button>
              </Named>
            )}
            {phone && accountMenu}
          </div>
        )}
        <div role="status">{lost && <LostBar {...lost} />}</div>
        {helping && help && (
          <SidePanel
            title={t.help} heading={heading}
            // Only this layer closes: an app may close the entry under it with the same key.
            onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); close() } }}
            end={<button type="button" className="croft-icon" aria-label={t.close} onClick={close}><X size={18} aria-hidden /></button>}
          >
            <dl className="croft-help">{help.map((h) => <div key={h.title}><dt>{h.title}</dt><dd>{h.text}</dd></div>)}</dl>
          </SidePanel>
        )}
      </div>
    </Tooltip.Provider>
  )
}
