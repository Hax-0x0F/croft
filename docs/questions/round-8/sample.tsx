// The live versions of round 8 and the examples beside the short decisions. All data is made up.
import { Bell, Bot, CircleCheck, CircleHelp, Database, HardDrive, History, KeyRound, Layers, ListChecks, LoaderCircle, Search, ShieldCheck, Settings as Cog, ChevronDown, ChevronLeft, UserRound, Users } from 'lucide-react'
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKey, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { createRoot } from 'react-dom/client'
import {
  Button, CroftProvider, DataGrid, DataTable, defineBrand, Empty, Facts, Message, Meter, Page, Row, Rows, SearchField, Section, Select, SelectField, Shell, Status, TextField, Toast, useSorted, Workbench,
  type GridColumn, type Highlights,
} from '../../../src'
import { Glyph } from '../../../src/content'
import { SortButton } from '../../../src/sort'
import { DEVICES, FILES, gb, type Entry } from '../../../demo/backups'
import { at, clock } from '../../../demo/shared'
import { PEOPLE, PROJECTS, TASKS } from '../../../demo/tasks/data'

type Panel = 'a' | 'b'
type Props = { v: number; p: Panel }

/** Waits like a server does. */
function useLater() {
  const [busy, setBusy] = useState(false)
  return [busy, (then: () => void, ms = 900) => { setBusy(true); setTimeout(() => { setBusy(false); then() }, ms) }] as const
}
/** A short word about a press that has no screen in a sample. */
function useSaid() {
  const [said, say] = useState<string>()
  return [said && <Toast onClose={() => say(undefined)}>{said}</Toast>, say] as const
}
/** Escape and a press beside `inside` close what is open. */
function useClose(open: boolean, inside: string, close: () => void) {
  useEffect(() => {
    if (!open) return
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
    const press = (e: PointerEvent) => { if (!(e.target as Element).closest(inside)) close() }
    addEventListener('keydown', key)
    addEventListener('pointerdown', press)
    return () => { removeEventListener('keydown', key); removeEventListener('pointerdown', press) }
  })
}

// ---- a window of a panel
const NAV = {
  copies: { name: 'Kopie', logo: <Database size={20} aria-hidden />, items: [['Stan', ShieldCheck], ['Urządzenia', HardDrive], ['Kopie', Layers], ['Ustawienia', Cog]] },
  robot: { name: 'Odkurzacz', logo: <Bot size={20} aria-hidden />, items: [['Mapa', Bot], ['Plany', ListChecks], ['Historia', History], ['Ustawienia', Cog]] },
  tasks: { name: 'Zadania', logo: <ListChecks size={20} aria-hidden />, items: [['Moje', UserRound], ['Zadania', ListChecks], ['Osoby', Users], ['Ustawienia', Cog]] },
} as const
type Kind = keyof typeof NAV
function Win({ kind, here, bell, first, onFirst, children }: { kind: Kind; here: number; bell?: boolean; first?: boolean; onFirst?: () => void; children: ReactNode }) {
  const s = NAV[kind]
  const [said, say] = useSaid()
  const items = s.items.map(([label, Icon], i) => ({ href: `#${i}`, label, icon: <Icon size={20} aria-hidden /> }))
  const nav = first ? [{ href: '#find', label: 'Szukaj', icon: <Search size={20} aria-hidden /> }, ...items] as const : items
  return (
    // The links of a sample lead nowhere.
    <div onClickCapture={(e) => {
      const link = (e.target as Element).closest('a[href]')
      if (!link) return
      e.preventDefault()
      if (link.getAttribute('href') === '#find') onFirst?.()
      else say(`To próbka: „${link.textContent || link.getAttribute('aria-label')}” nie ma tu ekranu.`)
    }}>
      <Shell name={s.name} logo={s.logo} current={`#${here}`} nav={nav as unknown as [typeof items[number]]} notices={bell ? [] : undefined}
        account={{ name: 'Anna Lis', items: [{ label: 'Wyloguj', onPress: () => say('To próbka: konta nie ma.') }] }}>
        {children}
      </Shell>
      {said}
    </div>
  )
}

