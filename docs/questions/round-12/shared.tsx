// What every question of round 12 uses: the window of a panel, the buttons under a sample and short messages.
import { ClipboardList, Database, FolderKanban, HardDrive, House, LayoutGrid, Lightbulb, ListTodo, Package, Settings as Cog, ShieldCheck, Users } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Shell, Toast, type HelpItem, type NavItem, type Notice, type UpTo5 } from '../../../src'

/** `lines`: the version of question 1 that question 2 is drawn with. */
export type Props = { v: number; p: 'a' | 'b'; lines: number }

/** A short word about a press that has no screen in a sample. */
export function useSaid() {
  const [said, say] = useState<string>()
  return [said && <Toast onClose={() => say(undefined)}>{said}</Toast>, say] as const
}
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
  return parent === window && acts.length > 0
    ? createPortal(<div className="acts">{acts.map(([id, label]) => <button type="button" key={id} onClick={() => run(id)}>{label}</button>)}</div>, document.body)
    : null
}
/** A place that the library draws and gives no way into, such as the end of the help column. */
export function useSlot(selector: string) {
  const [slot, setSlot] = useState<Element | null>(null)
  useEffect(() => {
    const look = () => setSlot(document.querySelector(selector))
    look()
    const watch = new MutationObserver(look)
    watch.observe(document.body, { childList: true, subtree: true })
    return () => watch.disconnect()
  }, [selector])
  return slot
}

const NAV = {
  copies: { name: 'Kopie', logo: <Database size={20} aria-hidden />, items: [['Stan', ShieldCheck], ['Urządzenia', HardDrive], ['Plany', ClipboardList], ['Ustawienia', Cog]] },
  tasks: { name: 'Zadania', logo: <ListTodo size={20} aria-hidden />, items: [['Dla mnie', LayoutGrid], ['Zadania', ClipboardList], ['Projekty', FolderKanban], ['Zespół', Users]] },
  orders: { name: 'Zamówienia', logo: <Package size={20} aria-hidden />, items: [['Stan', ShieldCheck], ['Zamówienia', ClipboardList], ['Magazyn', Package], ['Ustawienia', Cog]] },
  home: { name: 'Mój dom', logo: <House size={20} aria-hidden />, items: [['Stan', ShieldCheck], ['Urządzenia', Lightbulb], ['Pokoje', LayoutGrid], ['Ustawienia', Cog]] },
} as const
export type Kind = keyof typeof NAV

/** A window of a panel, with its menu. A link leads somewhere only when `go` says so. */
export function Win({ kind, here, go, who = ['Anna Lis', 'Administrator'], help, notices = [], children }: {
  kind: Kind; here: number; go?: (href: string) => boolean; who?: readonly [name: string, role: string]
  help?: readonly HelpItem[]; notices?: readonly Notice[]; children: ReactNode
}) {
  const [said, say] = useSaid()
  const s = NAV[kind]
  const nav: readonly NavItem[] = s.items.map(([label, Icon], i) => ({ href: `#${i}`, label, icon: <Icon size={20} aria-hidden /> }))
  return (
    <div onClickCapture={(e) => {
      const link = (e.target as Element).closest('a[href]')
      if (!link) return
      e.preventDefault()
      if (go?.(link.getAttribute('href')!)) say(undefined)
      else say(`To próbka: „${link.textContent || link.getAttribute('aria-label')}” nie ma tu ekranu.`)
    }}>
      <Shell name={s.name} logo={s.logo} current={`#${here}`} nav={nav as UpTo5<NavItem>} notices={notices} help={help}
        account={{ name: who[0], role: who[1], items: [{ label: 'Wyloguj', onPress: () => say('To próbka: nie ma tu wylogowania.') }] }}>
        {children}
      </Shell>
      {said}
    </div>
  )
}
