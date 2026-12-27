// The end of a session, drawn by the library as `feat/bottom-box` has it, and what each version changes in it.
// Decided by the owner on 2026-12-27: "To nie ja" leads to the sign-in screen, and whoever signs in there starts anew.
import { IdCard } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Form, NumberField, Page, Row, Rows, Section, SelectField, Switch, TextField, type Session } from '../../../src'
import { Door, useActs, Win, type Act, type Props } from './shared'

const ANNA = { id: 'anna', name: 'Anna Lis', note: 'anna@example.com' }
const MAREK = { id: 'marek', name: 'Marek Wrona', note: 'marek@example.com' }
type Mode = 'on' | 'warn' | 'end' | 'door'

// ---- the pages under the box. Their values are inside of the Shell, so the library drops them for another person.
const SAVED = { name: 'Dom', heat: 21, night: true, away: false }
function Settings({ say }: { say: (text: string) => void }) {
  const [saved, setSaved] = useState(SAVED)
  const [draft, setDraft] = useState({ ...SAVED, name: 'Dom nad stawem', heat: 19 })
  const set = (change: Partial<typeof SAVED>) => setDraft({ ...draft, ...change })
  const changes = (Object.keys(SAVED) as (keyof typeof SAVED)[]).filter((k) => saved[k] !== draft[k]).length
  return (
    <Page title="Ustawienia" save={{ changes, onSave: () => { setSaved(draft); say('Zapisano ustawienia.') }, onDiscard: () => setDraft(saved) }}>
      <Section title="Dom"><div className="s-fields"><TextField label="Nazwa" value={draft.name} onChange={(name) => set({ name })} /><NumberField label="Temperatura" unit="°C" value={draft.heat} onChange={(x) => set({ heat: x ?? SAVED.heat })} /></div></Section>
      <Section title="Kiedy nikogo nie ma"><Rows>
        <Row label="Obniż temperaturę w nocy" control={<Switch label="Obniż temperaturę w nocy" checked={draft.night} onChange={(night) => set({ night })} />} />
        <Row label="Zasłoń rolety po wyjściu" control={<Switch label="Zasłoń rolety po wyjściu" checked={draft.away} onChange={(away) => set({ away })} />} />
      </Rows></Section>
    </Page>
  )
}
const EMPTY = { who: '', what: 'kubek', many: undefined as number | undefined, note: '' }
function Order({ say }: { say: (text: string) => void }) {
  const [order, setOrder] = useState({ who: 'Ewa Zima', what: 'kubek', many: 6 as number | undefined, note: 'Zapakować na prezent, jeden bilecik na całość.' })
  return (
    <Page title="Nowe zamówienie" back={{ href: '#1', label: 'Zamówienia' }}>
      <Form submit="Utwórz zamówienie" cancelHref="#1" changed={!!(order.who || order.note || order.many)} onSubmit={() => { setOrder(EMPTY); say('Utworzono zamówienie.') }}>
        <TextField label="Klient" value={order.who} onChange={(who) => setOrder({ ...order, who })} />
        <SelectField label="Co" value={order.what} onChange={(what) => setOrder({ ...order, what })} options={[{ value: 'kubek', label: 'Kubek „Morze”' }, { value: 'talerz', label: 'Talerz głęboki' }, { value: 'miska', label: 'Miska' }]} />
        <NumberField label="Ile" unit="szt." value={order.many} onChange={(many) => setOrder({ ...order, many })} />
        <TextField label="Uwagi" optional long value={order.note} onChange={(note) => setOrder({ ...order, note })} />
      </Form>
    </Page>
  )
}
function Start({ p }: { p: 'a' | 'b' }) {
  return p === 'a' ? (
    <Page state={{ tone: 'ok', title: 'W domu wszystko działa' }}><Section title="Teraz"><Rows><Row label="Salon" value={'21\u00a0°C'} /><Row label="Sypialnia" value={'19\u00a0°C'} /><Row label="Drzwi" value="Zamknięte" /></Rows></Section></Page>
  ) : (
    <Page state={{ tone: false, title: 'Dziś do spakowania: 4 zamówienia' }}><Section title="Najbliższe"><Rows><Row label="Zamówienie 1041" value="dziś, 16:00" /><Row label="Zamówienie 1042" value="dziś, 16:00" /><Row label="Zamówienie 1045" value="jutro, 10:00" /></Rows></Section></Page>
  )
}
type Scene = {
  start: Mode; seconds?: number; provider?: boolean; lost?: boolean
  /** Says that somebody signed in, or that the session is longer. */
  says?: boolean
  acts: readonly Act[]; look?: string
}
function Sessions({ p, start, seconds = 300, provider = false, lost: cut = false, says, acts, look }: Scene & { p: 'a' | 'b' }) {
  const [mode, setMode] = useState<Mode>(start)
  const [user, setUser] = useState(ANNA)
  // Somebody came in through the sign-in screen: nothing of the work before is left.
  const [fresh, setFresh] = useState(false)
  const [ends, setEnds] = useState(() => new Date(Date.now() + seconds * 1000))
  const [left, setLeft] = useState(seconds)
  const [lost, setLost] = useState(cut)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<'refused' | 'unreachable'>()
  const [said, say] = useState<string>()
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  const later = (then: () => void) => { setBusy(true); setProblem(undefined); clearTimeout(timer.current); timer.current = setTimeout(() => { setBusy(false); then() }, 700) }
  const warn = (n: number) => { say(undefined); setProblem(undefined); setEnds(new Date(Date.now() + n * 1000)); setLeft(n); setMode('warn') }
  useEffect(() => {
    if (mode !== 'warn') return
    const tick = setInterval(() => { const n = Math.ceil((ends.getTime() - Date.now()) / 1000); setLeft(n); if (n <= 0) setMode('end') }, 250)
    return () => clearInterval(tick)
  }, [mode, ends])
  const enter = (who?: typeof ANNA) => later(() => {
    if (lost) { setProblem('unreachable'); return }
    setMode('on')
    if (who) { setUser(who); setFresh(true) } else if (says) say('Zalogowano.')
  })
  // The library has no such way out of the box yet, so the sample takes the press of its link.
  useEffect(() => {
    const hear = (e: MouseEvent) => {
      if (!(e.target as Element).closest?.('.croft-signin-head > .croft-link-button')) return
      e.preventDefault()
      e.stopPropagation()
      say(undefined)
      setProblem(undefined)
      setMode('door')
    }
    document.addEventListener('click', hear, true)
    return () => document.removeEventListener('click', hear, true)
  }, [])
  const drawn = useActs(acts, (id) => {
    if (id === 'warn') warn(300)
    if (id === 'minute') warn(63)
    if (id === 'end') { say(undefined); setProblem(undefined); setMode('end') }
    if (id === 'anna' && mode === 'end') enter()
    if (id === 'lost') { setLost(!lost); setProblem(undefined) }
  })
  const session: Session = mode === 'warn' ? { user, ends, staying: busy, onStay: () => later(() => { setMode('on'); if (says) say('Sesja potrwa jeszcze godzinę.') }) }
    : mode === 'on' ? { user }
    : provider ? { user, ended: { busy, problem, provider: { name: 'Klon', icon: <IdCard size={16} aria-hidden />, onPress: () => enter() } } }
    : { user, ended: {
      busy, problem, onPasskey: () => enter(),
      onSubmit: (password) => (password === 'zle' ? later(() => setProblem('refused')) : enter()),
    } }
  const door = { busy, problem, ...(provider ? { provider: { name: 'Klon', icon: <IdCard size={16} aria-hidden />, onPress: () => enter(MAREK) } }
    : { onPasskey: () => enter(MAREK), onSubmit: (mail: string, password: string) => (password === 'zle' ? later(() => setProblem('refused')) : enter(mail === ANNA.note ? ANNA : MAREK)) }) }
  return (
    <div data-look={look} data-last={mode === 'warn' && left <= 60 ? '' : undefined}>
      {mode === 'door' ? <Door kind={p === 'a' ? 'home' : 'orders'} {...door} /> : (
        <Win kind={p === 'a' ? 'home' : 'orders'} here={fresh ? 0 : p === 'a' ? 3 : 1} who={user.name} session={session}
          lost={lost ? { since: new Date(Date.now() - 240_000), onRetry: () => later(() => setLost(false)) } : undefined} said={said} onSaid={say}>
          {fresh ? <Start p={p} /> : p === 'a' ? <Settings say={say} /> : <Order say={say} />}
        </Win>
      )}
      {drawn}
    </div>
  )
}

const BACK: readonly Act[] = [['end', 'Sesja się skończyła']]
export const After = ({ v, p }: Props) => <Sessions p={p} start="end" provider={p === 'b'} says={v === 2} acts={[['anna', 'Zaloguj Annę'], ['warn', 'Sesja zaraz się skończy'], ...BACK]} />
export const Last = ({ v, p }: Props) => <Sessions p={p} start="warn" seconds={63} look={`last-${v}`} acts={[['minute', 'Ostatnia minuta'], ['warn', 'Pięć minut do końca']]} />
export const SHORT = {
  'd-lost': () => <Sessions p="a" start="end" lost acts={[['lost', 'Połączenie wraca albo ginie'], ...BACK]} />,
}