// ---- the bell
type Note = readonly ['bad' | 'warn' | 'off', string, string]
const NOTES: Record<Panel, readonly Note[]> = {
  a: [
    ['warn', 'Telefon Łukasza spóźnia się z kopią', 'Od wczoraj'], ['warn', 'Na dysku zostało mało miejsca', '2,2 TB z 4 TB'], ['off', 'Kopie tabletu są wyłączone', 'Od 20 dni'],
    ['bad', 'Komputer w biurze nie ma świeżej kopii', 'Od 9 dni'], ['bad', 'Serwer zdjęć: kopia nieudana', 'Dziś, 09:00'], ['warn', 'Laptop Ani dawno nie był w sieci', '3 dni'],
    ['warn', 'Klucz szyfrowania bez zapisanej kopii', 'Komputer w biurze'], ['off', 'Nowe urządzenie w sieci', '192.0.2.52'], ['warn', 'Kopia trwała dłużej niż zwykle', 'Serwer zdjęć'],
    ['off', 'Zmieniono godzinę kopii', 'Laptop Ani'], ['warn', 'Stare kopie czekają na usunięcie', '14 kopii'], ['off', 'Gotowa nowa wersja panelu', '4.2'],
  ],
  b: [
    ['warn', 'Wyczyść filtr', 'Ostatnio 6 tygodni temu'], ['warn', 'Pojemnik na wodę jest pusty', 'Od rana'], ['off', 'Plan sypialni jest wyłączony', 'Od 2 tygodni'],
    ['bad', 'Robot utknął przy pralce', 'Dziś, 09:57'], ['bad', 'Stacja nie ładuje robota', 'Od godziny'], ['warn', 'Szczotka boczna do wymiany', 'Za 3 tygodnie'],
    ['warn', 'Kuchnia nie była sprzątana', 'Od 3 dni'], ['off', 'Nowy pokój na mapie', 'Bez nazwy'], ['warn', 'Sprzątanie przerwane', 'Wczoraj, 14:00'],
    ['off', 'Zmieniono głośność', 'Cicho'], ['warn', 'Słaba sieć w sypialni', '2 razy dziś'], ['off', 'Gotowa nowa wersja robota', '4.3'],
  ],
}
const WORKS = { a: 'Kopia: Laptop Ani', b: 'Aktualizacja robota' }
const WEIGHT = { bad: 0, warn: 1, off: 2 }
type Open = { col: number; what: 'bell' | 'work' | 'help' }
function Bells({ v, p }: Props) {
  const [running, setRunning] = useState(true)
  const [share, setShare] = useState(43)
  const [open, setOpen] = useState<Open>()
  useEffect(() => { const t = setInterval(() => setShare((n) => (n < 99 ? n + 1 : n)), 2500); return () => clearInterval(t) }, [])
  useClose(!!open, '.pop-bell, .croft-corner', () => setOpen(undefined))
  const flip = (col: number, what: Open['what']) => setOpen(open && open.what === what && open.col === col ? undefined : { col, what })
  const COUNTS = [0, 3, 12]
  const corner = (n: number, col: number, big: boolean) => (
    <div className={`croft-corner flat${big ? ' big' : ''}`}>
      {v === 4 && running && (
        <button type="button" className="croft-icon" aria-label={`Trwa: ${WORKS[p]}, ${share} %`} title={`Trwa: ${WORKS[p]}`} aria-expanded={open?.what === 'work' && open.col === col} onClick={() => flip(col, 'work')}>
          <LoaderCircle className="croft-turning own-mark" size={20} aria-hidden />
        </button>
      )}
      <button type="button" className="croft-icon" aria-label={`Komunikaty: ${n}${running ? '. Trwa praca' : ''}`} aria-expanded={open?.what === 'bell' && open.col === col} onClick={() => flip(col, 'bell')}>
        <Bell size={20} aria-hidden />
        {v === 1 && running && <svg className="croft-orbit" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="23" pathLength="100" /><circle cx="24" cy="24" r="23" pathLength="100" /></svg>}
        {v === 2 && running && <span className="bell-line" aria-hidden="true" />}
        {v === 3 && running ? <span className="bell-spin" aria-hidden="true" /> : n > 0 && <span className="croft-badge" data-tone={n > 3 ? 'bad' : 'warn'} aria-hidden="true">{n}</span>}
      </button>
      {!big && <button type="button" className="croft-icon" aria-label="Pomoc" aria-expanded={open?.what === 'help' && open.col === col} onClick={() => flip(col, 'help')}><CircleHelp size={20} aria-hidden /></button>}
    </div>
  )
  const work = running && (
    <li className="croft-running">
      <Meter label={WORKS[p]} value={share} max={100} text={`${share} %`} limits={false} />
      <div><small>Około {Math.ceil((100 - share) / 8)} min</small><button type="button" className="croft-button" onClick={() => setRunning(false)}>Zatrzymaj</button></div>
    </li>
  )
  const list = () => {
    const n = COUNTS[open!.col]
    const notes = NOTES[p].slice(0, n).toSorted((a, b) => WEIGHT[a[0]] - WEIGHT[b[0]])
    const withWork = v !== 4 && running
    if (open!.what === 'help') return <><h2>Pomoc</h2><p>Objaśnienia do tego ekranu.</p></>
    if (open!.what === 'work') return <><h2>Trwa</h2>{work ? <ul role="list">{work}</ul> : <p>Nic już nie trwa.</p>}</>
    return (
      <>
        <h2>{v === 3 && running ? `Komunikaty: ${n}` : 'Komunikaty'}</h2>
        {!notes.length && !withWork ? <p>Nie ma nic nowego.</p> : (
          <ul role="list">
            {withWork && work}
            {notes.map(([tone, text, note]) => <li key={text}><div data-tone={tone}><Glyph tone={tone} /><span>{text}<small>{note}</small></span></div></li>)}
          </ul>
        )}
      </>
    )
  }
  return (
    <div className="bells">
      <div className="bell-grid">
        {COUNTS.map((n) => <span key={n} className="muted small">{n === 0 ? '0 komunikatów' : n === 3 ? '3 komunikaty' : '12 komunikatów'}</span>)}
        {COUNTS.map((n, i) => <div key={n} className="bell-big">{corner(n, i, true)}</div>)}
        {COUNTS.map((n, i) => <div key={n} className="bell-real">{corner(n, i, false)}</div>)}
      </div>
      <Button label={running ? 'Zakończ pracę' : 'Uruchom pracę'} onPress={() => { setRunning(!running); setShare(43); setOpen(undefined) }} />
      {open && <div className="croft-popup croft-notices pop-bell" role="dialog" aria-label="Lista pod rogiem">{list()}</div>}
    </div>
  )
}

// ---- no permission
const PERM = {
  a: { title: 'Serwer zdjęć', facts: [['Kopia', 'Codziennie, 09:00'], ['Przechowuj', 'Rok'], ['Ostatnia kopia', 'Wczoraj, 09:00']], acts: ['Zrób kopię', 'Zmień plan'], remove: 'Usuń urządzenie', free: 'Pokaż pliki', shown: [['Dokumenty', '5 MB'], ['Zdjęcia', '302 MB']] },
  b: { title: 'Odkurzacz', facts: [['Plan', 'Cały dom'], ['Kiedy', 'pon. i czw., 09:00'], ['Ostatnie sprzątanie', 'Wczoraj, 14:00']], acts: ['Sprzątaj', 'Zmień plan'], remove: 'Usuń plan', free: 'Pokaż historię', shown: [['Wczoraj, 14:00', '12 m²'], ['Wczoraj, 09:00', '43 m²']] },
} as const
function Permission({ v, p }: Props) {
  const s = PERM[p]
  const [shown, setShown] = useState(false)
  const [flash, setFlash] = useState(0)
  const all = [...s.acts, s.remove]
  const why = 'Może to tylko administrator. Poproś: Anna Lis.'
  return (
    <main className="croft-main part">
      <Page title={s.title}>
        <Section title="Plan">
          <Facts items={s.facts} />
          {v === 1 && <div className="croft-actions">{all.map((a) => <button type="button" key={a} className="croft-button" data-kind={a === s.remove ? 'danger' : 'secondary'} disabled>{a}</button>)}</div>}
          {v === 3 && (
            <div className="why">
              <div className="croft-actions">{all.map((a) => <button type="button" key={a} className="croft-button" aria-disabled="true" aria-describedby="why" onClick={() => setFlash(flash + 1)}>{a}</button>)}</div>
              <p id="why" key={flash} data-flash={flash > 0 || undefined}>{why}</p>
            </div>
          )}
          {v === 4 && <p className="who-can">Zmienia to administrator: Anna Lis.</p>}
        </Section>
        <Section title={p === 'a' ? 'Pliki' : 'Historia'}>
          {shown && <Facts items={s.shown} />}
          <div><Button label={shown ? 'Zwiń' : s.free} onPress={() => setShown(!shown)} /></div>
        </Section>
      </Page>
    </main>
  )
}

