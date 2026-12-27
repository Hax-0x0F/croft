// The end of a session, drawn by the library as `feat/bottom-box` has it, and what each version changes in it.
import { IdCard } from 'lucide-react'
import { useContext, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Form, NoteButton, NumberField, Page, Row, Rows, Section, SelectField, Switch, TextField, type Session } from '../../../src'
import { Unsaved } from '../../../src/screen'
import { useActs, useSlot, Win, type Act, type Props } from './shared'

const ANNA = { id: 'anna', name: 'Anna Lis', note: 'anna@example.com' }
const MAREK = { id: 'marek', name: 'Marek Wrona', note: 'marek@example.com' }
type Mode = 'on' | 'warn' | 'end'

// ---- the pages under the box. Their values are inside of the Shell, so the library drops them for another person.
const SAVED = { name: 'Dom', heat: 21, night: true, away: false }
function Settings({ typed, say }: { typed: boolean; say: (text: string) => void }) {
  const [saved, setSaved] = useState(SAVED)
  const [draft, setDraft] = useState(typed ? { ...SAVED, name: 'Dom nad stawem', heat: 19 } : SAVED)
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
function Order({ typed, say }: { typed: boolean; say: (text: string) => void }) {
  const [order, setOrder] = useState(typed ? { who: 'Ewa Zima', what: 'kubek', many: 6 as number | undefined, note: 'Zapakować na prezent, jeden bilecik na całość.' } : EMPTY)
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
/** A task that is closed with a reason, typed in a dialog. The library does not count it as unsaved, so the sample does. */
function Task() {
  const mark = useContext(Unsaved)
  const [note, setNote] = useState('')
  useEffect(() => { if (note) return mark?.() }, [note, mark])
  useEffect(() => {
    const hear = (e: Event) => { const at = e.target as HTMLInputElement; if (at.closest('.croft-dialog')) setNote(at.value) }
    document.addEventListener('input', hear)
    return () => document.removeEventListener('input', hear)
  }, [])
  return (
    <Page title="Zamówić namioty" back={{ href: '#1', label: 'Zadania' }}>
      <Section title="Zadanie"><Rows><Row label="Termin" value="jutro, 16:00" /><Row label="Projekt" value="Festyn" /></Rows></Section>
      <div><NoteButton label="Odrzuć zadanie" title="Odrzuć zadanie" field="Dlaczego" confirm="Odrzuć" onConfirm={() => {}} /></div>
    </Page>
  )
}

const press = (selector: string, text?: string) => [...document.querySelectorAll<HTMLElement>(selector)].find((x) => !text || x.textContent?.trim() === text)?.click()
/** Does something as soon as the element is there. The sample then opens in the state where the versions differ. */
function whenThere(selector: string, then: () => void) {
  let tries = 40
  const timer = setInterval(() => { if (document.querySelector(selector)) { clearInterval(timer); then() } else if (!--tries) clearInterval(timer) }, 50)
  return () => clearInterval(timer)
}

type Scene = {
  start: Mode; seconds?: number; provider?: boolean; lost?: boolean
  /** Says that somebody signed in, or that the session is longer. */
  says?: boolean
  /** Another person begins at the start screen. */
  home?: boolean
  /** Opens at "This is not me". */
  other?: boolean
  page?: 'task'; acts: readonly Act[]; look?: string
}
function Sessions({ p, start, seconds = 300, provider = false, lost: cut = false, says, home, other, page, acts, look }: Scene & { p: 'a' | 'b' }) {
  const [mode, setMode] = useState<Mode>(start)
  const [user, setUser] = useState(ANNA)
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
  const enter = (who: typeof ANNA) => later(() => {
    if (lost) { setProblem('unreachable'); return }
    setMode('on')
    setUser(who)
    if (says) say(who === user ? 'Zalogowano.' : `Zalogowano jako ${who.name}.`)
  })
  const reason = page === 'task'
  useEffect(() => { if (other && mode === 'end') return whenThere('.croft-signin-head > .croft-link-button', () => press('.croft-signin-head > .croft-link-button', 'To nie ja')) }, [other, mode])
  // The dialog opens with a reason in it, typed the way a person would.
  useEffect(() => {
    if (!reason) return
    return whenThere('.croft-main .croft-button', () => {
      press('.croft-main .croft-button', 'Odrzuć zadanie')
      whenThere('.croft-dialog input', () => {
        const field = document.querySelector<HTMLInputElement>('.croft-dialog input')!
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(field, 'Namioty daje straż, rozmawiałam wczoraj z komendantem.')
        field.dispatchEvent(new Event('input', { bubbles: true }))
      })
    })
  }, [reason])
  const drawn = useActs(acts, (id) => {
    if (id === 'warn') warn(300)
    if (id === 'minute') warn(63)
    if (id === 'end') { say(undefined); setProblem(undefined); setMode('end') }
    if (id === 'anna') { if (mode !== 'end') setMode('end'); enter(ANNA) }
    if (id === 'marek') { if (mode !== 'end') setMode('end'); enter(MAREK) }
    if (id === 'lost') { setLost(!lost); setProblem(undefined) }
  })
  const session: Session = mode === 'warn' ? { user, ends, staying: busy, onStay: () => later(() => { setMode('on'); if (says) say('Sesja potrwa jeszcze godzinę.') }) }
    : mode === 'on' ? { user }
    : provider ? { user, ended: { busy, problem, provider: { name: 'Klon', icon: <IdCard size={16} aria-hidden />, onPress: ({ other: another }) => enter(another ? (user === ANNA ? MAREK : ANNA) : user) } } }
    : { user, ended: {
      busy, problem, onPasskey: (another) => enter(another ? (user === ANNA ? MAREK : ANNA) : user),
      onSubmit: (password, mail) => (password === 'zle' ? later(() => setProblem('refused')) : enter(mail === undefined || mail === user.note ? user : mail === ANNA.note ? ANNA : MAREK)),
    } }
  const typed = user === ANNA
  const away = home && user !== ANNA
  return (
    <div data-look={look} data-last={mode === 'warn' && left <= 60 ? '' : undefined}>
      <Win kind={reason ? 'tasks' : p === 'a' ? 'home' : 'orders'} here={away ? 0 : reason || p === 'b' ? 1 : 3} who={user.name} session={session}
        lost={lost ? { since: new Date(Date.now() - 240_000), onRetry: () => later(() => setLost(false)) } : undefined} said={said} onSaid={say}>
        {away ? <Start p={p} /> : reason ? <Task /> : p === 'a' ? <Settings typed={typed} say={say} /> : <Order typed={typed} say={say} />}
      </Win>
      {look === 'beside' && <Beside />}
      {drawn}
    </div>
  )
}
/** "This is not me" at the end of the row of buttons, as the chosen sample of round 12 had it. */
function Beside() {
  const slot = useSlot('.croft-signin:not([data-other]) .croft-signin-ways')
  return slot && createPortal(<button type="button" className="croft-link-button q-beside" onClick={() => press('.croft-signin-head > .croft-link-button')}>To nie ja</button>, slot)
}

const BACK: readonly Act[] = [['end', 'Sesja się skończyła']]
export const After = ({ v, p }: Props) => <Sessions p={p} start="end" provider={p === 'b'} says={v === 2} acts={[['anna', 'Zaloguj Annę'], ['marek', 'Zaloguj kogoś innego'], ['warn', 'Sesja zaraz się skończy'], ...BACK]} />
export const Last = ({ v, p }: Props) => <Sessions p={p} start="warn" seconds={63} look={`last-${v}`} acts={[['minute', 'Ostatnia minuta'], ['warn', 'Pięć minut do końca']]} />
export const Next = ({ v, p }: Props) => <Sessions p={p} start="end" other home={v === 2} acts={[['marek', 'Zaloguj Marka'], ...BACK]} />
export const NotMe = ({ v, p }: Props) => <Sessions p={p} start="end" provider={p === 'b'} look={v === 2 ? 'beside' : undefined} acts={BACK} />
export const SHORT = {
  'd-lost': () => <Sessions p="a" start="end" lost acts={[['lost', 'Połączenie wraca albo ginie'], ...BACK]} />,
  'd-sentence': () => <Sessions p="b" start="end" provider acts={BACK} />,
  'd-key': () => <Sessions p="a" start="end" other acts={BACK} />,
  'd-note': () => <Sessions p="a" start="on" page="task" other acts={BACK} />,
}
