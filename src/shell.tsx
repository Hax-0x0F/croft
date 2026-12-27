import { Dialog } from '@base-ui/react/dialog'
import { Menu } from '@base-ui/react/menu'
import { Popover } from '@base-ui/react/popover'
import { Tooltip } from '@base-ui/react/tooltip'
import { Bell, ChevronRight, CircleHelp, Ellipsis, LoaderCircle, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react'
import { useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactElement, type ReactNode, type RefObject } from 'react'
import { Glyph, Meter } from './content'
import { Cut, isLongText } from './cut'
import { percentText } from './format'
import { useCurrentPlace, useNoticed } from './motion'
import { MenuList, type MenuItem } from './overlays'
import { EndingRow, Ended, initialsOf, type Session } from './session'
import { ActionButton } from './button'
import { Still, Time } from './moment'
import { AppName, Frame, GiveWay, markMoved, Tray, useLeft, useMedia, usePhone } from './screen'
import { PanelSearch, type SearchEntry } from './search'
import { SidePanel, useRoomBelow } from './side'
import { LangContext, useTexts } from './texts'
import { Tipped } from './tip'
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
/** `since` is the time of the data on screen. */
export type Lost = { since: Date; onRetry: () => void
  /** Trying now. */
  busy?: boolean }
export type HelpItem = { title: string; text: string }
export type Account = { name: string; role?: string; items: readonly MenuItem[] }

const WEIGHT = { bad: 0, warn: 1, off: 2 }
/** The most places of the bar at the bottom of a phone, "More" counted, so that it never scrolls sideways. */
const PLACES = 5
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
function LostRow({ since, onRetry, busy, onLeft }: Lost & { onLeft?: () => void }) {
  const t = useTexts()
  useLeft(onLeft)
  return <div className="croft-tray-row croft-lost"><Glyph tone="warn" /><p>{t.lost} <Time value={since} since /></p><div><ActionButton action={{ label: t.connect, onPress: onRetry, busy }} /></div></div>
}

/** One long work in the list of running work. */
function Running({ work: { label, percent, note, href, onStop }, follow }: { work: Work; follow: (href: string) => void }) {
  const t = useTexts()
  const lang = useContext(LangContext)
  const name = percent === undefined ? <span>{label}</span> : <Meter label={label} value={percent} max={100} text={percentText(Math.floor(percent), lang)} limits={false} />
  return (
    <li className="croft-running">
      {href ? <a href={href} onClick={() => follow(href)}>{name}</a> : name}
      {(note || onStop) && <div><small>{note}</small>{onStop && <button type="button" className="croft-button" aria-label={`${t.stop}: ${label}`} onClick={onStop}>{t.stop}</button>}</div>}
    </li>
  )
}

/** After a press that leads elsewhere the new screen takes the focus, not the button of the list. */
function useFollow(close: () => void) {
  const left = useRef(false)
  return [left, (href: string) => { left.current = new URL(href, location.href).href !== location.href; close() }] as const
}

/** Tab past an end of a list of the corner closes it, and the library under it would send the focus on to whatever
 *  follows the button, in a panel without help to the start of the page. The focus goes back to the button. */
function useTabBack(button: RefObject<HTMLButtonElement | null>) {
  const tabbed = useRef(false)
  return {
    onKeyDown: (e: { key: string }) => { tabbed.current = e.key === 'Tab' },
    // After the library has moved the focus on. A list that closes for another reason keeps its own way back.
    closed: (reason: string) => { if (tabbed.current && reason === 'focus-out') setTimeout(() => button.current?.focus()); tabbed.current = false },
  }
}

/** The last place of the bar of a phone, "More": the entries that the bar does not take and the account, in a sheet
 *  from the bottom. */
function MorePlaces({ first, groups, current, account, initials, main }: {
  first: readonly NavItem[]; groups: readonly NavGroup[]; current: string
  account?: Account; initials?: string; main: RefObject<HTMLElement | null>
}) {
  const t = useTexts()
  const [open, setOpen] = useState(false)
  const [left, follow] = useFollow(() => setOpen(false))
  const trigger = useRef<HTMLButtonElement>(null)
  const here = [...first, ...groups.flatMap((g) => g.items)].some((n) => n.href === current)
  const link = (n: NavItem) => <a key={n.href} href={n.href} aria-current={n.href === current ? 'page' : undefined} onClick={() => follow(n.href)}>{n.icon}<Cut text={n.label} /></a>
  const item = ({ label, icon, disabled, danger, href, onPress }: MenuItem) => {
    const look = { 'data-danger': danger || undefined, children: <>{icon}{label}</> }
    if (disabled) return <Tipped key={label} text={disabled}><button type="button" aria-disabled="true" {...look} /></Tipped>
    if (href !== undefined) return <a key={label} href={href} onClick={() => follow(href)} {...look} />
    // The focus is on "More" before the action runs, so a dialog that it opens gives the focus back there.
    return <button key={label} type="button" onClick={() => { setOpen(false); trigger.current?.focus(); onPress() }} {...look} />
  }
  // A question about unsaved fields gives the focus back to the entry that was pressed, which has left with the sheet.
  // Then the new screen takes it. The wait is for the sheet to leave the page.
  const settle = (shown: boolean) => {
    if (shown || !left.current) return
    setTimeout(() => { if (document.activeElement === document.body) (main.current?.querySelector<HTMLElement>('h1[tabindex]') ?? main.current)?.focus({ preventScroll: true }) }, 200)
  }
  return (
    <Dialog.Root open={open} onOpenChange={(next) => { left.current = false; setOpen(next) }} onOpenChangeComplete={settle}>
      <Dialog.Trigger ref={trigger} aria-current={here || undefined}><Ellipsis size={20} aria-hidden />{t.more}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="croft-backdrop" />
        {/* Not a function: with one the library takes the focus back even from where an action has moved it. */}
        <Dialog.Popup className="croft-sheet croft-places" finalFocus={!left.current}>
          <header><Dialog.Title>{t.more}</Dialog.Title><Dialog.Close className="croft-icon" aria-label={t.close}><X size={18} aria-hidden /></Dialog.Close></header>
          <div>
            {first.map(link)}
            {groups.map((g) => <div key={g.title} role="group" aria-label={g.title}><p aria-hidden="true">{g.title}</p>{g.items.map(link)}</div>)}
            {account && (
              <div role="group" aria-label={t.account}>
                <p aria-hidden="true">{t.account}</p>
                <div className="croft-person"><span className="croft-avatar" aria-hidden="true">{initials}</span><span>{account.name}{account.role && <small>{account.role}</small>}</span></div>
                {account.items.map(item)}
              </div>
            )}
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

/** The turning mark beside the bell, there only while something runs, and the list it opens. */
function Working({ work, corner, bell, main }: {
  work: readonly Work[]; corner: RefObject<HTMLElement | null>; bell: RefObject<HTMLButtonElement | null>; main: RefObject<HTMLElement | null>
}) {
  const t = useTexts()
  const [open, setOpen] = useState(false)
  const [left, follow] = useFollow(() => setOpen(false))
  const mark = useRef<HTMLButtonElement>(null)
  const tab = useTabBack(mark)
  const popup = useRef<HTMLDivElement>(null)
  // The last work takes its mark and its list away. The focus then goes to the bell, where the result comes. A panel
  // without notices has no bell left, so there it goes to the content.
  useLayoutEffect(() => () => {
    const at = document.activeElement
    if (mark.current?.contains(at) || popup.current?.contains(at)) setTimeout(() => (bell.current ?? main.current)?.focus())
  }, [bell, main])
  // "Stop" can leave the list while it stays open. The focus stays in the list.
  useLayoutEffect(() => { if (open && document.activeElement === document.body) popup.current?.focus() })
  return (
    <Popover.Root open={open} onOpenChange={(next, details) => { left.current = false; if (!next) tab.closed(details.reason); setOpen(next) }}>
      <Named name={t.running}>
        <Popover.Trigger ref={mark} className="croft-icon" aria-label={`${t.running}: ${work.length}`}><LoaderCircle className="croft-turning croft-mark" size={20} aria-hidden /></Popover.Trigger>
      </Named>
      <Popover.Portal>
        <Popover.Positioner anchor={corner} side="bottom" align="end" sideOffset={6} collisionPadding={8}>
          <Popover.Popup ref={popup} className="croft-popup croft-notices croft-work" onKeyDown={tab.onKeyDown} finalFocus={() => !left.current}>
            <Popover.Title>{t.running}</Popover.Title>
            <ul role="list">{work.map((w) => <Running key={w.id} work={w} follow={follow} />)}</ul>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}

/** The bell and the list it opens: everything that waits for a person, worst first. */
function Bells({ notices, corner, bell }: { notices: readonly Notice[]; corner: RefObject<HTMLElement | null>; bell: RefObject<HTMLButtonElement | null> }) {
  const t = useTexts()
  const sorted = notices.toSorted((a, b) => WEIGHT[a.tone] - WEIGHT[b.tone])
  const waiting = sorted.filter((n) => n.tone !== 'off').length
  const badge = useRef<HTMLSpanElement>(null)
  useNoticed(badge, String(waiting), false)
  const [open, setOpen] = useState(false)
  const [left, follow] = useFollow(() => setOpen(false))
  const tab = useTabBack(bell)
  return (
    <Popover.Root open={open} onOpenChange={(next, details) => { left.current = false; if (!next) tab.closed(details.reason); setOpen(next) }}>
      <Named name={t.notices}>
        <Popover.Trigger ref={bell} className="croft-icon" aria-label={`${t.notices}: ${waiting}`}>
          <Bell size={20} aria-hidden />
          {waiting > 0 && <span ref={badge} className="croft-badge" data-tone={sorted[0].tone} aria-hidden="true">{waiting}</span>}
        </Popover.Trigger>
      </Named>
      <Popover.Portal>
        {/* In line with the end of the corner, not of the bell: a strip of the page's main button would show beside it. */}
        <Popover.Positioner anchor={corner} side="bottom" align="end" sideOffset={6} collisionPadding={8}>
          <Popover.Popup className="croft-popup croft-notices" onKeyDown={tab.onKeyDown} finalFocus={() => !left.current}>
            <Popover.Title>{t.notices}</Popover.Title>
            {sorted.length === 0 ? <p>{t.nothing}</p> : (
              // Safari drops the list from what VoiceOver says when the list has no bullets, unless the role is given.
              <ul role="list">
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

type ShellProps = {
  name: string; logo?: ReactNode; nav: UpTo5<NavItem>; more?: readonly NavGroup[]; current: string
  /** How it starts; the person's own choice is remembered. A medium-wide window starts with icons. */
  sidebar?: 'open' | 'icons'
  /** What the search of the whole panel finds. Without entries there is no magnifier. */
  search?: readonly SearchEntry[]
  notices?: readonly Notice[]
  /** What runs now for minutes or longer. While something runs, a turning mark beside the bell opens its progress on
   *  every screen. When nothing runs, leave it out or give an empty list. */
  work?: readonly Work[]
  /** Set while the panel has no connection. The app also switches off what cannot be sent. */
  lost?: Lost
  /** Who is signed in, when the session is about to end, and how to sign in again after it (docs/session.md). When
   *  another `user.id` comes, the panel starts anew, so that nothing typed or opened by one person is shown to another. */
  session?: Session
  /** About the screen in view. This is the only place for explanations. */
  help?: readonly HelpItem[]
  account?: Account; children: ReactNode
}

/** App frame. A sidebar on desktop that the person can fold to icons, a bottom bar on a phone. The top right corner
 *  holds what belongs to the whole app: the search, running work, notices, which open in a list under the bell, and
 *  help, which opens in the right column in the place of the details. The account is at the bottom of the sidebar, and
 *  on a phone, which has none, the last group of "More" in the bottom bar. @beta */
export function Shell(props: ShellProps) {
  // Another person: the panel starts anew, so that nothing of the one before stays: not what they typed, not a search
  // or a list that they left open, and not the help.
  const id = props.session?.user.id
  const [sitting, setSitting] = useState({ id, turn: 0 })
  if (props.session && id !== sitting.id) setSitting({ id, turn: sitting.turn + (sitting.id === undefined ? 0 : 1) })
  // Kept here, for the focus that signing in gives back to the new content.
  const main = useRef<HTMLElement>(null)
  return <Panel key={sitting.turn} main={main} {...props} />
}

function Panel({ name, logo, nav, more = [], current, sidebar = 'open', search, notices, work, lost, session, help, account, children, main }: ShellProps & { main: RefObject<HTMLElement | null> }) {
  const t = useTexts()
  const menu = useRef<HTMLElement>(null)
  const place = useCurrentPlace(menu, current)
  const [slot, setSlot] = useState<HTMLElement | null>(null)
  const tray = useRef<HTMLDivElement>(null)
  useRoomBelow(tray, '--tray')
  useEffect(() => { addEventListener('hashchange', markMoved); return () => removeEventListener('hashchange', markMoved) }, [])

  const phone = usePhone()
  // The account of a phone is in "More", which then takes one of the places. Entries that fit beside it, those of the
  // groups counted, all stand in the bar.
  const tucked = phone && nav.length + more.reduce((n, g) => n + g.items.length, 0) > PLACES - (account ? 1 : 0)
  const [frame, setFrame] = useState<HTMLElement | null>(null)
  const bell = !!notices || !!work?.length
  const bellButton = useRef<HTMLButtonElement>(null)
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

  const initials = account && initialsOf(account.name)
  // Where the focus goes when what held it is gone.
  const home = () => (main.current?.querySelector<HTMLElement>('h1[tabindex]') ?? main.current)?.focus({ preventScroll: true })

  const link = (n: NavItem) => {
    const props = { href: n.href, 'aria-current': n.href === current ? 'page' as const : undefined }
    return icons
      ? <Named key={n.href} name={n.label} side="right"><a {...props} aria-label={n.label}>{n.icon}</a></Named>
      // In the bar of a phone a short name may take two lines, so that all of it is seen.
      : <a key={n.href} {...props}>{n.icon}{phone && !isLongText(n.label) ? n.label : <Cut text={n.label} side={phone ? undefined : 'right'} />}</a>
  }
  const buttons = [search?.length, work?.length, bell, help].filter(Boolean).length
  const person = account && (
    <Menu.Trigger className="croft-account" aria-label={icons ? `${initials}, ${t.account}: ${account.name}` : undefined}>
      <span className="croft-avatar" aria-hidden="true">{initials}</span>
      {!icons && <span className="croft-account-name"><span className="croft-only">{t.account}: </span>{account.name}{account.role && <small>{account.role}</small>}</span>}
    </Menu.Trigger>
  )
  const accountMenu = account && person && (
    <Menu.Root>
      {icons ? <Named name={account.name} side="right">{person}</Named> : person}
      <MenuList
        items={account.items} side={icons ? 'right' : 'top'} align={icons ? 'end' : 'start'} offset={8}
        head={icons && <div className="croft-who"><strong>{account.name}</strong>{account.role && <span>{account.role}</span>}</div>}
      />
    </Menu.Root>
  )
  return (
    <Tooltip.Provider delay={250}>
      <div
        ref={setFrame} className="croft-shell" data-side={icons ? 'icons' : 'open'} data-help={helping || undefined} data-ended={session?.ended ? '' : undefined} style={{ '--corner': `calc(${buttons} * (var(--target) + 4px) + 16px)` } as CSSProperties}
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
          <nav className="croft-nav" ref={menu} aria-label={name}>
            {place && <span className="croft-nav-mark" style={{ width: place.w, height: place.h, transform: `translate(${place.x}px, ${place.y}px)` }} />}
            {(tucked ? nav.slice(0, PLACES - 1) : nav).map(link)}
            {!tucked && more.map((g) => (
              <div key={g.title} className="croft-nav-group" role="group" aria-label={g.title}><p aria-hidden="true">{g.title}</p>{g.items.map(link)}</div>
            ))}
            {(tucked || (phone && account)) && <MorePlaces first={tucked ? nav.slice(PLACES - 1) : []} groups={tucked ? more : []} current={current} account={account} initials={initials} main={main} />}
          </nav>
          {!phone && accountMenu}
        </aside>
        <main className="croft-main" ref={main} tabIndex={-1}><AppName value={name}><GiveWay value={giveWay}><Frame value={frame}><Tray value={slot}>{children}</Tray></Frame></GiveWay></AppName></main>
        {/* One box for all that holds: each row has its place, and the one for unsaved changes comes from the page. */}
        <div className="croft-tray" ref={tray}>
          <div>{session?.ends && <EndingRow ends={session.ends} onStay={session.onStay} staying={session.staying} offline={!!lost} onLeft={home} />}</div>
          <div role="status">{lost && <LostRow {...lost} onLeft={home} />}</div>
          <div ref={setSlot} />
        </div>

        {buttons > 0 && (
          // On a phone help lies over the corner.
          <div className="croft-corner" ref={corner} inert={helping && phone}>
            {!!search?.length && (
              <PanelSearch
                entries={search} corner={corner} main={main} named={(trigger) => <Named name={t.search}>{trigger}</Named>}
                // On a phone help lies over the corner and the search would open behind it. A found thing takes its place.
                onOpen={() => { if (phone) setHelping(false) }} onFollow={giveWay}
              />
            )}
            {!!work?.length && <Working work={work} corner={corner} bell={bellButton} main={main} />}
            {bell && <Bells notices={notices ?? []} corner={corner} bell={bellButton} />}
            {help && (
              <Named name={t.help}>
                <button type="button" className="croft-icon" ref={opener} aria-label={t.help} aria-expanded={helping} onClick={() => (helping ? close() : setHelping(true))}><CircleHelp size={20} aria-hidden /></button>
              </Named>
            )}
          </div>
        )}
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
        {session?.ended && (
          <Ended
            user={session.user} way={session.ended} home={home}
            // Without its tip: a tip would lie under the box.
            lost={<div role="status">{lost && <Still value={true}><LostRow {...lost} /></Still>}</div>}
          />
        )}
      </div>
    </Tooltip.Provider>
  )
}