// ---- a page that failed, and an entry that is not there
const FAIL = {
  a: { title: 'Serwer zdjęć', gone: 'Stary laptop', what: 'urządzenia', none: 'Nie ma takiego urządzenia', list: 'Urządzenia', facts: [['Stan', 'Aktualna'], ['Plan', 'Codziennie, 09:00'], ['Ostatnia kopia', 'Wczoraj, 09:00']], rows: [['Serwer zdjęć', 'Aktualna'], ['Komputer w biurze', 'Zaległa']] },
  b: { title: 'Zamówić namioty na festyn', gone: 'Zamówić balony', what: 'zadania', none: 'Nie ma takiego zadania', list: 'Zadania', facts: [['Osoba', 'Anna Lis'], ['Termin', 'Po terminie'], ['Stan', 'W trakcie']], rows: [['Zamówić namioty na festyn', 'W trakcie'], ['Podpisać umowę najmu sali', 'Do zrobienia']] },
} as const
type Fail = (typeof FAIL)[Panel]
function Entries({ s }: { s: Fail }) {
  const [said, say] = useSaid()
  return <><Section title={s.list}><Rows>{s.rows.map(([a, b]) => <Row key={a} label={a} value={b} onPress={() => say(`To próbka: otwiera się „${a}”.`)} />)}</Rows></Section>{said}</>
}
function Broken({ v, s }: { v: number; s: Fail }) {
  const [bad, setBad] = useState(true)
  const [busy, later] = useLater()
  const again = { label: 'Spróbuj ponownie', busy, onPress: () => later(() => setBad(false)) }
  const [home, setHome] = useState(false)
  const back = { href: '#list', label: s.list }
  const error = `Nie udało się wczytać ${s.what}.`
  if (home) return <Page title={s.list}><Entries s={s} /><div><Button label="Od nowa" onPress={() => setHome(false)} /></div></Page>
  if (!bad) return <Page title={s.title} back={back}><Section title="Stan"><Facts items={s.facts} /></Section></Page>
  if (v === 2) return (
    <div className="centred">
      <span data-tone="bad" className="mark"><Glyph tone="bad" /></span>
      <h1>{error.slice(0, -1)}</h1>
      <p>Reszta panelu działa.</p>
      <div className="croft-actions"><Button {...again} /><Button label="Strona główna" onPress={() => setHome(true)} /></div>
    </div>
  )
  if (v === 3) return (
    <Page title={s.list}>
      <Message tone="bad" action={again}>{`Nie udało się otworzyć „${s.title}”.`}</Message>
      <Entries s={s} />
    </Page>
  )
  return <div onClickCapture={(e) => { if ((e.target as Element).closest('a')) setHome(true) }}><Page title={s.title} back={back}><Message tone="bad" action={again}>{error}</Message></Page></div>
}
function Gone({ v, s }: { v: number; s: Fail }) {
  const [home, setHome] = useState(false)
  const back = { href: '#list', label: s.list }
  if (home) return <Page title={s.list}><Entries s={s} /><div><Button label="Od nowa" onPress={() => setHome(false)} /></div></Page>
  if (v === 2) return (
    <div className="centred">
      <span data-tone="off" className="mark"><Glyph tone="off" /></span>
      <h1>{s.none}</h1>
      <p>Mogło zostać usunięte.</p>
      <div className="croft-actions"><Button label={`Pokaż ${s.list.toLowerCase()}`} onPress={() => setHome(true)} /></div>
    </div>
  )
  if (v === 3) return (
    <Page title={s.list}>
      <Message tone="warn">{`Nie ma już „${s.gone}”. Mogło zostać usunięte.`}</Message>
      <Entries s={s} />
    </Page>
  )
  return <div onClickCapture={(e) => { if ((e.target as Element).closest('a')) setHome(true) }}><Page title={s.none} back={back}>{null}</Page></div>
}
function Failure({ v, p }: Props) {
  const s = FAIL[p]
  return (
    <div className="two-states" onClickCapture={(e) => { if ((e.target as Element).closest('a')) e.preventDefault() }}>
      <div><p className="strip">Serwer nie odpowiada</p><main className="croft-main part"><Broken v={v} s={s} /></main></div>
      <div><p className="strip">Wpisu już nie ma</p><main className="croft-main part"><Gone v={v} s={s} /></main></div>
    </div>
  )
}

// ---- a one-time code
function Code({ v, p }: Props) {
  const [code, setCode] = useState('')
  const [wrong, setWrong] = useState(false)
  const [inside, setInside] = useState(false)
  const [other, setOther] = useState(false)
  const [sent, setSent] = useState(0)
  const [busy, later] = useLater()
  const [said, say] = useSaid()
  useEffect(() => { if (!sent) return; const t = setTimeout(() => setSent(sent - 1), 1000); return () => clearTimeout(t) }, [sent])
  const digits = (x: string) => { setCode(x.replace(/\D/g, '').slice(0, 6)); setWrong(false) }
  const submit = () => later(() => { if (code.length < 6 || code === '000000') setWrong(true); else setInside(true) })
  const fresh = () => { setSent(30); setCode(''); setWrong(false) }
  const link = (label: string, press: () => void) => <button type="button" className="link" onClick={press}>{label}</button>
  const newCode = sent ? <span className="muted small" role="status">Nowy kod wysłany. Kolejny za {sent} s.</span> : link('Wyślij nowy kod', fresh)
  const ways = (
    <div className="ways">
      <Button label="Użyj klucza dostępu" icon={<KeyRound size={16} aria-hidden />} onPress={() => say('To próbka: tu pyta o klucz dostępu.')} />
      <Button label="Użyj kodu zapasowego" onPress={() => say('To próbka: tu wpisuje się kod zapasowy.')} />
    </div>
  )
  const error = wrong ? (code.length < 6 ? 'Kod ma 6 cyfr.' : 'Kod się nie zgadza.') : undefined
  const enter = <button type="submit" className="croft-button" data-kind="primary" disabled={busy} data-busy={busy || undefined}>{busy && <LoaderCircle className="croft-turning" size={16} aria-hidden />}Zaloguj się</button>
  return (
    <div className="croft-gate">
      <div className="croft-gate-side"><p>{p === 'a' ? <Database size={24} aria-hidden /> : <Bot size={24} aria-hidden />}{p === 'a' ? 'Kopie' : 'Odkurzacz'}</p></div>
      <main>
        <form noValidate onSubmit={(e) => { e.preventDefault(); if (!busy) submit() }}>
          {inside ? <><h1>Zalogowano</h1><Button label="Od nowa" onPress={() => { setInside(false); setCode('') }} /></> : other && v !== 3 ? (
            <><h1>Zaloguj się inaczej</h1>{ways}{link('Wróć do kodu', () => setOther(false))}</>
          ) : (
            <>
              <h1>Wpisz kod</h1>
              <p className="muted">Wysłaliśmy go na an…@example.com.</p>
              {v === 2 ? (
                <div className="croft-field">
                  <label className="boxes" data-invalid={!!error || undefined}>
                    <span className="croft-only">Kod z e-maila, 6 cyfr</span>
                    <input inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => digits(e.target.value)} />
                    {Array.from({ length: 6 }, (_, i) => <i key={i} aria-hidden="true" data-at={i === Math.min(code.length, 5) || undefined}>{code[i]}</i>)}
                  </label>
                  {error && <span className="croft-error" role="alert">{error}</span>}
                  {newCode}
                </div>
              ) : <TextField label="Kod z e-maila" autoComplete="one-time-code" value={code} onChange={digits} error={error} />}
              {enter}
              {v === 1 && <div className="links">{newCode}{link('Zaloguj się inaczej', () => setOther(true))}</div>}
              {v === 2 && <><p className="croft-or">lub</p><Button label="Zaloguj się inaczej" onPress={() => setOther(true)} /></>}
              {v === 3 && (
                <>
                  <button type="button" className="link" aria-expanded={other} onClick={() => setOther(!other)}>Nie mam kodu<ChevronDown size={14} aria-hidden /></button>
                  {other && <div className="ways">{newCode}{ways}</div>}
                </>
              )}
            </>
          )}
        </form>
      </main>
      {said}
    </div>
  )
}

