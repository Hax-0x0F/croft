// Question 2: a thing made in steps, where each step needs the answer of the one before.
import { Radio } from '@base-ui/react/radio'
import { RadioGroup } from '@base-ui/react/radio-group'
import { Dialog } from '@base-ui/react/dialog'
import { Check, ChevronDown, LoaderCircle, X } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Button, DataTable, Message, Page, SelectField, TextField, Toast } from '../../../src'
import { ActionButton, Submit } from '../../../src/button'
import { Glyph } from '../../../src/content'
import { usePhone } from '../../../src/screen'
import { useActs, Win, type Kind, type Props } from './shared'

type Kit = {
  kind: Kind; list: string; add: string; added: string; steps: readonly [string, string, string]
  found: { label: string; busy: string; again: string; options: readonly { value: string; note: string }[] }
  where: { label: string; options: readonly string[] }
  field: { label: string; hint: string; good: string; check: (text: string) => string | undefined; tell: (text: string) => string; secret?: boolean }
  sending: string
  test: { busy: string; ok: string; bad: string }
  columns: readonly [string, string, string]; there: readonly (readonly [string, string, string])[]
}
const KITS: Record<'a' | 'b', Kit> = {
  a: {
    kind: 'home', list: 'Urządzenia', add: 'Dodaj urządzenie', added: 'Dodano', steps: ['Urządzenie', 'Parowanie', 'Test'],
    found: { label: 'Znalezione w pobliżu', busy: 'Szukam w pobliżu', again: 'Szukaj ponownie', options: [{ value: 'Czujnik drzwi', note: 'Sygnał dobry' }, { value: 'Żarówka E27', note: 'Sygnał dobry' }, { value: 'Gniazdko z licznikiem', note: 'Sygnał słaby' }] },
    where: { label: 'Pokój', options: ['Korytarz', 'Kuchnia', 'Salon', 'Garaż'] },
    field: { label: 'Kod z naklejki', hint: 'Osiem cyfr na spodzie urządzenia.', good: '4821 0937', check: (x) => (x.replace(/\s/g, '').match(/^\d{8}$/) ? undefined : 'Kod ma 8 cyfr.'), tell: (x) => `Kod ${x}` },
    sending: 'Paruję', test: { busy: 'Sprawdzam, czy urządzenie odpowiada', ok: 'Odpowiada po 0,3 s', bad: 'Urządzenie nie odpowiada. Podejdź z nim bliżej bramki.' },
    columns: ['Urządzenie', 'Pokój', 'Stan'], there: [['Czujnik dymu', 'Kuchnia', 'Działa'], ['Lampa sufitowa', 'Salon', 'Działa'], ['Roleta', 'Salon', 'Działa']],
  },
  b: {
    kind: 'copies', list: 'Miejsca', add: 'Dodaj miejsce', added: 'Dodano', steps: ['Miejsce', 'Dostęp', 'Próba zapisu'],
    found: { label: 'Znalezione w sieci', busy: 'Szukam w sieci', again: 'Szukaj ponownie', options: [{ value: 'Dysk w biurze', note: 'Wolne 2,1 TB' }, { value: 'Serwer w piwnicy', note: 'Wolne 640 GB' }, { value: 'Stary komputer', note: 'Wolne 38 GB' }] },
    where: { label: 'Folder', options: ['kopie', 'kopie/biuro', 'archiwum'] },
    field: { label: 'Hasło do miejsca', hint: 'To samo, którym otwierasz je na komputerze.', good: 'przyklad-hasla', secret: true, check: (x) => (x.trim() ? undefined : 'Wpisz hasło.'), tell: () => 'Hasło przyjęte' },
    sending: 'Łączę', test: { busy: 'Zapisuję i odczytuję plik próbny', ok: 'Zapis działa, 96 MB/s', bad: 'Nie da się zapisać pliku. Sprawdź uprawnienia do folderu.' },
    columns: ['Miejsce', 'Folder', 'Stan'], there: [['Chmura', 'kopie/biuro', 'Działa'], ['Dysk przenośny', 'kopie', 'Działa']],
  },
}
const LAST = 'Podsumowanie'
type Test = 'no' | 'busy' | 'ok' | 'bad'
type Start = 'new' | 'two' | 'bad' | 'last'

