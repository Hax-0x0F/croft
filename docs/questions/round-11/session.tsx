// Question 7: the session is about to end. The warning beside the other boxes at the bottom, and signing in over the page.
import { Dialog } from '@base-ui/react/dialog'
import { IdCard, KeyRound } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Form, NumberField, Page, Row, Rows, Section, SelectField, Switch, TextField, Toast } from '../../../src'
import { ActionButton, Submit } from '../../../src/button'
import { Glyph } from '../../../src/content'
import { useActs, Win, type Props } from './shared'

// "Od nowa" loads the sample again and must not ask about its made-up changes.
addEventListener('beforeunload', (e) => e.stopImmediatePropagation(), true)

type State = 'on' | 'warn' | 'out'
const LEFT = 300
const clock = (n: number) => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`
const WAS = { name: 'Dom', heat: 21, night: true, away: false }

/** The pressed button is gone with its box. The focus goes to the title, and not out of the page. */
const keepFocus = () => { if (document.activeElement === document.body) document.querySelector<HTMLElement>('.croft-main h1')?.focus({ preventScroll: true }) }

export function Session({ v, p }: Props) {
  const [state, setState] = useState<State>('warn')
  const [left, setLeft] = useState(LEFT)
  const [lost, setLost] = useState(false)
  const [busy, setBusy] = useState<'stay' | 'connect' | 'save' | 'enter'>()
  const [said, say] = useState<string>()
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const later = (what: typeof busy, then: () => void) => { setBusy(what); clearTimeout(timer.current); timer.current = setTimeout(() => { setBusy(undefined); then(); setTimeout(keepFocus, 50) }, 900) }
  useEffect(() => { if (state !== 'warn') return; const tick = setInterval(() => setLeft((n) => Math.max(0, n - 1)), 1000); return () => clearInterval(tick) }, [state])
  if (state === 'warn' && left === 0) setState('out')
  const acts = useActs([['warn', 'Sesja zaraz się skończy'], ['out', 'Sesja się skończyła'], ['lost', lost ? 'Połączenie wraca' : 'Brak połączenia']], (id) => {
    if (id === 'lost') { setLost(!lost); setError(undefined); return }
    say(undefined); setLeft(LEFT); setState(id as State)
  })

  // The settings of a home: values that wait for "Save".
  const [saved, setSaved] = useState(WAS)
  const [draft, setDraft] = useState({ ...WAS, name: 'Dom nad stawem' })
  const [error, setError] = useState<string>()
  const set = (change: Partial<typeof WAS>) => { setDraft({ ...draft, ...change }); setError(undefined) }
  const changes = (Object.keys(WAS) as (keyof typeof WAS)[]).filter((k) => saved[k] !== draft[k]).length
  const save = () => (lost ? setError('Nie zapisano, bo nie ma połączenia.') : later('save', () => { setSaved(draft); say('Zapisano ustawienia.') }))
  const discard = () => { setDraft(saved); setError(undefined) }

  const stay = { label: 'Przedłuż', busy: busy === 'stay', disabled: lost && 'Najpierw musi wrócić połączenie.', onPress: () => later('stay', () => { setState('on'); say('Sesja potrwa jeszcze godzinę.') }) } as const
  const connect = { label: 'Połącz teraz', busy: busy === 'connect', onPress: () => later('connect', () => { setLost(false); setError(undefined) }) }
  const ending = (
    <p role="alert"><span aria-hidden="true">Sesja skończy się za <span className="s-clock">{clock(left)}</span></span><span className="croft-only">Sesja skończy się za kilka minut.</span></p>
  )
  const enter = () => later('enter', () => { setState('on'); say('Zalogowano.') })
  const provider = p === 'b'
  const settings = { changes, busy: busy === 'save', error, onSave: save, onDiscard: discard }

  const fields = (
    <>
      <Section title="Dom"><div className="s-fields"><TextField label="Nazwa" value={draft.name} onChange={(name) => set({ name })} /><NumberField label="Temperatura" unit="°C" value={draft.heat} onChange={(x) => set({ heat: x ?? WAS.heat })} /></div></Section>
      <Section title="Kiedy nikogo nie ma"><Rows>
        <Row label="Obniż temperaturę w nocy" control={<Switch label="Obniż temperaturę w nocy" checked={draft.night} onChange={(night) => set({ night })} />} />
        <Row label="Zasłoń rolety po wyjściu" control={<Switch label="Zasłoń rolety po wyjściu" checked={draft.away} onChange={(away) => set({ away })} />} />
      </Rows></Section>
    </>
  )
  const page = provider ? <Booking say={say} /> : v === 1 ? <Page title="Ustawienia" save={settings}>{fields}</Page> : <div className="s-settings"><Page title="Ustawienia" save={{ ...settings, changes: 0 }}>{fields}</Page></div>
  const lines: ReactNode[] = v === 1 || state === 'out' ? [] : [
    state === 'warn' && <div key="end" className="s-line"><Glyph tone="warn" />{ending}<div><ActionButton action={stay} /></div></div>,
    lost && <div key="lost" className="s-line"><Glyph tone="warn" /><p>Brak połączenia od 09:42</p><div><ActionButton action={connect} /></div></div>,
    !provider && changes > 0 && <div key="save" className="s-line" data-bad={!!error || undefined} role="group" aria-label="Niezapisane zmiany">{error && <Glyph tone="bad" />}<p role={error ? 'alert' : undefined}>{error ?? `Niezapisane zmiany: ${changes}`}</p><div><ActionButton kind="primary" action={{ label: 'Zapisz', onPress: save, busy: busy === 'save' }} /><ActionButton action={{ label: 'Odrzuć', onPress: discard }} /></div></div>,
  ].filter(Boolean)
  return (
    <>
      <Win kind={provider ? 'rooms' : 'home'} here={provider ? 1 : 3} lost={v === 1 && lost ? { since: '09:42', onRetry: connect.onPress, busy: connect.busy } : undefined}>
        <div className="s-page">{page}</div>
        {v === 1 && state === 'warn' && <div className="croft-toast s-end"><Glyph tone="warn" />{ending}<ActionButton action={stay} /></div>}
        {lines.length > 0 && <div className="croft-toast s-one">{lines}</div>}
        {said && <div className="s-said" data-lines={lines.length}><Toast onClose={() => say(undefined)}>{said}</Toast></div>}
      </Win>
      <Again v={v} open={state === 'out'} provider={provider} busy={busy === 'enter'} onEnter={enter} />
      {acts}
    </>
  )
}

function Booking({ say }: { say: (text: string) => void }) {
  const [title, setTitle] = useState('Szkolenie z pierwszej pomocy')
  const [room, setRoom] = useState('ogrod')
  const [people, setPeople] = useState<number | undefined>(18)
  return (
    <Page title="Nowa rezerwacja" back={{ href: '#1', label: 'Rezerwacje' }}>
      <Form submit="Zarezerwuj" cancelHref="#1" changed={false} onSubmit={() => say('Zarezerwowano.')}>
        <TextField label="Na co" value={title} onChange={setTitle} />
        <SelectField label="Sala" value={room} onChange={setRoom} options={[{ value: 'ogrod', label: 'Sala przy ogrodzie' }, { value: 'duza', label: 'Duża sala' }, { value: 'strych', label: 'Strych' }]} />
        <NumberField label="Ile osób" unit="os." value={people} onChange={setPeople} />
      </Form>
    </Page>
  )
}

/** Signing in over the page: a window in the middle, or the box at the bottom where the warning stood. */
function Again({ v, open, provider, busy, onEnter }: { v: number; open: boolean; provider: boolean; busy: boolean; onEnter: () => void }) {
  const form = useRef<HTMLFormElement>(null)
  const [pass, setPass] = useState('')
  const [error, setError] = useState<string>()
  const [shown, setShown] = useState(open)
  if (shown !== open) { setShown(open); setPass(''); setError(undefined) }
  const send = () => {
    const wrong = !pass ? 'Wpisz hasło.' : pass === 'zle' ? 'Hasło się nie zgadza.' : undefined
    setError(wrong)
    if (wrong) form.current?.querySelector('input')?.focus()
    else onEnter()
  }
  const who = <div className="s-who"><span className="croft-avatar" aria-hidden="true">AL</span><span>Anna Lis<small>anna@example.com</small></span></div>
  return (
    <Dialog.Root open={open}>
      <Dialog.Portal>
        <Dialog.Backdrop className="croft-backdrop" />
        <Dialog.Popup className={v === 1 ? 'croft-dialog s-window' : 'croft-toast s-bottom'} data-provider={provider || undefined}>
          <div className="s-head"><Dialog.Title>Zaloguj się ponownie</Dialog.Title>{who}</div>
          {provider ? <ActionButton kind="primary" action={{ label: 'Użyj konta pracownika', icon: <IdCard size={16} aria-hidden />, busy, onPress: onEnter }} /> : (
            <form ref={form} noValidate onSubmit={(e) => { e.preventDefault(); if (!busy) send() }}>
              <TextField label="Hasło" type="password" autoComplete="current-password" value={pass} onChange={(x) => { setPass(x); setError(undefined) }} error={error} />
              <div className="s-ways"><Submit label="Zaloguj się" busy={busy} /><ActionButton action={{ label: 'Użyj klucza dostępu', icon: <KeyRound size={16} aria-hidden />, onPress: onEnter, disabled: busy && 'Trwa logowanie.' }} /></div>
            </form>
          )}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