// ---- search in the whole panel
type Hit = { kind: string; name: string; note: string }
const names = (e: Entry): Hit[] => (e.items ?? []).flatMap((x) => [{ kind: 'Pliki', name: x.name, note: e.name }, ...names(x)])
const HITS: Record<Panel, readonly Hit[]> = {
  a: [
    ...DEVICES.map((d) => ({ kind: 'Urządzenia', name: d.name, note: d.address })),
    ...names(FILES).filter((h) => !h.name.startsWith('IMG_')),
    ...[['E-mail o zaległej kopii', 'Ustawienia'], ['Miejsce na dysku', 'Ustawienia'], ['Godzina kopii laptopa', 'Laptop Ani']].map(([name, note]) => ({ kind: 'Ustawienia', name, note })),
  ],
  b: [
    ...TASKS.map((t) => ({ kind: 'Zadania', name: t.title, note: t.project })),
    ...PEOPLE.map((name) => ({ kind: 'Osoby', name, note: 'Zespół' })),
    ...[['Powiadomienia o terminach', 'Ustawienia'], ['Nazwy projektów', 'Ustawienia'], ['Hasło do konta', 'Konto']].map(([name, note]) => ({ kind: 'Ustawienia', name, note })),
  ],
}
const plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l')
function Found({ p, grouped, onPick }: { p: Panel; grouped: boolean; onPick: (hit: Hit) => void }) {
  const [query, setQuery] = useState('')
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => { box.current?.querySelector('input')?.focus({ preventScroll: true }) }, [])
  const q = plain(query.trim())
  const hits = q ? HITS[p].filter((h) => plain(h.name).includes(q)) : []
  const kinds = [...new Set(hits.map((h) => h.kind))]
  const move = (e: ReactKey) => {
    const all = [...box.current!.querySelectorAll<HTMLElement>('input, .hit')]
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key]
    if (step) { e.preventDefault(); all[(all.indexOf(document.activeElement as HTMLElement) + step + all.length) % all.length]?.focus() }
    else if (e.key === 'Enter' && (e.target as Element).tagName === 'INPUT' && hits[0]) onPick(hits[0])
  }
  const hit = (h: Hit, side: string) => <li key={h.kind + h.name}><button type="button" className="hit" onClick={() => onPick(h)}><span>{h.name}</span><small>{side}</small></button></li>
  return (
    <div className="found" ref={box} onKeyDown={move}>
      <SearchField label={p === 'a' ? 'Szukaj, np. „la”' : 'Szukaj, np. „na”'} value={query} onChange={setQuery} />
      <div className="hits">
        {q && !hits.length && <p className="muted">Nic nie pasuje.</p>}
        {grouped
          ? kinds.map((kind) => <div key={kind}><h3>{kind}<small>{hits.filter((h) => h.kind === kind).length}</small></h3><ul>{hits.filter((h) => h.kind === kind).slice(0, 4).map((h) => hit(h, h.note))}</ul></div>)
          : <ul>{hits.slice(0, 9).map((h) => hit(h, h.kind))}</ul>}
      </div>
    </div>
  )
}
function Finding({ v, p }: Props) {
  const [open, setOpen] = useState(false)
  const [picked, setPicked] = useState<Hit>()
  const [query, setQuery] = useState('')
  const [corner, setCorner] = useState<Element>()
  useLayoutEffect(() => { if (v === 3) setCorner(document.querySelector('.croft-corner') ?? undefined) }, [v])
  useClose(open, '.find-box, .find-open, a[href="#find"]', () => setOpen(false))
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (v > 1 && e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); setOpen(true) } }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [v])
  const pick = useCallback((h: Hit) => { setPicked(h); setOpen(false) }, [])
  const list = p === 'a'
    ? DEVICES.map((d) => [d.name, d.address, gb(d.size)] as const)
    : TASKS.filter((t) => t.state !== 'done').slice(0, 7).map((t) => [t.title, t.project, t.who] as const)
  const heads = p === 'a' ? ['Nazwa', 'Adres', 'Rozmiar'] : ['Zadanie', 'Projekt', 'Osoba']
  const rows = list.filter((r) => plain(r[0]).includes(plain(query.trim())))
  return (
    <Win kind={p === 'a' ? 'copies' : 'tasks'} here={1} bell={v === 3} first={v === 2} onFirst={() => setOpen(true)}>
      <Page title={p === 'a' ? 'Urządzenia' : 'Zadania'}>
        {picked && <Message tone="off" action={{ label: 'Zamknij', onPress: () => setPicked(undefined) }}>{`Otwarte: ${picked.name} (${picked.kind.toLowerCase()}).`}</Message>}
        {v === 1 && <div className="list-search"><SearchField label={p === 'a' ? 'Szukaj urządzenia' : 'Szukaj zadania'} value={query} onChange={setQuery} /></div>}
        <DataTable label={heads[0]} rows={rows} rowKey={(r) => r[0]} empty={{ title: 'Nic nie pasuje na tej liście' }}
          columns={[{ header: heads[0], cell: (r) => r[0] }, { header: heads[1], cell: (r) => r[1] }, { header: heads[2], cell: (r) => r[2] }]} />
      </Page>
      {corner && createPortal(<button type="button" className="croft-icon find-open" style={{ order: -1 }} aria-label="Szukaj w panelu" title="Szukaj w panelu" aria-expanded={open} onClick={() => setOpen(!open)}><Search size={20} aria-hidden /></button>, corner)}
      {open && v === 3 && <div className="find-box under" role="dialog" aria-label="Szukaj w panelu"><Found p={p} grouped onPick={pick} /></div>}
      {open && (v === 2 || v === 4) && <><div className="croft-backdrop dim" /><div className="find-box window" role="dialog" aria-label="Szukaj w panelu"><Found p={p} grouped={v === 2} onPick={pick} /></div></>}
    </Win>
  )
}