/** The answers and what they still depend on. The three versions know only this. */
function useSteps(kit: Kit, start: Start, foldsByItself: boolean) {
  const begun = start !== 'new'
  const [thing, setThing] = useState(begun ? kit.found.options[0].value : undefined)
  const [where, setWhere] = useState(kit.where.options[0])
  const [text, setText] = useState(start === 'bad' || start === 'last' ? kit.field.good : '')
  const [joined, setJoined] = useState(start === 'bad' || start === 'last')
  const [test, setTest] = useState<Test>(start === 'last' ? 'ok' : start === 'bad' ? 'bad' : 'no')
  const [at, setAt] = useState({ new: 0, two: 1, bad: 2, last: 3 }[start])
  const [busy, setBusy] = useState<'find' | 'join' | undefined>(start === 'new' ? 'find' : undefined)
  const [wrong, setWrong] = useState<string>()
  // An earlier answer changed after a later step was done.
  const [again, setAgain] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const wait = (ms: number, then: () => void) => { clearTimeout(timer.current); timer.current = setTimeout(then, ms) }
  useEffect(() => { if (start === 'new') wait(1400, () => setBusy(undefined)); return () => clearTimeout(timer.current) }, [start])

  /** How far the answers reach: the first step that is not done. */
  const reached = !thing ? 0 : !joined ? 1 : test !== 'ok' ? 2 : 3
  const run = () => { setTest('busy'); wait(1600, () => { setTest('ok'); if (foldsByItself) setAt(3) }) }
  const go = (to: number) => {
    if (busy) return
    if (test === 'busy') { clearTimeout(timer.current); setTest('no') }
    setWrong(undefined)
    setAt(to)
    if (to === 2 && (test === 'no' || test === 'busy')) run()
  }
  const choose = (value: string) => { if (value === thing) return; if (joined) setAgain(true); setThing(value); setText(''); setJoined(false); setTest('no'); setWrong(undefined) }
  const type = (value: string) => { setText(value); setWrong(undefined); setJoined(false); setTest('no') }
  const next = () => {
    if (at === 0) { if (thing) go(joined && foldsByItself ? reached : 1); else setWrong('Wybierz jedno z listy.') }
    else if (at === 1) {
      const why = kit.field.check(text)
      if (why) { setWrong(why); return }
      setAgain(false)
      if (joined) { go(foldsByItself ? reached : 2); return }
      setBusy('join')
      wait(1200, () => { setBusy(undefined); setJoined(true); setAt(2); run() })
    } else go(3)
  }
  /** From the text of a done step. A test has nothing to change, so it runs again. */
  const back = (to: number) => { go(to); if (to === 2) run() }
  const find = () => { setBusy('find'); wait(1400, () => setBusy(undefined)) }
  const answers = [thing && `${thing}, ${where}`, joined && kit.field.tell(text), test === 'ok' && kit.test.ok].map((x) => x || undefined)
  return { thing, where, setWhere, text, type, test, run, at, go, next, choose, busy, find, back, wrong, again, reached, answers }
}
type Steps = ReturnType<typeof useSteps>

