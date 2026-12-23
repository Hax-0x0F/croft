// What every question of round 11 uses: the window of a panel, the buttons under a sample and short messages.
import { Bell, CalendarDays, ClipboardList, Database, DoorOpen, HardDrive, LayoutGrid, Lightbulb, Mail, Package, Settings as Cog, ShieldCheck, Wheat } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Shell, Toast, type Account, type HelpItem, type Lost, type NavItem, type Notice, type SearchEntry, type UpTo5, type Work } from '../../../src'

export type Panel = 'a' | 'b' | 'c' | 'd'
export type Props = { v: number; p: Panel }

/** A short word about a press that has no screen in a sample. */
export function useSaid() {
  const [said, say] = useState<string>()
  return [said && <Toast onClose={() => say(undefined)}>{said}</Toast>, say] as const
}
export type Act = readonly [id: string, label: string]
/** Small buttons under the drawn screen. The page draws them; a sample opened alone draws them itself. */
export function useActs(acts: readonly Act[], run: (id: string) => void) {
  const latest = useRef(run)
  useEffect(() => { latest.current = run })
  const key = JSON.stringify(acts)
  useEffect(() => { if (parent !== window) parent.postMessage({ acts: JSON.parse(key) }, location.origin) }, [key])
  useEffect(() => {
    const hear = (e: MessageEvent) => { if (e.origin === location.origin && typeof e.data?.act === 'string') latest.current(e.data.act) }
    addEventListener('message', hear)
    return () => removeEventListener('message', hear)
  }, [])
  return parent === window && acts.length > 0
    ? createPortal(<div className="acts">{acts.map(([id, label]) => <button type="button" key={id} onClick={() => run(id)}>{label}</button>)}</div>, document.body)
    : null
}

/** One, a few or many: 1 problem, 2 problemy, 5 problemów. */
export const plural = (n: number, one: string, few: string, many: string) =>
  `${n} ${n === 1 ? one : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? few : many}`
export const problems = (n: number) => plural(n, 'problem', 'problemy', 'problemów')

const NAV = {
  home: { name: 'Mój dom', logo: <LayoutGrid size={20} aria-hidden />, items: [['Stan', ShieldCheck], ['Urządzenia', Lightbulb], ['Zdarzenia', Bell], ['Ustawienia', Cog]] },
  orders: { name: 'Zamówienia', logo: <Package size={20} aria-hidden />, items: [['Stan', ShieldCheck], ['Do spakowania', ClipboardList], ['Magazyn', Package], ['Ustawienia', Cog]] },
  copies: { name: 'Kopie', logo: <Database size={20} aria-hidden />, items: [['Stan', ShieldCheck], ['Miejsca', HardDrive], ['Raporty', Mail], ['Ustawienia', Cog]] },
  rooms: { name: 'Rezerwacje sal', logo: <CalendarDays size={20} aria-hidden />, items: [['Stan', ShieldCheck], ['Rezerwacje', CalendarDays], ['Sale', DoorOpen], ['Ustawienia', Cog]] },
  shops: { name: 'Piekarnie', logo: <Wheat size={20} aria-hidden />, items: [['Stan', ShieldCheck], ['Zamówienia', ClipboardList], ['Zdarzenia', Bell], ['Ustawienia', Cog]] },
} as const
export type Kind = keyof typeof NAV
export const navOf = (kind: Kind): readonly NavItem[] => NAV[kind].items.map(([label, Icon], i) => ({ href: `#${i}`, label, icon: <Icon size={20} aria-hidden /> }))

/** A window of a panel, with its menu. A link leads somewhere only when `go` says so. */
export function Win({ kind, here, go, nav = navOf(kind), items, search, help, work, lost, notices = [], children }: {
  kind: Kind; here: number; go?: (href: string) => boolean; nav?: readonly NavItem[]; items?: Account['items']
  search?: readonly SearchEntry[]; help?: readonly HelpItem[]; notices?: readonly Notice[]; work?: readonly Work[]; lost?: Lost; children: ReactNode
}) {
  const [said, say] = useSaid()
  const s = NAV[kind]
  return (
    <div onClickCapture={(e) => {
      const link = (e.target as Element).closest('a[href]')
      if (!link) return
      e.preventDefault()
      if (go?.(link.getAttribute('href')!)) say(undefined)
      else say(`To próbka: „${link.textContent || link.getAttribute('aria-label')}” nie ma tu ekranu.`)
    }}>
      <Shell name={s.name} logo={s.logo} current={`#${here}`} nav={nav as UpTo5<NavItem>} notices={notices} search={search} help={help} work={work} lost={lost}
        account={{ name: 'Anna Lis', role: 'Administrator', items: [...(items ?? []), { label: 'Wyloguj', onPress: () => say('To próbka: nie ma tu wylogowania.') }] }}>
        {children}
      </Shell>
      {said}
    </div>
  )
}
