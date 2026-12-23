// Question 6: a panel that knows no password and signs people in through an outside provider. One button, and what the
// page says when the provider refused or did not answer.
import { CalendarDays, IdCard, LayoutGrid, Leaf } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { DataTable, Page, Toast } from '../../../src'
import { ActionButton } from '../../../src/button'
import { Glyph } from '../../../src/content'
import { useScreen } from '../../../src/screen'
import { useActs, Win, type Props } from './shared'

const House = () => (
  <svg viewBox="0 0 320 260" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M36 128 160 34l124 94" /><path d="M66 106v122h188V106" opacity=".75" /><path d="M136 228v-62h48v62" opacity=".75" />
    <path d="M160 92v26M147 105h26" opacity=".45" /><path d="M88 150h22v24H88zM210 150h22v24h-22z" opacity=".45" />
  </svg>
)
const Month = () => (
  <svg viewBox="0 0 320 260" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
    <rect x="44" y="44" width="232" height="180" rx="14" /><path d="M44 92h232M104 26v34M216 26v34" />
    {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <rect key={i} x={74 + (i % 4) * 46} y={i < 4 ? 116 : 166} width="28" height="28" rx="6" opacity={i === 5 ? 1 : 0.4} fill={i === 5 ? 'currentColor' : 'none'} />)}
  </svg>
)
const KITS = {
  a: {
    name: 'Mój dom', logo: LayoutGrid, picture: House, icon: Leaf, kind: 'home', back: 'Czujnik dymu',
    press: 'Zaloguj się kontem Klon', use: 'Użyj konta Klon', other: 'Użyj innego konta', silent: 'Klon nie odpowiada. Spróbuj za chwilę.', refused: 'To konto nie ma dostępu do Twojego domu. Użyj innego albo poproś o dostęp: Anna Lis.',
    rows: [['Bateria', '9 %'], ['Ostatnio', 'dziś, 09:40'], ['Pokój', 'Kuchnia']],
  },
  b: {
    name: 'Rezerwacje sal', logo: CalendarDays, picture: Month, icon: IdCard, kind: 'orders', back: 'Sala przy ogrodzie',
    press: 'Zaloguj się kontem pracownika', use: 'Użyj konta pracownika', other: 'Użyj innego konta', silent: 'Logowanie kontem pracownika nie odpowiada. Spróbuj za chwilę.', refused: 'To konto nie może rezerwować sal. Użyj innego albo poproś o dostęp: Biuro, tel. 14.',
    rows: [['Piątek, 10:00', 'Zebranie'], ['Piątek, 13:00', 'Szkolenie'], ['Poniedziałek, 9:00', 'Rozmowa']],
  },
} as const
type State = 'out' | 'busy' | 'silent' | 'refused' | 'in'

export function Provider({ v, p }: Props) {
  const kit = KITS[p === 'b' ? 'b' : 'a']
  const [state, setState] = useState<State>('out')
  const [greeted, greet] = useState(false)
  useEffect(() => {
    if (state !== 'busy') return
    const timer = setTimeout(() => { setState('in'); greet(true) }, 1500)
    return () => clearTimeout(timer)
  }, [state])
  const acts = useActs([['out', 'Strona logowania'], ['refused', 'Dostawca odmówił'], ['silent', 'Dostawca nie odpowiada']], (id) => { setState(id as State); greet(false) })
  if (state === 'in') return (
    <>
      <Win kind={kit.kind} here={1}>
        <Page title={kit.back}>
          <DataTable label={kit.back} columns={[{ header: p === 'b' ? 'Kiedy' : 'Co', cell: (x) => x[0] }, { header: p === 'b' ? 'Na co' : 'Wartość', cell: (x) => x[1] }]} rows={kit.rows as readonly (readonly [string, string])[]} rowKey={(x) => x[0]} empty={{ title: 'Pusto' }} />
        </Page>
      </Win>
      {greeted && <Toast onClose={() => greet(false)}>Zalogowano. To strona, od której zaczęło się wejście.</Toast>}
      {acts}
    </>
  )
  return <>{v === 1 ? <Halves kit={kit} state={state} press={() => setState('busy')} /> : <Lone kit={kit} state={state} press={() => setState('busy')} full={v === 3} />}{acts}</>
}

type Kit = (typeof KITS)['a' | 'b']
type Door = { kit: Kit; state: State; press: () => void }
/** The sentence and the one button. After a refusal the same account would be refused again, so the button changes. */
function Way({ kit, state, press, children }: Door & { children?: ReactNode }) {
  const heading = useScreen(`Zaloguj się – ${kit.name}`)
  const box = useRef<HTMLDivElement>(null)
  // Back from the provider with a problem: the button to press next has the focus.
  useEffect(() => { if (state === 'refused' || state === 'silent') box.current?.querySelector('button')?.focus({ preventScroll: true }) }, [state])
  const problem = state === 'refused' ? kit.refused : state === 'silent' ? kit.silent : undefined
  return (
    <div className="way" ref={box}>
      {children ?? <h1 ref={heading} tabIndex={-1}>Zaloguj się</h1>}
      <div role="alert">{problem && <p className="croft-status" data-tone="bad" data-form="sentence"><Glyph tone="bad" />{problem}</p>}</div>
      <ActionButton kind="primary" action={{ label: state === 'refused' ? kit.other : state === 'silent' ? 'Spróbuj ponownie' : children ? kit.press : kit.use, icon: <kit.icon size={16} aria-hidden />, busy: state === 'busy', onPress: press }} />
    </div>
  )
}
/** Version 1: the sign-in screen of the library. The button needs less room than the fields, so the accent takes more. */
function Halves(door: Door) {
  const { kit } = door
  return (
    <div className="croft-gate gate-one">
      <div className="croft-gate-side"><p><kit.logo size={24} aria-hidden />{kit.name}</p><div aria-hidden="true"><kit.picture /></div></div>
      <main><Way {...door} /></main>
    </div>
  )
}
/** Versions 2 and 3: the name and the button in the middle, in a box on the ground or on the accent. */
function Lone({ full, ...door }: Door & { full: boolean }) {
  const { kit } = door
  return (
    <main className="lone" data-full={full || undefined}>
      <div className="lone-box">
        <Way {...door}>
          <div className="lone-head">
            {full ? <div className="lone-picture" aria-hidden="true"><kit.picture /></div> : <span className="lone-logo" aria-hidden="true"><kit.logo size={28} /></span>}
            <h1 tabIndex={-1}>{kit.name}</h1>
          </div>
        </Way>
      </div>
    </main>
  )
}
