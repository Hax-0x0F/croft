// What every question of round 10 uses: the window of a panel, the buttons under a sample and short messages.
import { ClipboardList, Bot, CalendarDays, Database, HardDrive, History, Layers, ListChecks, Mail, Package, Settings as Cog, ShieldCheck, Users } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Page, Shell, Toast } from '../../../src'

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

const NAV = {
  orders: { name: 'Zamówienia', logo: <Package size={20} aria-hidden />, items: [['Stan', ShieldCheck], ['Zamówienia', ClipboardList], ['Magazyn', Package], ['Ustawienia', Cog]] },
  copies: { name: 'Kopie', logo: <Database size={20} aria-hidden />, items: [['Stan', ShieldCheck], ['Urządzenia', HardDrive], ['Raporty', Mail], ['Ustawienia', Cog]] },
  rooms: { name: 'Sale', logo: <CalendarDays size={20} aria-hidden />, items: [['Dziś', CalendarDays], ['Rezerwacje', ListChecks], ['Osoby', Users], ['Ustawienia', Cog]] },
  robot: { name: 'Odkurzacz', logo: <Bot size={20} aria-hidden />, items: [['Mapa', Bot], ['Plany', Layers], ['Historia', History], ['Ustawienia', Cog]] },
} as const
/** The links of a sample lead nowhere. */
function Still({ children }: { children: ReactNode }) {
  const [said, say] = useSaid()
  return (
    <div onClickCapture={(e) => {
      const link = (e.target as Element).closest('a[href]')
      if (!link) return
      e.preventDefault()
      say(`To próbka: „${link.textContent || link.getAttribute('aria-label')}” nie ma tu ekranu.`)
    }}>{children}{said}</div>
  )
}
/** A window of a panel, with its menu. */
export function Win({ kind, here, children }: { kind: keyof typeof NAV; here: number; children: ReactNode }) {
  const s = NAV[kind]
  const items = s.items.map(([label, Icon], i) => ({ href: `#${i}`, label, icon: <Icon size={20} aria-hidden /> }))
  return (
    <Still>
      <Shell name={s.name} logo={s.logo} current={`#${here}`} nav={items as unknown as [typeof items[number]]} notices={[]}
        account={{ name: 'Anna Lis', role: 'Administrator', items: [{ label: 'Wyloguj', onPress: () => {} }] }}>
        {children}
      </Shell>
    </Still>
  )
}
/** Only the page, without the menu around it. */
export function Part({ title, back, children }: { title: string; back: string; children: ReactNode }) {
  return <Still><main className="croft-main part"><Page title={title} back={{ href: '#list', label: back }}>{children}</Page></main></Still>
}