// ---- an entry with ten sections
type Part = readonly [title: string, facts: readonly (readonly [string, string])[]]
const PARTS: Record<Panel, { title: string; back: string; parts: readonly Part[] }> = {
  a: {
    title: 'Serwer zdjęć', back: 'Urządzenia', parts: [
      ['Stan', [['Kopia', 'Aktualna'], ['Ostatnia', 'Wczoraj, 09:00'], ['Następna', 'Dziś, 09:00']]],
      ['Plan', [['Rób kopię', 'Codziennie'], ['Godzina', '09:00'], ['Pomijaj', 'Pliki tymczasowe']]],
      ['Ostatnie kopie', [['Wczoraj, 09:00', '14 GB'], ['20.12, 09:00', '7 GB'], ['19.12, 09:00', '19 GB']]],
      ['Pliki', [['Folderów', '3'], ['Plików', '12 480'], ['Razem', '1,1 TB']]],
      ['Przechowywanie', [['Trzymaj', 'Rok'], ['Zachowane kopie', '1'], ['Zajęte', '1,1 TB']]],
      ['Szyfrowanie', [['Stan', 'Wyłączone'], ['Klucz', 'Brak'], ['Sprawdzony', 'Nigdy']]],
      ['Powiadomienia', [['Po nieudanej kopii', 'E-mail'], ['Po 3 dniach bez kopii', 'E-mail'], ['Po udanej kopii', 'Nic']]],
      ['Sieć', [['Adres', '192.0.2.31'], ['Widziany', '2 min temu'], ['Prędkość', '940 Mb/s']]],
      ['Historia zmian', [['18.12, 09:30', 'Przechowuj: rok'], ['06.06, 18:00', 'Dodane urządzenie'], ['Kto', 'Łukasz Lis']]],
      ['Usuwanie', [['Kopie po usunięciu', 'Zostają 30 dni'], ['Kto może usunąć', 'Administrator'], ['Ostatnio usunięte', 'Nic']]],
    ],
  },
  b: {
    title: 'Robot w salonie', back: 'Roboty', parts: [
      ['Stan', [['Robot', 'W stacji'], ['Bateria', '84 %'], ['Pojemnik', 'Pusty']]],
      ['Mapa i pokoje', [['Pokoi', '6'], ['Powierzchnia', '60 m²'], ['Mapa', 'Z 12.12']]],
      ['Plany', [['Cały dom', 'pon. i czw., 09:00'], ['Kuchnia', 'Codziennie, 14:00'], ['Sypialnia', 'Wyłączony']]],
      ['Ostatnie sprzątania', [['Wczoraj, 14:00', '12 m²'], ['Wczoraj, 09:00', '43 m²'], ['20.12, 14:00', '12 m²']]],
      ['Części', [['Filtr', 'Wyczyść'], ['Szczotka boczna', 'Za 3 tygodnie'], ['Mop', 'Za 3 tygodnie']]],
      ['Cicha pora', [['Od', '22:00'], ['Do', '07:00'], ['W weekend', 'Do 10:00']]],
      ['Dźwięk', [['Głośność', 'Średnio'], ['Głos', 'Polski'], ['Sygnał w stacji', 'Włączony']]],
      ['Sieć', [['Adres', '192.0.2.60'], ['Sygnał', 'Dobry'], ['Widziany', 'Teraz']]],
      ['Oprogramowanie', [['Wersja', '4.2.1'], ['Nowa wersja', 'Brak'], ['Sprawdzone', 'Dziś, 08:00']]],
      ['Historia zmian', [['15.12', 'Mop wyprany'], ['12.12', 'Wersja 4.2.1'], ['Kto', 'Anna Lis']]],
    ],
  },
}
const Facting = ({ part }: { part: Part }) => <Section title={part[0]}><Facts items={part[1]} /></Section>
function Sections({ v, p }: Props) {
  const s = PARTS[p]
  const [at, setAt] = useState(0)
  const [open, setOpen] = useState(false)
  const tabs = useRef<HTMLDivElement>(null)
  useClose(open, '.jump', () => setOpen(false))
  // A press on the list names the group itself: near the end the page cannot bring it to the top.
  const jumped = useRef(false)
  // The list at the side marks the group that stands at the top of the window.
  useEffect(() => {
    if (v !== 3) return
    const look = () => {
      if (jumped.current) { jumped.current = false; return }
      const all = [...document.querySelectorAll<HTMLElement>('[data-part]')]
      const last = scrollY + innerHeight >= document.documentElement.scrollHeight - 2
      setAt(last ? all.length - 1 : Math.max(0, all.findLastIndex((el) => el.getBoundingClientRect().top < 120)))
    }
    addEventListener('scroll', look, { passive: true })
    return () => removeEventListener('scroll', look)
  }, [v])
  // Only this window scrolls: `scrollIntoView` would also move the page that holds the frame.
  const jump = (i: number) => {
    setOpen(false); setAt(i)
    const to = Math.min(document.querySelector(`[data-part="${i}"]`)!.getBoundingClientRect().top + scrollY - (innerWidth < 720 ? 52 : 12), document.documentElement.scrollHeight - innerHeight)
    jumped.current = Math.abs(to - scrollY) > 1
    scrollTo(0, to)
  }
  const tab = (i: number) => {
    setAt(i)
    const row = tabs.current!, one = row.children[i] as HTMLElement
    row.scrollTo({ left: one.offsetLeft - (row.clientWidth - one.offsetWidth) / 2 })
  }
  const keys = (e: ReactKey) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
    if (!step) return
    const next = (at + step + s.parts.length) % s.parts.length
    tab(next);
    (tabs.current!.children[next] as HTMLElement).focus({ preventScroll: true })
  }
  const toc = s.parts.map(([title], i) => <button type="button" key={title} aria-current={i === at ? 'true' : undefined} onClick={() => jump(i)}>{title}</button>)
  const all = s.parts.map((part, i) => <div key={part[0]} data-part={i}><Facting part={part} /></div>)
  return (
    <Win kind={p === 'a' ? 'copies' : 'robot'} here={p === 'a' ? 1 : 0}>
      <Page title={s.title} back={{ href: '#list', label: s.back }}>
        {v === 1 && all}
        {v === 2 && (
          <>
            <div className="tabs" role="tablist" aria-label="Części" ref={tabs} onKeyDown={keys}>{s.parts.map(([title], i) => <button type="button" role="tab" key={title} aria-selected={i === at} tabIndex={i === at ? 0 : -1} onClick={() => tab(i)}>{title}</button>)}</div>
            <div role="tabpanel"><Facting part={s.parts[at]} /></div>
          </>
        )}
        {v === 3 && (
          <div className="with-toc">
            <nav className="toc" aria-label="Spis części">{toc}</nav>
            <div className="jump">
              <button type="button" className="croft-button" aria-expanded={open} onClick={() => setOpen(!open)}>{s.parts[at][0]}<ChevronDown size={16} aria-hidden /></button>
              {open && <nav className="croft-popup" aria-label="Spis części">{toc}</nav>}
            </div>
            <div>{all}</div>
          </div>
        )}
      </Page>
    </Win>
  )
}