/** The fields of one step, the same in each version. */
function Body({ kit, s, bare }: { kit: Kit; s: Steps; /** "Try again" stands in the row of buttons below. */ bare?: boolean }) {
  if (s.at === 0) return (
    <>
      <div className="croft-field">
        <span className="croft-label" id="found">{kit.found.label}</span>
        {s.busy === 'find' ? <p className="now" role="status"><LoaderCircle className="croft-turning" size={16} aria-hidden />{kit.found.busy}</p> : (
          <RadioGroup className="found" aria-labelledby="found" value={s.thing ?? null} onValueChange={(x) => s.choose(x as string)}>
            {kit.found.options.map((o) => <label key={o.value}><Radio.Root value={o.value} className="croft-circle" /><span>{o.value}</span><small>{o.note}</small></label>)}
          </RadioGroup>
        )}
        {s.wrong && <p className="croft-error" role="alert">{s.wrong}</p>}
        {s.busy !== 'find' && <button type="button" className="croft-link-button again" onClick={s.find}>{kit.found.again}</button>}
      </div>
      <SelectField label={kit.where.label} value={s.where} onChange={s.setWhere} options={kit.where.options.map((x) => ({ value: x, label: x }))} />
    </>
  )
  if (s.at === 1) return (
    <>
      {s.again && <Message tone="off">{`Nowy wybór: ${s.thing}. Ten krok trzeba powtórzyć.`}</Message>}
      <div className="short"><TextField label={kit.field.label} hint={kit.field.hint} type={kit.field.secret ? 'password' : 'text'} autoComplete="off" value={s.text} onChange={s.type} error={s.wrong} /></div>
    </>
  )
  return s.test === 'bad'
    ? <Message tone="bad" action={bare ? undefined : { label: 'Spróbuj ponownie', onPress: s.run }}>{kit.test.bad}</Message>
    : <p className="now" role="status" data-tone={s.test === 'ok' ? 'ok' : undefined}>{s.test === 'ok' ? <Glyph tone="ok" /> : <LoaderCircle className="croft-turning" size={16} aria-hidden />}{s.test === 'ok' ? kit.test.ok : kit.test.busy}</p>
}
/** One answer as text, with the way back to it. */
function Answer({ name, text, again, onChange }: { name: string; text: string; again: boolean; onChange: () => void }) {
  const word = again ? 'Powtórz' : 'Zmień'
  return <><span className="a-name">{name}<small>{text}</small></span><button type="button" className="croft-change" aria-label={`${word}: ${name}`} onClick={onChange}>{word}</button></>
}
function Summary({ kit, s }: { kit: Kit; s: Steps }) {
  return <ul className="sums">{kit.steps.map((name, i) => <li key={name}><Answer name={name} text={s.answers[i] ?? ''} again={i === 2} onChange={() => s.back(i)} /></li>)}</ul>
}
/** A round mark of one step. */
function Mark({ i, s }: { i: number; s: Steps }) {
  const done = i < s.reached && i !== s.at
  return <span className="mark" data-done={done || undefined} data-now={i === s.at || undefined} aria-hidden="true">{done ? <Check size={14} strokeWidth={3} /> : i + 1}</span>
}
/** The buttons of versions 1 and 3. */
function Foot({ kit, s, onCancel }: { kit: Kit; s: Steps; onCancel: () => void }) {
  const waits = s.at === 2 && s.test !== 'ok' && (s.test === 'bad' ? 'Najpierw test musi się udać.' : 'Test jeszcze trwa.')
  return (
    <div className="croft-actions foot">
      {waits ? <ActionButton kind="primary" action={{ label: 'Dalej', disabled: waits, onPress: () => {} }} /> : <Submit label={s.busy === 'join' ? kit.sending : s.at === 3 ? kit.add : 'Dalej'} busy={!!s.busy} />}
      {s.at > 0 && <Button label="Wstecz" onPress={() => s.go(s.at - 1)} />}
      <Button label="Anuluj" onPress={onCancel} />
    </div>
  )
}
/** A new step takes the focus with its name, so that the keyboard and a screen reader go on from there. */
function Heading({ at, seen, children }: { at: number; seen: boolean; children: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null)
  const [first] = useState(at)
  const moved = useRef(false)
  useEffect(() => { if (at !== first) moved.current = true; if (moved.current) ref.current?.focus({ preventScroll: true }) }, [at, first])
  return <h2 ref={ref} tabIndex={-1} className={seen ? 'step-title' : 'croft-only'}>{children}</h2>
}
type VersionProps = { kit: Kit; s: Steps; onAdd: () => void; onCancel: () => void }
const nameOf = (kit: Kit, i: number) => kit.steps[i] ?? LAST
const ALL = [0, 1, 2, 3]

