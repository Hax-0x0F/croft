// What a sample of round 13 uses: the window of a panel, the buttons under a sample and short messages.
import { CalendarDays, ClipboardList, House, LayoutGrid, Lightbulb, Settings as Cog, ShieldCheck, Users, Wrench } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Shell, Toast, type NavItem, type UpTo5 } from '../../../src'

export type Act = readonly [id: string, label: string]
/** Small buttons under the drawn screen. The page draws them; a sample opened alone draws them itself. The page may run
 *  in a sandbox, where an origin has no name, so the two know each other by their windows. */
export function useActs(acts: readonly Act[], run: (id: string) => void) {
  const latest = useRef(run)
  useEffect(() => { latest.current = run })
  const key = JSON.stringify(acts)
  useEffect(() => { if (parent !== window) parent.postMessage({ acts: JSON.parse(key) }, '*') }, [key])
  useEffect(() => {
    const hear = (e: MessageEvent) => { if (e.source === parent && typeof e.data?.act === 'string') latest.current(e.data.act) }
    addEventListener('message', hear)
    return () => removeEventListener('message', hear)
  }, [])
  return parent === window
    ? createPortal(<div className="acts">{acts.map(([id, label]) => <button type="button" key={id} onClick={() => run(id)}>{label}</button>)}</div>, document.body)
    : null
}

const NAV = {
  rental: { name: 'Wynajem', logo: <Wrench size={20} aria-hidden />, items: [['Dziś', CalendarDays], ['Narzędzia', Wrench], ['Umowy', ClipboardList], ['Klienci', Users]] },
  home: { name: 'Mój dom', logo: <House size={20} aria-hidden />, items: [['Stan', ShieldCheck], ['Urządzenia', Lightbulb], ['Piętra', LayoutGrid], ['Ustawienia', Cog]] },
} as const

/** A window of a panel, with its menu. Links lead nowhere and say so. */
export function Win({ kind, here, who, children }: { kind: keyof typeof NAV; here: number; who: readonly [name: string, role: string]; children: ReactNode }) {
  const [said, say] = useState<string>()
  const s = NAV[kind]
  const nav: readonly NavItem[] = s.items.map(([label, Icon], i) => ({ href: `#${i}`, label, icon: <Icon size={20} aria-hidden /> }))
  return (
    <div onClickCapture={(e) => {
      const link = (e.target as Element).closest('a[href]')
      if (!link) return
      e.preventDefault()
      say(`To próbka: „${link.textContent || link.getAttribute('aria-label')}” nie ma tu ekranu.`)
    }}>
      <Shell name={s.name} logo={s.logo} current={`#${here}`} nav={nav as UpTo5<NavItem>} notices={[]}
        account={{ name: who[0], role: who[1], items: [{ label: 'Wyloguj', onPress: () => say('To próbka: nie ma tu wylogowania.') }] }}>
        {children}
      </Shell>
      {said && <Toast onClose={() => say(undefined)}>{said}</Toast>}
    </div>
  )
}