// ---- first run
const FIRST = {
  a: {
    home: 'Stan', add: 'Dodaj urządzenie', zero: [['Urządzenia', '0'], ['Zajęte miejsce', '0 GB'], ['Ostatnia kopia', '–']],
    empty: [['Urządzenia', 'Nie ma jeszcze żadnego urządzenia'], ['Ostatnie kopie', 'Nie ma jeszcze żadnej kopii']],
    steps: [['Dodaj urządzenie', 'Dodaj'], ['Wybierz, kiedy robić kopie', 'Ustaw'], ['Zrób pierwszą kopię', 'Zrób kopię']],
    say: ['Dodaj pierwsze urządzenie', 'Wybierz, kiedy robić kopie laptopa', 'Zrób pierwszą kopię laptopa'],
    button: ['Dodaj urządzenie', 'Ustaw plan', 'Zrób kopię'], done: 'Wszystko aktualne',
    full: [['Urządzenia', '1'], ['Zajęte miejsce', '184 GB'], ['Ostatnia kopia', 'dziś']], after: [['Urządzenia', '1'], ['Zajęte miejsce', '0 GB'], ['Ostatnia kopia', '–']],
    sample: [['Urządzenia', '3'], ['Zajęte miejsce', '1,8 TB'], ['Ostatnia kopia', 'wczoraj']], rows: [['Laptop', 'Aktualna'], ['Komputer', 'Zaległa'], ['Serwer', 'Aktualna']],
  },
  b: {
    home: 'Stan', add: 'Zmapuj dom', zero: [['Posprzątane', '0 m²'], ['Plany', '0'], ['Bateria', '100 %']],
    empty: [['Plany', 'Nie ma jeszcze żadnego planu'], ['Historia', 'Robot jeszcze nie sprzątał']],
    steps: [['Zmapuj dom', 'Zmapuj'], ['Nazwij pokoje', 'Nazwij'], ['Ustaw pierwszy plan', 'Ustaw plan']],
    say: ['Zmapuj dom, zanim robot posprząta', 'Nazwij 6 pokoi na mapie', 'Ustaw pierwszy plan sprzątania'],
    button: ['Zmapuj dom', 'Nazwij pokoje', 'Ustaw plan'], done: 'Wszystko gotowe',
    full: [['Posprzątane', '0 m²'], ['Plany', '1'], ['Bateria', '100 %']], after: [['Pokoje', '6'], ['Plany', '0'], ['Bateria', '100 %']],
    sample: [['Posprzątane', '43 m²'], ['Plany', '2'], ['Bateria', '84 %']], rows: [['Cały dom', 'pon. i czw.'], ['Kuchnia', 'Codziennie'], ['Sypialnia', 'Wyłączony']],
  },
} as const
const numbers = (items: readonly (readonly [string, string])[]) => items.map(([label, value]) => ({ label, value })) as unknown as Highlights
function First({ v, p }: Props) {
  const s = FIRST[p]
  const [done, setDone] = useState(0)
  const [busy, later] = useLater()
  const [said, say] = useSaid()
  const next = () => later(() => setDone((n) => n + 1), 600)
  const again = <div><Button label="Od nowa" onPress={() => setDone(0)} /></div>
  const ready = (
    <Page state={{ tone: 'ok', title: s.done }} highlights={numbers(s.full)}>{again}</Page>
  )
  const page = () => {
    if (v === 1) return (
      <Page title={s.home} highlights={numbers(s.zero)} action={{ label: s.add, onPress: () => say(`To próbka: tu otwiera się „${s.add}”.`) }}>
        {s.empty.map(([title, text]) => <Section key={title} title={title}><Empty title={text} /></Section>)}
      </Page>
    )
    if (v === 4 && done === 0) return (
      <Page title={s.home} status={{ tone: 'warn', text: 'To przykłady, nie Twoje dane.' }} action={{ label: s.add, onPress: next, busy }}>
        <div className="example">
          <div className="croft-highlights" data-count="3">{s.sample.map(([label, value]) => <div key={label} className="croft-highlight"><div className="croft-figure"><strong>{value}</strong><span>{label}</span></div></div>)}</div>
          <Section title={s.empty[0][0]}><Rows>{s.rows.map(([a, b]) => <Row key={a} label={a} note="Przykład" value={b} />)}</Rows></Section>
        </div>
      </Page>
    )
    if (v === 4) return <Page title={s.home} highlights={numbers(s.after)}>{again}</Page>
    if (done === 3) return ready
    if (v === 2) return (
      <Page title="Pierwsze kroki">
        <Section title={done === 0 ? '3 kroki' : `Zrobione: ${done} z 3`}>
          <Rows>{s.steps.map(([label, button], i) => (
            <Row key={label} label={label} icon={<span data-tone={i < done ? 'ok' : 'off'}>{i < done ? <Glyph tone="ok" /> : <b>{i + 1}</b>}</span>}
              {...(i === done ? { control: <Button label={button} busy={busy} onPress={next} /> } : { value: i < done ? 'Zrobione' : '' })} />
          ))}</Rows>
        </Section>
      </Page>
    )
    return <Page state={{ tone: false, title: s.say[done] }} action={{ label: s.button[done], onPress: next, busy }}>{null}</Page>
  }
  return <Win kind={p === 'a' ? 'copies' : 'robot'} here={0}>{page()}{said}</Win>
}

// ---- a list with thousands of rows
const TOTAL = 4812
type Line = { id: string; name: string; who: string; when: Date; size: number; bad: boolean }
const full = (d: Date) => `${d.toLocaleDateString('pl', { day: '2-digit', month: '2-digit', year: 'numeric' })}, ${clock(d)}`
const LINES: Record<Panel, () => Line[]> = {
  a: () => Array.from({ length: TOTAL }, (_, i) => ({ id: `K-${TOTAL - i}`, name: DEVICES[(i * 7) % 4].name, who: '', when: at(-Math.floor(i / 4) - 1, 22 - (i % 4) * 5, (i * 13) % 60), size: 1 + ((i * 37) % 41), bad: i % 23 === 5 })),
  b: () => Array.from({ length: TOTAL }, (_, i) => ({ id: `Z-${TOTAL - i}`, name: TASKS[(i * 11) % TASKS.length].title, who: PEOPLE[(i * 5) % 4], when: at(-Math.floor(i / 3) - 1, 17 - (i % 3) * 3, (i * 7) % 60), size: (i * 5) % 3, bad: false })),
}
const PAGE = 50
function Thousands({ v, p }: Props) {
  const [all] = useState(LINES[p])
  const [query, setQuery] = useState('')
  const [picked, setPicked] = useState<string>()
  const [from, setFrom] = useState(0)
  const [shown, setShown] = useState(PAGE)
  const [loading, setLoading] = useState(false)
  const [said, say] = useSaid()
  const root = useRef<HTMLDivElement>(null)
  const columns: GridColumn<Line>[] = p === 'a' ? [
    { header: 'Urządzenie', cell: (x) => x.name, fill: true, sort: (x) => x.name },
    { header: 'Kiedy', cell: (x) => full(x.when), sort: (x) => x.when.getTime() },
    { header: 'Stan', cell: (x) => <Status tone={x.bad ? 'bad' : 'ok'}>{x.bad ? 'Nieudana' : 'Gotowa'}</Status>, sort: (x) => Number(x.bad) },
    { header: 'Rozmiar', cell: (x) => (x.bad ? '–' : gb(x.size)), numeric: true, sort: (x) => (x.bad ? 0 : x.size) },
  ] : [
    { header: 'Zadanie', cell: (x) => x.name, fill: true, sort: (x) => x.name },
    { header: 'Osoba', cell: (x) => x.who, sort: (x) => x.who },
    { header: 'Projekt', cell: (x) => PROJECTS[x.size], sort: (x) => PROJECTS[x.size] },
    { header: 'Zrobione', cell: (x) => full(x.when), sort: (x) => x.when.getTime() },
  ]
  const q = plain(query.trim())
  const found = q ? all.filter((x) => plain(`${x.name} ${x.who}`).includes(q)) : all
  // All rows are put in order first, and only then cut.
  const sorted = useSorted(found, columns, { by: p === 'a' ? 'Kiedy' : 'Zrobione', down: true })
  const rows = v === 1 ? sorted.rows : v === 2 ? sorted.rows.slice(from, from + PAGE) : sorted.rows.slice(0, shown)
  const top = () => root.current?.querySelector('.croft-bench-list')?.scrollTo(0, 0)
  const restart = () => { setFrom(0); setShown(PAGE); top() }
  const more = useCallback(() => setShown((n) => n + PAGE), [])
  useEffect(() => {
    if (v !== 4) return
    const list = root.current!.querySelector('.croft-bench-list')!
    let waiting: ReturnType<typeof setTimeout> | undefined
    const look = () => {
      if (waiting || list.scrollTop + list.clientHeight < list.scrollHeight - 120 || shown >= found.length) return
      setLoading(true)
      waiting = setTimeout(() => { setLoading(false); more() }, 600)
    }
    list.addEventListener('scroll', look)
    return () => { list.removeEventListener('scroll', look); clearTimeout(waiting) }
  }, [v, shown, found.length, more])
  const turn = (to: number) => { setFrom(to); top() }
  return (
    <div ref={root}>
      <Win kind={p === 'a' ? 'copies' : 'tasks'} here={p === 'a' ? 2 : 1}>
        <Workbench title={p === 'a' ? 'Kopie' : 'Zrobione'} count={String(found.length)} search={{ label: 'Szukaj', value: query, onChange: (x) => { setQuery(x); restart() } }}>
          <DataGrid label={p === 'a' ? 'Kopie' : 'Zrobione zadania'} columns={columns} rows={rows} sort={sorted.sort} onSort={(next) => { sorted.onSort(next); restart() }} rowKey={(x) => x.id} selected={picked}
            onSelect={(x) => { setPicked(x.id); say(`To próbka: otwiera się ${x.id}.`) }} empty="Nic nie pasuje." />
          {v === 2 && found.length > 0 && (
            <div className="pager">
              <span>{from + 1}–{Math.min(from + PAGE, found.length)} z {found.length}</span>
              <Button label="Poprzednie" disabled={from === 0} onPress={() => turn(from - PAGE)} />
              <span>Strona {from / PAGE + 1} z {Math.ceil(found.length / PAGE)}</span>
              <Button label="Następne" disabled={from + PAGE >= found.length} onPress={() => turn(from + PAGE)} />
            </div>
          )}
          {v === 3 && found.length > 0 && (
            <div className="more-rows">
              <span>Pokazane: {rows.length} z {found.length}</span>
              {rows.length < found.length && <Button label={`Pokaż jeszcze ${Math.min(PAGE, found.length - rows.length)}`} onPress={more} />}
            </div>
          )}
          {v === 4 && rows.length < found.length && <div className="more-rows">{loading ? <><LoaderCircle className="croft-turning" size={16} aria-hidden />Wczytuję</> : <span>Przewiń po więcej</span>}</div>}
        </Workbench>
      </Win>
      {said}
    </div>
  )
}