/** The form of one step, for versions 1 and 3. */
function One({ kit, s, onAdd, onCancel, seen }: VersionProps & { seen: boolean }) {
  return (
    <form className="croft-form one-step" noValidate onSubmit={(e) => { e.preventDefault(); if (s.at === 3) onAdd(); else s.next() }}>
      <Heading at={s.at} seen={seen}>{nameOf(kit, s.at)}</Heading>
      {s.at === 3 ? <Summary kit={kit} s={s} /> : <Body kit={kit} s={s} />}
      <Foot kit={kit} s={s} onCancel={onCancel} />
    </form>
  )
}
/** Version 1: a row of steps above the form. */
function InRow(props: VersionProps) {
  const { kit, s } = props
  const phone = usePhone()
  return (
    <>
      <nav aria-label="Kroki" className="in-row"><ol>
        {ALL.map((i) => {
          const body = <><Mark i={i} s={s} /><span className={phone ? 'croft-only' : undefined}>{nameOf(kit, i)}</span></>
          return <li key={i} data-done={i < s.reached || undefined}>{i <= s.reached && i !== s.at ? <button type="button" onClick={() => s.go(i)}>{body}</button> : <span aria-current={i === s.at ? 'step' : undefined}>{body}</span>}</li>
        })}
      </ol></nav>
      <One {...props} seen={phone} />
    </>
  )
}
/** Version 2: all steps under each other in one form. What is done is text, as the rows of a list in a form. */
function Stacked({ kit, s, onAdd, onCancel }: VersionProps) {
  const foot = useRef<HTMLDivElement>(null)
  const over = s.at === 3
  const was = useRef(s.at)
  useEffect(() => { if (over && was.current !== 3) foot.current?.querySelector('button')?.focus({ preventScroll: true }); was.current = s.at }, [over, s.at])
  return (
    <form className="croft-form stacked" noValidate onSubmit={(e) => { e.preventDefault(); if (over) onAdd(); else s.next() }}>
      <ol>
        {kit.steps.map((name, i) => (
          <li key={name} data-now={i === s.at || undefined} data-later={(i > s.reached || !s.answers[i]) && i !== s.at || undefined}>
            <div className="line-of">
              <Mark i={i} s={s} />
              {i === s.at ? <Heading at={s.at} seen>{name}</Heading> : s.answers[i] ? <Answer name={name} text={s.answers[i]} again={i === 2} onChange={() => s.back(i)} /> : <span className="a-name">{name}</span>}
            </div>
            {i === s.at && (
              <div className="in-step">
                <Body kit={kit} s={s} bare />
                <div className="croft-actions">{i < 2 && <Submit label={s.busy === 'join' ? kit.sending : 'Dalej'} busy={!!s.busy} />}{i === 2 && s.test === 'bad' && <Button label="Spróbuj ponownie" onPress={s.run} />}<Button label="Anuluj" onPress={onCancel} /></div>
              </div>
            )}
          </li>
        ))}
      </ol>
      {over && <div className="croft-actions" ref={foot}><Submit label={kit.add} /><Button label="Anuluj" onPress={onCancel} /></div>}
    </form>
  )
}
/** Version 3: the steps stand beside the form and keep the answers in view. */
function Beside(props: VersionProps) {
  const { kit, s } = props
  const phone = usePhone()
  const [open, setOpen] = useState(false)
  const list = (
    <ol className="along">
      {ALL.map((i) => {
        const text = i < 3 && s.at !== 3 && i !== s.at ? s.answers[i] : undefined
        const body = <><Mark i={i} s={s} /><span className="a-name">{nameOf(kit, i)}{text && <small>{text}</small>}</span></>
        return <li key={i} data-done={i < s.reached || undefined}>{i <= s.reached && i !== s.at ? <button type="button" onClick={() => { setOpen(false); s.go(i) }}>{body}</button> : <span aria-current={i === s.at ? 'step' : undefined}>{body}</span>}</li>
      })}
    </ol>
  )
  return (
    <div className="beside">
      {phone ? (
        <Dialog.Root open={open} onOpenChange={setOpen}>
          <Dialog.Trigger className="which-step"><Mark i={s.at} s={s} /><span className="a-name">{nameOf(kit, s.at)}<small>Krok {s.at + 1} z 4</small></span><ChevronDown size={18} aria-hidden /></Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Backdrop className="croft-backdrop" />
            <Dialog.Popup className="croft-sheet"><header><Dialog.Title>Kroki</Dialog.Title><Dialog.Close className="croft-icon" aria-label="Zamknij"><X size={18} aria-hidden /></Dialog.Close></header><div>{list}</div></Dialog.Popup>
          </Dialog.Portal>
        </Dialog.Root>
      ) : <nav aria-label="Kroki">{list}</nav>}
      <One {...props} seen={false} />
    </div>
  )
}

const VERSIONS = [InRow, Stacked, Beside]
function Adding({ v, kit, start, onAdd, onCancel }: { v: number; kit: Kit; start: Start; onAdd: (row: readonly [string, string, string]) => void; onCancel: () => void }) {
  const s = useSteps(kit, start, v === 2)
  const Version = VERSIONS[v - 1]
  return <Version kit={kit} s={s} onCancel={onCancel} onAdd={() => onAdd([s.thing!, s.where, 'Działa'])} />
}
export function InSteps({ v, p }: Props) {
  const kit = KITS[p === 'b' ? 'b' : 'a']
  const [view, setView] = useState<{ start?: Start; turn: number }>({ start: 'two', turn: 0 })
  const [rows, setRows] = useState(kit.there)
  const [undo, setUndo] = useState<string>()
  const show = (start?: Start) => { setView({ start, turn: view.turn + 1 }) }
  const acts = useActs([['new', 'Pierwszy krok'], ['two', 'Drugi krok'], ['bad', 'Test się nie udał'], ['last', 'Koniec']], (id) => { setUndo(undefined); show(id as Start) })
  return (
    <Win kind={kit.kind} here={1} go={(href) => { if (href !== '#1') return false; show(); return true }}>
      {view.start ? (
        <Page title={kit.add} back={{ href: '#1', label: kit.list }}>
          <Adding key={view.turn} v={v} kit={kit} start={view.start} onCancel={() => show()} onAdd={(row) => { setRows([row, ...kit.there]); setUndo(row[0]); show() }} />
        </Page>
      ) : (
        <Page title={kit.list} action={{ label: kit.add, onPress: () => { setUndo(undefined); show('new') } }}>
          <DataTable label={kit.list} rows={rows} rowKey={(r) => r.join()} empty={{ title: 'Nic tu nie ma.' }}
            columns={[{ header: kit.columns[0], cell: (r) => r[0] }, { header: kit.columns[1], cell: (r) => r[1] }, { header: kit.columns[2], cell: (r) => ({ tone: 'ok', text: r[2] }) }]} />
        </Page>
      )}
      {undo && <Toast action={{ label: 'Cofnij', onPress: () => { setRows(kit.there); setUndo(undefined) } }} onClose={() => setUndo(undefined)}>{`${kit.added}: ${undo}.`}</Toast>}
      {acts}
    </Win>
  )
}
