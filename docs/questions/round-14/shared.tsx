// What the samples of round 14 use: the window of a panel and the buttons under a sample.
import { ClipboardList, House, LayoutGrid, Lightbulb, ListTodo, Package, Settings as Cog, ShieldCheck, Users } from 'lucide-react'
import { useEffect, useRef, type ComponentProps, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Shell, SignIn, Toast, type Lost, type NavItem, type Session, type UpTo5 } from '../../../src'

export type Props = { v: number; p: 'a' | 'b' }
export type Act = readonly [id: string, label: string]

/** Small buttons under the drawn screen. The page draws them; a sample opened alone draws them itself. */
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
const NAV = {
  home: { name: 'Mój dom', logo: <House size={20} aria-hidden />, items: [['Stan', ShieldCheck], ['Urządzenia', Lightbulb], ['Pokoje', LayoutGrid], ['Ustawienia', Cog]] },
  orders: { name: 'Zamówienia', logo: <Package size={20} aria-hidden />, items: [['Stan', ShieldCheck], ['Zamówienia', ClipboardList], ['Magazyn', Package], ['Ustawienia', Cog]] },
  tasks: { name: 'Zadania', logo: <ListTodo size={20} aria-hidden />, items: [['Dla mnie', LayoutGrid], ['Zadania', ClipboardList], ['Zespół', Users], ['Ustawienia', Cog]] },
} as const
export type Kind = keyof typeof NAV

/** A window of a panel. Its links lead nowhere. `said` is a message at the bottom, inside, so that it stacks with the box. */
export function Win({ kind, here, who = 'Anna Lis', session, lost, said, onSaid, children }: {
  kind: Kind; here: number; who?: string; session?: Session; lost?: Lost; said?: string; onSaid: (text?: string) => void; children: ReactNode
}) {
  const s = NAV[kind]
  const nav: readonly NavItem[] = s.items.map(([label, Icon], i) => ({ href: `#${i}`, label, icon: <Icon size={20} aria-hidden /> }))
  return (
    <div onClickCapture={(e) => {
      const link = (e.target as Element).closest('a[href]')
      if (!link) return
      e.preventDefault()
      e.stopPropagation()
      onSaid('To próbka: ten link nie ma tu ekranu.')
    }}>
      <Shell name={s.name} logo={s.logo} current={`#${here}`} nav={nav as UpTo5<NavItem>} session={session} lost={lost}
        account={{ name: who, items: [{ label: 'Wyloguj', onPress: () => onSaid('To próbka: nie ma tu wylogowania.') }] }}>
        {children}
        {said && <Toast onClose={() => onSaid(undefined)}>{said}</Toast>}
      </Shell>
    </div>
  )
}

/** The ordinary sign-in screen of the same panel. */
export function Door({ kind, ...rest }: { kind: Kind } & DistributiveOmit<ComponentProps<typeof SignIn>, 'name' | 'logo'>) {
  return <SignIn name={NAV[kind].name} logo={NAV[kind].logo} {...rest} />
}
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never