// ---- short decisions: one small example for each
type Item = { name: string; who: string; due: Date; size: number }
const SMALL: readonly Item[] = [
  { name: 'Laptop Ani', who: 'Anna Lis', due: at(-1), size: 184 }, { name: 'Serwer zdjęć', who: 'Łukasz Lis', due: at(-3), size: 1130 }, { name: 'Komputer w biurze', who: 'Anna Lis', due: at(-9), size: 412 },
]
const ORDER = [
  { header: 'Nazwa', cell: (x: Item) => x.name, sort: (x: Item) => x.name },
  { header: 'Ostatnia kopia', cell: (x: Item) => `${x.due.getDate()}.12`, sort: (x: Item) => x.due.getTime() },
  { header: 'Rozmiar', cell: (x: Item) => gb(x.size), sort: (x: Item) => x.size },
]
function SortExample() {
  const sorted = useSorted(SMALL, ORDER, { by: 'Nazwa' })
  const table = (heads: boolean) => (
    <table className="croft-table sortable" aria-label="Urządzenia">
      <thead><tr>{ORDER.map((c) => <th key={c.header} scope="col" aria-sort={sorted.sort.by === c.header ? (sorted.sort.down ? 'descending' : 'ascending') : undefined}>{heads ? <SortButton column={c} rows={sorted.rows} sort={sorted.sort} onSort={sorted.onSort} /> : c.header}</th>)}</tr></thead>
      <tbody>{sorted.rows.map((x) => <tr key={x.name}>{ORDER.map((c) => <td key={c.header} data-label={c.header}>{c.cell(x)}</td>)}</tr>)}</tbody>
    </table>
  )
  return (
    <div className="pair">
      <main className="croft-main"><Section title="Na komputerze">{table(true)}</Section></main>
      <main className="croft-main">
        <Section title="Na telefonie">
          <div className="order">
            <Select label="Kolejność" value={`${sorted.sort.by}|${sorted.sort.down ? 'down' : 'up'}`} onChange={(x) => { const [by, way] = x.split('|'); sorted.onSort({ by, down: way === 'down' }) }}
              options={[
                { value: 'Nazwa|up', label: 'Nazwa: od A' }, { value: 'Nazwa|down', label: 'Nazwa: od Z' }, { value: 'Ostatnia kopia|down', label: 'Najnowsza kopia' }, { value: 'Ostatnia kopia|up', label: 'Najstarsza kopia' },
                { value: 'Rozmiar|down', label: 'Największe' }, { value: 'Rozmiar|up', label: 'Najmniejsze' },
              ]} />
          </div>
          {table(false)}
        </Section>
      </main>
    </div>
  )
}
function Time({ short, whole }: { short: string; whole: string }) {
  const [open, setOpen] = useState(false)
  return (
    <button type="button" className="time" data-open={open || undefined} aria-label={`${short}. Dokładnie: ${whole}`} onClick={() => setOpen(!open)} onBlur={() => setOpen(false)}>
      {short}<span className="croft-tip" aria-hidden="true">{whole}</span>
    </button>
  )
}
function TimeExample() {
  const rows = [
    ['Kopia rozpoczęta', '5 min temu', 'wtorek, 22 grudnia 2026, 09:55'], ['Kopia gotowa', 'dziś, 08:12', 'wtorek, 22 grudnia 2026, 08:12'], ['Zmieniony plan', 'wczoraj, 14:05', 'poniedziałek, 21 grudnia 2026, 14:05'],
    ['Dodane urządzenie', '18.12', 'piątek, 18 grudnia 2026, 16:40'], ['Pierwsza kopia', '28.10.2025', 'wtorek, 28 października 2025, 11:02'], ['Kopia na serwerze w Londynie', 'dziś, 07:00 czasu londyńskiego', 'wtorek, 22 grudnia 2026, 08:00 Twojego czasu'],
  ]
  return <main className="croft-main one"><Section title="Zdarzenia"><Rows>{rows.map(([label, short, whole]) => <Row key={label} label={label} control={<Time short={short} whole={whole} />} />)}</Rows></Section></main>
}
function NumberExample() {
  return (
    <div className="pair even">
      <main className="croft-main"><Section title="Kopie"><Facts items={[['Zajęte', '1,8 TB z 4 TB'], ['Ostatnia kopia', '14 GB'], ['Plików', '12 480'], ['Zmienionych', '4812'], ['Czas', '6 min']]} /></Section></main>
      <main className="croft-main"><Section title="Odkurzacz"><Facts items={[['Posprzątane', '43,5 m²'], ['Bateria', '84 %'], ['W tym roku', '10 240 m²'], ['Sprzątań', '214'], ['Woda', '0,4 l']]} /></Section></main>
    </div>
  )
}
type Spot = { who: string; query: string; open: string }
const EMPTY_SPOT: Spot = { who: '', query: '', open: '' }
const slug = (s: string) => plain(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
function AddressExample() {
  const [trail, setTrail] = useState<readonly Spot[]>([EMPTY_SPOT])
  const [copied, setCopied] = useState(false)
  const spot = trail[trail.length - 1]
  // A filter or a search changes the address. Opening an entry adds a step, so that Back closes it.
  const set = (change: Partial<Spot>, step = false) => { setCopied(false); setTrail([...(step ? trail : trail.slice(0, -1)), { ...spot, ...change }]) }
  const query = [spot.who && `osoba=${slug(spot.who)}`, spot.query && `szukaj=${encodeURIComponent(spot.query)}`, spot.open && `wpis=${spot.open}`].filter(Boolean).join('&')
  const address = `panel.example.com/zadania${query && `?${query}`}`
  const tasks = TASKS.filter((t) => t.state !== 'done' && (!spot.who || t.who === spot.who) && plain(t.title).includes(plain(spot.query))).slice(0, 3)
  const open = TASKS.find((t) => t.id === spot.open)
  return (
    <main className="croft-main one">
      <div className="url">
        <button type="button" className="croft-icon" aria-label="Wstecz" disabled={trail.length === 1} onClick={() => setTrail(trail.slice(0, -1))}><ChevronLeft size={18} aria-hidden /></button>
        <code>{address}</code>
        <Button label={copied ? 'Skopiowany' : 'Kopiuj adres'} onPress={() => { navigator.clipboard?.writeText(`https://${address}`).catch(() => {}); setCopied(true) }} />
      </div>
      <div className="url-tools">
        <Select label="Osoba" value={spot.who} onChange={(who) => set({ who, open: '' })} options={[{ value: '', label: 'Wszyscy' }, ...PEOPLE.map((x) => ({ value: x, label: x }))]} />
        <SearchField label="Szukaj" value={spot.query} onChange={(q) => set({ query: q, open: '' })} />
      </div>
      <Section title={open ? `${open.id} ${open.title}` : 'Zadania'}>
        {open ? <Facts items={[['Osoba', open.who], ['Projekt', open.project]]} />
          : tasks.length ? <Rows>{tasks.map((t) => <Row key={t.id} label={t.title} value={t.who} onPress={() => set({ open: t.id }, true)} />)}</Rows> : <p className="muted">Nic nie pasuje.</p>}
      </Section>
    </main>
  )
}
function EmptyExample() {
  const [added, setAdded] = useState(false)
  const [cleared, setCleared] = useState(false)
  return (
    <div className="triple">
      <main className="croft-main"><Section title="Nic jeszcze nie ma">
        {added ? <Rows><Row label="Pierwsze zadanie" value="Dziś" /></Rows> : <Empty title="Nie ma jeszcze zadań" action={{ label: 'Dodaj zadanie', onPress: () => setAdded(true) }} />}
      </Section></main>
      <main className="croft-main"><Section title="Nic nie pasuje">
        {cleared ? <Rows>{TASKS.slice(0, 3).map((t) => <Row key={t.id} label={t.title} />)}</Rows> : <Empty title="Żadne zadanie nie pasuje" icon={<Search size={36} strokeWidth={1.5} />} action={{ label: 'Wyczyść filtry', onPress: () => setCleared(true) }} />}
      </Section></main>
      <main className="croft-main"><Section title="Wszystko zrobione">
        <Empty title="Wszystko zrobione" text="Następny termin w czwartek." icon={<CircleCheck size={36} strokeWidth={1.5} />} />
      </Section></main>
    </div>
  )
}
const FIRST_VALUES = { due: 'Jutro', who: 'Anna Lis', state: 'Do zrobienia' }
const LABELS = { due: 'Termin', who: 'Osoba', state: 'Stan' } as const
function SaveExample() {
  const [kept, setKept] = useState(FIRST_VALUES)
  const [opened, setOpened] = useState(FIRST_VALUES)
  const [draft, setDraft] = useState(FIRST_VALUES)
  const [sent, setSent] = useState<string>()
  const keys = Object.keys(LABELS) as (keyof typeof LABELS)[]
  const changed = keys.filter((k) => draft[k] !== opened[k])
  const save = () => {
    const next = { ...kept, ...Object.fromEntries(changed.map((k) => [k, draft[k]])) }
    setKept(next); setOpened(next); setDraft(next); setSent(changed.map((k) => LABELS[k]).join(', ') || 'nic')
  }
  const field = (k: keyof typeof LABELS, options: readonly string[]) => <SelectField label={LABELS[k]} value={draft[k]} onChange={(x) => { setDraft({ ...draft, [k]: x }); setSent(undefined) }} options={options.map((o) => ({ value: o, label: o }))} />
  return (
    <div className="pair save">
      <main className="croft-main">
        <Section title="Twoja prawa kolumna">
          <div className="fields">{field('due', ['Dziś', 'Jutro', 'Za tydzień'])}{field('who', PEOPLE)}{field('state', ['Do zrobienia', 'W trakcie', 'Czeka'])}</div>
          <div className="croft-actions">
            <button type="button" className="croft-button" data-kind="primary" onClick={save}>Zapisz</button>
            <Button label="Od nowa" onPress={() => { setKept(FIRST_VALUES); setOpened(FIRST_VALUES); setDraft(FIRST_VALUES); setSent(undefined) }} />
          </div>
        </Section>
      </main>
      <main className="croft-main">
        <Section title="W panelu teraz">
          <Facts items={keys.map((k) => [LABELS[k], kept[k]] as const)} />
          <div><Button label="Ktoś inny zmienia stan" disabled={kept.state === 'Czeka'} onPress={() => setKept({ ...kept, state: 'Czeka' })} /></div>
          {sent && <p className="muted" role="status">Wysłane: {sent}.</p>}
        </Section>
      </main>
    </div>
  )
}

const ALL: Record<string, (props: Props) => ReactNode> = {
  bell: Bells, perm: Permission, failed: Failure, code: Code, search: Finding, sections: Sections, first: First, rows: Thousands,
  'd-sort': SortExample, 'd-time': TimeExample, 'd-num': NumberExample, 'd-url': AddressExample, 'd-empty': EmptyExample, 'd-save': SaveExample,
}
const BRICK = defineBrand({ accent: '#9c3d1c', accentDark: '#f2a98c' })
function App() {
  const [hash, setHash] = useState(location.hash)
  useEffect(() => { const f = () => { if (location.hash.includes('/')) setHash(location.hash) }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  const [id, v, p, theme] = hash.slice(1).split('/')
  const Version = ALL[id]
  if (!Version) return <p>Nie ma takiej próbki.</p>
  const panel = p === 'b' ? 'b' : 'a'
  return <CroftProvider lang="pl" theme={theme === 'dark' ? 'dark' : 'light'} brand={panel === 'b' && id === 'code' ? BRICK : undefined}><Version key={hash.split('/').slice(0, 3).join('/')} v={Number(v)} p={panel} /></CroftProvider>
}
createRoot(document.getElementById('root')!).render(<App />)
