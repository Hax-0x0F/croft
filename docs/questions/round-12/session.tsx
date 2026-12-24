// Question 5: a session has ended, and a different person comes to the screen. The box at the bottom is the one that
// round 11 chose: signing in happens in it, over the page.
import { Dialog } from '@base-ui/react/dialog'
import { KeyRound } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Form, NumberField, Page, Row, Rows, Section, SelectField, Switch, TextField, Toast } from '../../../src'
import { ActionButton, Submit } from '../../../src/button'
import { Glyph } from '../../../src/content'
import { useActs, Win, type Props } from './shared'

const ANNA = 'anna@example.com', MAREK = ['Marek Wrona', 'Domownik'] as const
const HOME = { name: 'Dom', heat: 21, night: true, away: false }
const EMPTY = { who: '', what: 'kubek', many: undefined as number | undefined, note: '' }
type Home = typeof HOME
type Order = typeof EMPTY
/** `in`: Anna works. `out`: her session has ended. `other`: somebody else has signed in. */
type State = 'in' | 'out' | 'other'

export function Session({ v, p }: Props) {
  const [state, setState] = useState<State>('out')
  // The versions differ in what a different person reads, so the box opens there.
  const [other, setOther] = useState(true)
  const [saved, setSaved] = useState<Home>(HOME)
  const [home, setHome] = useState<Home>({ ...HOME, name: 'Dom nad stawem', heat: 19 })
  const [order, setOrder] = useState<Order>({ who: 'Ewa Zima', what: 'kubek', many: 6, note: 'Zapakować na prezent, jeden bilecik na całość.' })
  const [said, say] = useState<string>()
  const [busy, setBusy] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  const changes = (Object.keys(HOME) as (keyof Home)[]).filter((k) => saved[k] !== home[k]).length
  const dirty = p === 'a' ? changes > 0 : !!(order.who || order.note || order.many)
  const later = (then: () => void) => {
    setBusy(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => { setBusy(false); then(); setTimeout(() => { if (document.activeElement === document.body) document.querySelector<HTMLElement>('.croft-main h1')?.focus({ preventScroll: true }) }, 60) }, 700)
  }
  const enter = (email: string) => later(() => {
    if (email.trim().toLowerCase() === ANNA) { setState('in'); say('Zalogowano.'); return }
    // Version 1: what the first person had typed is gone. Version 2: it waits for her.
    if (v === 1) { setHome(saved); setOrder(EMPTY) }
    setState('other')
    say(`Zalogowano jako ${MAREK[0]}.`)
  })
  const acts = useActs(state === 'other' ? [['anna', 'Anna wraca']] : state === 'out' ? [[other ? 'same' : 'other', other ? 'Przychodzi Anna' : 'Przychodzi ktoś inny']] : [['out', 'Sesja się skończyła']], (id) => {
    if (id === 'anna') { setState('in'); say(v === 2 && dirty ? 'Wróciły Twoje niezapisane zmiany z dziś, 14:05.' : 'Zalogowano jako Anna Lis.'); return }
    say(undefined)
    setState('out')
    setOther(id === 'other')
  })

  const settings = (
    <div className="s-settings"><Page title="Ustawienia" save={{ changes: 0, onSave: () => {}, onDiscard: () => {} }}>
      <Section title="Dom"><div className="s-fields"><TextField label="Nazwa" value={home.name} onChange={(name) => setHome({ ...home, name })} /><NumberField label="Temperatura" unit="°C" value={home.heat} onChange={(x) => setHome({ ...home, heat: x ?? HOME.heat })} /></div></Section>
      <Section title="Kiedy nikogo nie ma"><Rows>
        <Row label="Obniż temperaturę w nocy" control={<Switch label="Obniż temperaturę w nocy" checked={home.night} onChange={(night) => setHome({ ...home, night })} />} />
        <Row label="Zasłoń rolety po wyjściu" control={<Switch label="Zasłoń rolety po wyjściu" checked={home.away} onChange={(away) => setHome({ ...home, away })} />} />
      </Rows></Section>
    </Page></div>
  )
  const form = (
    <Page title="Nowe zamówienie" back={{ href: '#1', label: 'Zamówienia' }}>
      <Form submit="Utwórz zamówienie" cancelHref="#1" changed={false} onSubmit={() => { setOrder(EMPTY); say('Utworzono zamówienie.') }}>
        <TextField label="Klient" value={order.who} onChange={(who) => setOrder({ ...order, who })} />
        <SelectField label="Co" value={order.what} onChange={(what) => setOrder({ ...order, what })} options={[{ value: 'kubek', label: 'Kubek „Morze”' }, { value: 'talerz', label: 'Talerz głęboki' }, { value: 'miska', label: 'Miska' }]} />
        <NumberField label="Ile" unit="szt." value={order.many} onChange={(many) => setOrder({ ...order, many })} />
        <TextField label="Uwagi" optional long value={order.note} onChange={(note) => setOrder({ ...order, note })} />
      </Form>
    </Page>
  )
  const start = p === 'a' ? (
    <Page state={{ tone: 'ok', title: 'W domu wszystko działa' }}>
      <Section title="Teraz"><Rows><Row label="Salon" value="21 °C" /><Row label="Sypialnia" value="19 °C" /><Row label="Drzwi" value="Zamknięte" /></Rows></Section>
    </Page>
  ) : (
    <Page state={{ tone: false, title: 'Dziś do spakowania: 4 zamówienia' }}>
      <Section title="Najbliższe"><Rows><Row label="Zamówienie 1041" value="dziś, 16:00" /><Row label="Zamówienie 1042" value="dziś, 16:00" /><Row label="Zamówienie 1045" value="jutro, 10:00" /></Rows></Section>
    </Page>
  )
  const box = state === 'in' && p === 'a' && changes > 0
  return (
    // Anybody may stand at a screen whose session has ended, so the page keeps its shape and cannot be read.
    <div className={state === 'out' ? 's-hidden' : undefined}>
      <Win kind={p === 'a' ? 'home' : 'orders'} here={state === 'other' ? 0 : p === 'a' ? 3 : 1} who={state === 'other' ? MAREK : undefined}>
        <div className="s-page">{state === 'other' ? start : p === 'a' ? settings : form}</div>
        {box && (
          <div className="croft-toast s-one"><div className="s-line" role="group" aria-label="Niezapisane zmiany"><p>Niezapisane zmiany: {changes}</p><div>
            <ActionButton kind="primary" action={{ label: 'Zapisz', onPress: () => { setSaved(home); say('Zapisano ustawienia.') } }} /><ActionButton action={{ label: 'Odrzuć', onPress: () => setHome(saved) }} />
          </div></div></div>
        )}
        {said && <div className="s-said" data-lines={box ? 1 : 0}><Toast onClose={() => say(undefined)}>{said}</Toast></div>}
      </Win>
      <SignInBox v={v} open={state === 'out'} other={other} onOther={setOther} dirty={dirty} busy={busy} onEnter={enter} />
      {acts}
    </div>
  )
}

function SignInBox({ v, open, other, onOther, dirty, busy, onEnter }: { v: number; open: boolean; other: boolean; onOther: (other: boolean) => void; dirty: boolean; busy: boolean; onEnter: (email: string) => void }) {
  const form = useRef<HTMLFormElement>(null)
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('')
  const [tried, setTried] = useState(false)
  // The sample opens with the box, and must not take the focus from the page of questions.
  const first = useRef(true)
  const at = `${open}/${other}`
  const [shown, setShown] = useState(at)
  if (shown !== at) { setShown(at); setEmail(''); setPass(''); setTried(false) }
  useEffect(() => { if (first.current) { first.current = false; return } if (open) form.current?.querySelector('input')?.focus() }, [open, other])
  const send = () => {
    setTried(true)
    if (other && !email.trim()) form.current?.querySelectorAll('input')[0].focus()
    else if (!pass) form.current?.querySelector<HTMLElement>('input[type=password]')?.focus()
    else onEnter(other ? email : ANNA)
  }
  return (
    <Dialog.Root open={open}>
      <Dialog.Portal>
        <Dialog.Backdrop className="croft-backdrop" />
        <Dialog.Popup className="croft-toast s-bottom" initialFocus={false}>
          <div className="s-head">
            <Dialog.Title>{other ? 'Zaloguj się na swoje konto' : 'Zaloguj się ponownie'}</Dialog.Title>
            {other
              ? dirty && <p className="s-warn" data-tone={v === 1 ? 'warn' : 'off'}><Glyph tone={v === 1 ? 'warn' : 'off'} /><span>{v === 1 ? 'Niezapisane zmiany Anny Lis przepadną.' : 'Niezapisane zmiany Anny Lis poczekają na nią na tym komputerze.'}</span></p>
              : <div className="s-who"><span className="croft-avatar" aria-hidden="true">AL</span><span>Anna Lis<small>{ANNA}</small></span></div>}
          </div>
          <form ref={form} noValidate onSubmit={(e) => { e.preventDefault(); if (!busy) send() }}>
            <div className="s-row">
              {other && <TextField key="mail" label="E-mail" type="email" autoComplete="username" value={email} onChange={setEmail} error={tried && !email.trim() ? 'Wpisz e-mail.' : undefined} />}
              <TextField key="pass" label="Hasło" type="password" autoComplete="current-password" value={pass} onChange={setPass} error={tried && !pass ? 'Wpisz hasło.' : undefined} />
            </div>
            <div className="s-ways">
              <Submit label="Zaloguj się" busy={busy} />
              {!other && <ActionButton action={{ label: 'Użyj klucza dostępu', icon: <KeyRound size={16} aria-hidden />, onPress: () => onEnter(ANNA), disabled: busy && 'Trwa logowanie.' }} />}
              <button type="button" className="croft-link-button" aria-disabled={busy || undefined} onClick={() => { if (!busy) onOther(!other) }}>{other ? 'Wróć do Anny Lis' : 'To nie ja'}</button>
            </div>
          </form>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
