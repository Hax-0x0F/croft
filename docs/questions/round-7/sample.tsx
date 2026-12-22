// The live versions of round 7. All data is made up.
import { Bot, Check, ChevronDown, ChevronLeft, ChevronRight, Database, HardDrive, History, KeyRound, Layers, ListChecks, LoaderCircle, Pencil, Plus, Settings as Cog, ShieldCheck, SlidersHorizontal } from 'lucide-react'
import { useEffect, useLayoutEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { createRoot } from 'react-dom/client'
import {
  Actions, Button, Chart, CroftProvider, DataGrid, DataTable, defineBrand, Empty, Facts, Form, Message, Meter, More, Page, Row, Rows, SearchField, Section, Segmented, Select, SelectField,
  Shell, Status, Switch, TextField, useFilter, Workbench, type ChartPoint, type GridColumn, type Tone,
} from '../../../src'
import { Glyph } from '../../../src/content'
import { COPIES, DEVICES, DISK, gb, STATES as COPY_STATES, USED, type Copy } from '../../../demo/backups'
import { at, day, daysTo, upper, when } from '../../../demo/shared'
import { dueText, isLate, isOpen, PEOPLE, PROJECTS, STATES, TASKS, type Task } from '../../../demo/tasks/data'
import { RUNS } from '../../../demo/vacuum/data'

type Panel = 'a' | 'b'
type Props = { v: number; p: Panel }
const primary = (label: string, onPress?: () => void, disabled?: boolean, type: 'button' | 'submit' = 'button') =>
  <button type={type} className="croft-button" data-kind="primary" disabled={disabled} onClick={onPress}>{label}</button>
const Part = ({ children }: { children: ReactNode }) => <main className="croft-main part">{children}</main>
/** Waits like a server does. */
function useLater() {
  const [busy, setBusy] = useState(false)
  return [busy, (then: () => void, ms = 1200) => { setBusy(true); setTimeout(() => { setBusy(false); then() }, ms) }] as const
}

// ---- old data
const STATE = {
  a: { title: 'Serwer zdjęć', group: 'Stan', act: 'Zrób kopię', rows: [['Kopia', 'Aktualna'], ['Ostatnia kopia', 'Dziś, 09:00'], ['Wolne na dysku', '2,2 TB']] },
  b: { title: 'Odkurzacz', group: 'Stan', act: 'Sprzątaj', rows: [['Robot', 'W stacji'], ['Bateria', '84 %'], ['Ostatnie sprzątanie', 'Wczoraj, 14:00']] },
}
function Old({ v, p }: Props) {
  const s = STATE[p]
  const [lost, setLost] = useState(true)
  const [busy, later] = useLater()
  const off = lost && v > 1
  return (
    <Part>
      <Page title={s.title} status={off && v === 2 ? { tone: 'warn', text: 'Brak połączenia. Dane z 09:42.' } : undefined} action={{ label: s.act, onPress: () => {}, disabled: off }}>
        <div className={off && v === 4 ? 'aged' : undefined}>
          <section className="croft-section">
            <h2>{s.group}{off && v === 4 && <small>Brak połączenia, dane z 09:42</small>}</h2>
            <div><Rows>{s.rows.map(([label, value]) => <Row key={label} label={label} value={value} />)}</Rows></div>
          </section>
        </div>
      </Page>
      {off && v === 3 && <div className="croft-toast"><p>Brak połączenia od 09:42</p><Button label="Połącz teraz" busy={busy} onPress={() => later(() => setLost(false))} /></div>}
    </Part>
  )
}

// ---- a part that failed
const LIST = {
  a: { title: 'Serwer zdjęć', group: 'Ostatnie kopie', error: 'Nie udało się wczytać kopii', other: 'Plan', facts: [['Kopia', 'Codziennie, 09:00'], ['Przechowuj', 'Rok']], rows: [['Wczoraj, 09:00', '14 GB'], ['20.12, 09:00', '7 GB'], ['19.12, 09:00', '19 GB']] },
  b: { title: 'Historia', group: 'Sprzątania', error: 'Nie udało się wczytać sprzątań', other: 'Ostatnio posprzątane', facts: [['Kuchnia', 'Wczoraj'], ['Salon', '17.12']], rows: [['Wczoraj, 14:00', '12 m²'], ['Wczoraj, 09:00', '43 m²'], ['20.12, 14:00', '12 m²']] },
} as const
function Failed({ v, p }: Props) {
  const s = LIST[p]
  const [bad, setBad] = useState(true)
  const [busy, later] = useLater()
  const again = { label: 'Spróbuj ponownie', busy, onPress: () => later(() => setBad(false)) }
  return (
    <Part>
      <Page title={s.title}>
        <Section title={s.group}>
          {!bad ? <Rows>{s.rows.map(([a, b]) => <Row key={a} label={a} value={b} />)}</Rows>
            : v === 1 ? <Message tone="bad" action={again}>{`${s.error}.`}</Message>
            : v === 2 ? <div className="broken"><Empty title={s.error} icon={<Glyph36 />} action={again} /></div>
            : <div className="quiet-bad"><Status tone="bad">{s.error}</Status><Button {...again} /></div>}
        </Section>
        <Section title={s.other}><Facts items={s.facts} /></Section>
      </Page>
    </Part>
  )
}
const Glyph36 = () => <span data-tone="bad" style={{ zoom: 2.2 }}><Glyph tone="bad" /></span>

// ---- saving settings
const SET = {
  a: { group: 'Kopie', one: 'Tylko przy ładowaniu', two: 'E-mail o zaległej kopii', pick: 'Przechowuj kopie', options: ['30 dni', '90 dni', 'Rok'] },
  b: { group: 'Robot', one: 'Cicho po 22:00', two: 'Blokada przycisków', pick: 'Głośność', options: ['Cicho', 'Średnio', 'Głośno'] },
}
type Values = { one: boolean; two: boolean; pick: string }
function Save({ v, p }: Props) {
  const s = SET[p]
  const first: Values = { one: false, two: true, pick: s.options[1] }
  const [kept, setKept] = useState(first)
  const [draft, setDraft] = useState<Values>(v < 3 ? first : { ...first, one: true, pick: s.options[2] })
  const [mark, setMark] = useState<{ key: keyof Values; done: boolean } | undefined>(v === 2 ? { key: 'one', done: true } : undefined)
  const [busy, later] = useLater()
  const set = (key: keyof Values, value: boolean | string) => {
    setDraft({ ...draft, [key]: value })
    if (v === 2) { setMark({ key, done: false }); setTimeout(() => setMark({ key, done: true }), 700) }
  }
  const changes = (Object.keys(draft) as (keyof Values)[]).filter((k) => draft[k] !== kept[k]).length
  const said = (key: keyof Values) => mark?.key === key && <span className="saved" role="status">{mark.done ? <><Check size={16} aria-hidden />Zapisano</> : <><LoaderCircle size={16} className="croft-turning" aria-hidden />Zapisuję</>}</span>
  const save = <button type="button" className="croft-button" data-kind="primary" disabled={!changes || busy} data-busy={busy || undefined} onClick={() => later(() => setKept(draft), 700)}>{busy && <LoaderCircle className="croft-turning" size={16} aria-hidden />}Zapisz</button>
  const drop = <Button label="Odrzuć" disabled={!changes || busy} onPress={() => setDraft(kept)} />
  return (
    <Part>
      <Page title="Ustawienia">
        <Section title={s.group}>
          <Rows>
            <Row label={s.one} control={<>{said('one')}<Switch label={s.one} checked={draft.one} onChange={(x) => set('one', x)} /></>} />
            <Row label={s.two} control={<>{said('two')}<Switch label={s.two} checked={draft.two} onChange={(x) => set('two', x)} /></>} />
            <Row label={s.pick} control={<>{said('pick')}<Select label={s.pick} value={draft.pick} onChange={(x) => set('pick', x)} options={s.options.map((o) => ({ value: o, label: o }))} /></>} />
          </Rows>
          {v === 3 && <Actions>{save}{drop}</Actions>}
        </Section>
      </Page>
      {v === 4 && changes > 0 && <div className="savebar"><span>Niezapisane zmiany: {changes}</span>{save}{drop}</div>}
    </Part>
  )
}

// ---- where a thing is edited
const HOURS = ['08:00', '09:00', '14:00', '22:00']
const EDIT = {
  a: { title: 'Laptop Ani', group: 'Plan', labels: ['Rób kopię', 'Godzina', 'Przechowuj'], options: [['Codziennie', 'W dni robocze', 'W niedziele'], HOURS, ['30 dni', '90 dni', 'Rok']], now: ['W dni robocze', '08:00', '90 dni'], other: 'Ostatnie kopie', rows: [['Dziś, 08:12', '2 GB'], ['Wczoraj, 08:12', '9 GB'], ['18.12, 08:12', '11 GB']] },
  b: { title: 'Cały dom', group: 'Plan', labels: ['Powtarzaj', 'Godzina', 'Tryb'], options: [['Codziennie', 'W dni robocze', 'W weekend'], HOURS, ['Odkurzanie', 'Mop', 'Oba']], now: ['W dni robocze', '09:00', 'Odkurzanie'], other: 'Ostatnie sprzątania', rows: [['Wczoraj, 09:00', '43 m²'], ['17.12, 09:00', '60 m²'], ['14.12, 09:00', '60 m²']] },
}
function Edit({ v, p }: Props) {
  const s = EDIT[p]
  const [kept, setKept] = useState(s.now)
  const [draft, setDraft] = useState(s.now)
  const [open, setOpen] = useState(true)
  const close = () => { setDraft(kept); setOpen(false) }
  const save = () => { setKept(draft); setOpen(false) }
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    if (v > 1) addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [v])
  const fields = s.labels.map((label, i) => <SelectField key={label} label={label} value={draft[i]} onChange={(x) => setDraft(draft.map((d, n) => (n === i ? x : d)))} options={s.options[i].map((o) => ({ value: o, label: o }))} />)
  const buttons = <>{primary('Zapisz', save)}<Button label="Anuluj" onPress={close} /></>
  if (open && v === 1) return (
    <main className="croft-main" onClickCapture={(e) => { if ((e.target as Element).closest('a')) { e.preventDefault(); close() } }}>
      <Page title="Zmień plan" back={{ href: '#', label: s.title }}><Form submit="Zapisz" cancelHref="#" onSubmit={save}>{fields}</Form></Page>
    </main>
  )
  return (
    <>
      <main className={`croft-main${open && v === 4 ? ' beside' : ''}`}>
        <Page title={s.title}>
          <Section title={s.group}>
            {open && v === 2 ? <div className="fields">{fields}<Actions>{buttons}</Actions></div>
              : <><Facts items={s.labels.map((l, i) => [l, kept[i]] as const)} /><Button label="Zmień" icon={<Pencil size={16} aria-hidden />} onPress={() => setOpen(true)} disabled={open} /></>}
          </Section>
          <Section title={s.other}><Rows>{s.rows.map(([a, b]) => <Row key={a} label={a} value={b} />)}</Rows></Section>
        </Page>
      </main>
      {open && v === 4 && (
        <aside className="croft-panel" aria-label="Zmień plan">
          <div className="croft-panel-head"><div><h2>Zmień plan</h2></div></div>
          <div className="croft-panel-body"><div className="fields">{fields}</div></div>
          <div className="croft-panel-foot">{buttons}</div>
        </aside>
      )}
      {open && v === 3 && <><div className="croft-backdrop" onClick={close} /><div className="croft-dialog" role="dialog" aria-label="Zmień plan"><h2>Zmień plan</h2>{fields}<div className="croft-actions"><Button label="Anuluj" onPress={close} />{primary('Zapisz', save)}</div></div></>}
    </>
  )
}

// ---- a long operation, seen from another screen
const NAV = {
  a: { name: 'Kopie', logo: <Database size={20} aria-hidden />, items: [['Stan', ShieldCheck], ['Urządzenia', HardDrive], ['Kopie', Layers], ['Ustawienia', Cog]] },
  b: { name: 'Odkurzacz', logo: <Bot size={20} aria-hidden />, items: [['Mapa', Bot], ['Plany', ListChecks], ['Historia', History], ['Ustawienia', Cog]] },
} as const
function Frame({ p, at: here, notices, children }: { p: Panel; at: number; notices?: boolean; children: ReactNode }) {
  const s = NAV[p]
  const items = s.items.map(([label, Icon], i) => ({ href: `#${i}`, label, icon: <Icon size={20} aria-hidden /> }))
  return (
    // The links of a sample lead nowhere.
    <div onClickCapture={(e) => { if ((e.target as Element).closest('a')) e.preventDefault() }}>
      <Shell name={s.name} logo={s.logo} current={`#${here}`} nav={[items[0], items[1], items[2], items[3]]} notices={notices ? [] : undefined} account={{ name: 'Anna Lis', items: [] }}>{children}</Shell>
    </div>
  )
}
function Long({ v, p }: Props) {
  const [share, setShare] = useState(43)
  const [open, setOpen] = useState(true)
  const [spots, setSpots] = useState<{ side: Element; bell: Element }>()
  useEffect(() => { const t = setInterval(() => setShare((n) => (n < 100 ? n + 1 : n)), 2500); return () => clearInterval(t) }, [])
  useLayoutEffect(() => {
    // This window is medium wide, where the sidebar starts folded.
    if (document.querySelector('[data-side=icons]')) document.querySelector<HTMLElement>('.croft-brand .croft-icon')?.click()
    setSpots({ side: document.querySelector('.croft-side')!, bell: document.querySelector('.croft-corner .croft-icon')! })
  }, [])
  const name = p === 'a' ? 'Kopia: Laptop Ani' : 'Aktualizacja robota'
  const left = share < 100 ? `Około ${Math.max(1, Math.ceil((100 - share) / 8))} min` : 'Gotowe'
  const meter = <Meter label={name} value={share} max={100} text={`${share} %`} limits={false} />
  const body = <div className="running">{meter}<div className="between"><span className="muted small">{left}</span>{share < 100 && <Button label="Zatrzymaj" onPress={() => {}} />}</div></div>
  return (
    <div onClickCapture={(e) => { if (v === 2 && (e.target as Element).closest('.croft-corner')) { e.stopPropagation(); setOpen(!open) } }}>
      <Frame p={p} at={3} notices>
        <Page title="Ustawienia">
          <Section title={SET[p].group}>
            <Rows>
              <Row label={SET[p].one} control={<Switch label={SET[p].one} checked onChange={() => {}} />} />
              <Row label={SET[p].two} control={<Switch label={SET[p].two} checked={false} onChange={() => {}} />} />
              <Row label={SET[p].pick} value={SET[p].options[1]} />
            </Rows>
          </Section>
          <Section title="Powiadomienia"><Rows><Row label="E-mail" value="Włączony" /><Row label="Telefon" value="Wyłączony" /></Rows></Section>
        </Page>
      </Frame>
      {v === 2 && spots && createPortal(<svg className="bell-ring" viewBox="0 0 38 38" aria-hidden="true"><circle cx="19" cy="19" r="17.5" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="36 80" /></svg>, spots.bell)}
      {v === 2 && open && <div className="under-bell"><div className="croft-popup croft-notices"><h2>Powiadomienia</h2>{body}<ul><li><div data-tone="warn"><Glyph tone="warn" /><span>{p === 'a' ? 'Komputer w biurze nie ma świeżej kopii' : 'Wyczyść filtr'}<small>{p === 'a' ? 'Od 9 dni' : 'Ostatnio 6 tygodni temu'}</small></span></div></li></ul></div></div>}
      {v === 3 && <div className="floating">{body}</div>}
      {v === 4 && spots && createPortal(<div className="in-side"><a href="#">{meter}</a></div>, spots.side)}
    </div>
  )
}

// ---- a range of dates
const READY = [['Dziś', 0], ['Ostatnie 7 dni', 6], ['Ostatnie 30 dni', 29], ['Ten rok', 355]] as const
const two = (n: number) => String(n).padStart(2, '0')
const write = (d: Date) => `${two(d.getDate())}.${two(d.getMonth() + 1)}.${d.getFullYear()}`
const iso = (d: Date) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`
const read = (text: string) => { const m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(text.trim()); return m ? new Date(+m[3], +m[2] - 1, +m[1]) : undefined }
function Dates({ v, p }: Props) {
  const [ready, setReady] = useState<string | undefined>(v === 1 ? 'Ostatnie 7 dni' : undefined)
  const [from, setFrom] = useState(at(v === 1 ? -6 : -12))
  const [to, setTo] = useState(at(v === 1 ? 0 : -4))
  const [texts, setTexts] = useState([write(from), write(to)])
  const [half, setHalf] = useState(false)
  const [month, setMonth] = useState(new Date(2026, 11, 1))
  const [open, setOpen] = useState(true)
  const put = (a: Date, b: Date) => { setFrom(a); setTo(b); setTexts([write(a), write(b)]) }
  const choose = (label: string, days: number) => { setReady(label); setHalf(false); put(at(-days), at(0)) }
  const type = (i: number, text: string) => {
    setTexts(texts.map((t, n) => (n === i ? text : t)))
    const d = read(text)
    if (d) { setReady(undefined); (i ? setTo : setFrom)(d) }
  }
  const press = (d: Date) => {
    setReady(undefined)
    if (half && d >= from) { put(from, d); setHalf(false) } else { put(d, d); setHalf(true) }
  }
  const blanks = (month.getDay() + 6) % 7
  const length = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const list = <div className="ready">{READY.map(([label, days]) => <button type="button" key={label} className="croft-item" aria-pressed={ready === label} onClick={() => choose(label, days)}>{label}{ready === label && <Check size={16} aria-hidden />}</button>)}</div>
  const typed = <div className="two"><TextField label="Od" value={texts[0]} onChange={(x) => type(0, x)} /><TextField label="Do" value={texts[1]} onChange={(x) => type(1, x)} /></div>
  const native = (label: string, d: Date, set: (d: Date) => void) => <label className="croft-field"><span className="croft-label">{label}</span><input type="date" className="croft-input" value={iso(d)} onChange={(e) => { if (e.target.value) set(new Date(`${e.target.value}T00:00`)) }} /></label>
  const count = p === 'a' ? COPIES.filter((c) => daysTo(c.at) >= daysTo(from) && daysTo(c.at) <= daysTo(to)).length : RUNS.filter((r) => daysTo(r.at) >= daysTo(from) && daysTo(r.at) <= daysTo(to)).length
  return (
    <Part>
      <Page title={p === 'a' ? 'Kopie' : 'Historia'}>
        {v === 4 ? <div style={{ display: 'flex', gap: 12 }}>{native('Od', from, setFrom)}{native('Do', to, setTo)}</div> : (
          <>
            <button type="button" className="croft-input filter-button" aria-expanded={open} onClick={() => setOpen(!open)}>{ready ?? `${write(from).slice(0, 5)} – ${write(to)}`}<ChevronDown size={16} aria-hidden /></button>
            {open && (
              <div className="pop">
                {list}
                {v > 1 && (
                  <div className="own-range">
                    {typed}
                    {v === 3 && (
                      <div>
                        <div className="month">
                          <button type="button" className="croft-icon" aria-label="Poprzedni miesiąc" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}><ChevronLeft size={18} aria-hidden /></button>
                          <strong>{month.toLocaleDateString('pl', { month: 'long', year: 'numeric' })}</strong>
                          <button type="button" className="croft-icon" aria-label="Następny miesiąc" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}><ChevronRight size={18} aria-hidden /></button>
                        </div>
                        <div className="days">
                          {['pn', 'wt', 'śr', 'cz', 'pt', 'so', 'nd'].map((d) => <span key={d}>{d}</span>)}
                          {Array.from({ length }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1)).map((d, i) => {
                            const end = daysTo(d) === daysTo(from) || daysTo(d) === daysTo(to)
                            return <button type="button" key={i} aria-label={d.toLocaleDateString('pl', { day: 'numeric', month: 'long', year: 'numeric' })} aria-pressed={d >= from && d <= to} disabled={d > at(0)} data-end={end || undefined} data-in={(!end && d > from && d < to) || undefined} style={i ? undefined : { gridColumnStart: blanks + 1 }} onClick={() => press(d)}>{i + 1}</button>
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </>
        )}
        <p className="muted" style={{ marginTop: 14 }}>{p === 'a' ? 'Kopie' : 'Sprzątania'}: {count}</p>
      </Page>
    </Part>
  )
}

// ---- a chart for a page of data
const AREA: ChartPoint[] = Array.from({ length: 30 }, (_, i) => i - 29).map((d) => ({ label: day(at(d)), value: RUNS.filter((r) => daysTo(r.at) === d).reduce((s, r) => s + r.cleaned, 0) }))
const CHART = {
  a: { group: 'Ostatnie 12 miesięcy', label: 'Zajęte miejsce', point: 'Miesiąc', value: 'Zajęte', points: USED as ChartPoint[], format: gb, limit: { label: 'Pojemność', value: DISK }, step: 1000, top: 4000 },
  b: { group: 'Ostatnie 30 dni', label: 'Posprzątana powierzchnia', point: 'Dzień', value: 'Powierzchnia', points: AREA, format: (n: number) => `${Math.round(n)} m²`, limit: undefined, step: 25, top: 100 },
}
const Table = ({ s }: { s: (typeof CHART)[Panel] }) => (
  <More label="Wartości">
    <DataTable label={s.label} rows={s.points} rowKey={(q) => q.label} empty={{ title: 'Brak' }} columns={[{ header: s.point, cell: (q) => q.label }, { header: s.value, cell: (q) => s.format(q.value), numeric: true }]} />
  </More>
)
function Line({ s }: { s: (typeof CHART)[Panel] }) {
  const [on, setOn] = useState<number>()
  const { points, top } = s
  const y = (n: number) => (n / top) * 100
  const path = points.map((q, i) => `${i ? 'L' : 'M'}${((i + 0.5) / points.length) * 100} ${100 - y(q.value)}`).join('')
  const every = Math.ceil(points.length / 7)
  return (
    <div className="croft-chart">
      <p>{on === undefined ? s.value : <>{points[on].label}: <b>{s.format(points[on].value)}</b></>}</p>
      <div className="croft-standing" role="img" aria-label={s.label}>
        <div className="croft-axis">{Array.from({ length: top / s.step + 1 }, (_, i) => <span key={i} style={{ bottom: `${y(i * s.step)}%` }}>{s.format(i * s.step)}</span>)}</div>
        <div className="croft-plot line-plot" onPointerLeave={() => setOn(undefined)}>
          {Array.from({ length: top / s.step + 1 }, (_, i) => <hr key={i} style={{ bottom: `${y(i * s.step)}%` }} />)}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <path d={`${path}L${(1 - 0.5 / points.length) * 100} 100L${50 / points.length} 100Z`} fill="var(--accent)" opacity=".12" />
            <path d={path} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinejoin="round" />
          </svg>
          {points.map((q, i) => (
            <div key={q.label} className="croft-plot-hit" onPointerEnter={() => setOn(i)}>
              {(on ?? points.length - 1) === i && <b style={{ bottom: `${y(q.value)}%` }} />}
              {(points.length - 1 - i) % every === 0 && <span>{q.label}</span>}
            </div>
          ))}
          {s.limit && <div className="croft-limit" style={{ bottom: `${y(s.limit.value)}%` }}><span>{s.limit.label}</span></div>}
        </div>
      </div>
      <Table s={s} />
    </div>
  )
}
function Bare({ s }: { s: (typeof CHART)[Panel] }) {
  const [on, setOn] = useState<number>()
  const { points } = s
  const most = Math.max(...points.map((q) => q.value))
  // The largest and the last one, unless they stand too close for two labels.
  const best = points.findIndex((q) => q.value === most)
  const named = on === undefined ? [points.length - 1, ...(points.length - best > 5 ? [best] : [])] : [on]
  return (
    <div className="croft-chart">
      <p>{s.value}{s.limit && `, z ${s.format(s.limit.value)}`}</p>
      <div>
        <div className="bare-plot" role="img" aria-label={s.label} onPointerLeave={() => setOn(undefined)}>
          {points.map((q, i) => <div key={q.label} data-named={named.includes(i) || undefined} onPointerEnter={() => setOn(i)}><i style={{ height: `${(q.value / most) * 100}%` }} />{named.includes(i) && (q.value > 0 || on === i) && <b style={{ bottom: `${(q.value / most) * 100}%` }}>{s.format(q.value)}</b>}</div>)}
        </div>
        <div className="ends"><span>{points[0].label}</span><span>{on === undefined ? '' : points[on].label}</span><span>{points[points.length - 1].label}</span></div>
      </div>
      <Table s={s} />
    </div>
  )
}
function Charts({ v, p }: Props) {
  const s = CHART[p]
  return (
    <Part>
      <div className="croft-page">
        <Section title={s.group}>
          {v === 1 ? <Chart kind="time" label={s.label} names={[s.point, s.value]} format={s.format} points={s.points} limit={s.limit} /> : v === 2 ? <Line s={s} /> : <Bare s={s} />}
        </Section>
      </div>
    </Part>
  )
}

// ---- what happened, and who did it
const PAST: Record<Panel, readonly { day: string; time: string; text: string; who: string; tone: Tone }[]> = {
  a: [
    { day: 'Dziś', time: '08:19', text: 'Kopia gotowa, 2 GB', who: 'Plan', tone: 'ok' }, { day: 'Dziś', time: '08:12', text: 'Kopia rozpoczęta', who: 'Plan', tone: 'off' },
    { day: 'Wczoraj', time: '19:40', text: 'Godzina zmieniona z 22:00 na 08:00', who: 'Anna Lis', tone: 'off' }, { day: 'Wczoraj', time: '08:20', text: 'Kopia nieudana: laptop wyłączony', who: 'Plan', tone: 'bad' },
  ],
  b: [
    { day: 'Dziś', time: '08:02', text: 'Filtr wyczyszczony', who: 'Anna Lis', tone: 'ok' },
    { day: 'Wczoraj', time: '10:38', text: 'Zdjęty ręcznie, wraca do stacji', who: 'Jan Kos', tone: 'off' }, { day: 'Wczoraj', time: '09:57', text: 'Utknął przy pralce', who: 'Robot', tone: 'warn' }, { day: 'Wczoraj', time: '09:00', text: 'Start sprzątania', who: 'Plan „Cały dom”', tone: 'off' },
  ],
}
function Past({ v, p }: Props) {
  const all = PAST[p]
  return (
    <Part>
      <Page title={p === 'a' ? 'Laptop Ani' : 'Robot'}>
        <Section title="Historia">
          {v === 1 ? <Facts items={all.map((e) => [`${e.day}, ${e.time}`, `${e.text} (${e.who})`] as const)} />
            : v === 2 ? <ol className="line-list">{all.map((e) => <li key={e.day + e.time} data-tone={e.tone}><Glyph tone={e.tone} /><span>{e.text}<small>{e.who}</small></span><time>{e.day}, {e.time}</time></li>)}</ol>
            : <div className="by-day">{[...new Set(all.map((e) => e.day))].map((d) => <div key={d}><h3>{d}</h3>{all.filter((e) => e.day === d).map((e) => <p key={e.time}><time>{e.time}</time><span>{e.tone === 'bad' || e.tone === 'warn' ? <Status tone={e.tone}>{e.text}</Status> : e.text}</span><span className="muted">{e.who}</span></p>)}</div>)}</div>}
        </Section>
      </Page>
    </Part>
  )
}

// ---- a dense list on a phone
type Item = { id: string; name: string; second: string; end: string; late?: boolean; cells: readonly (readonly [string, string])[] }
const taskItem = (t: Task): Item => ({ id: t.id, name: t.title, second: `${t.project} · ${t.who}`, end: dueText(t), late: isLate(t), cells: [['Projekt', t.project], ['Osoba', t.who], ['Stan', STATES[t.state]], ['Termin', dueText(t)]] })
const copyItem = (c: Copy): Item => {
  const name = DEVICES.find((d) => d.id === c.device)!.name
  const state = COPY_STATES[c.state].label
  return { id: c.id, name, second: `${upper(when(c.at))}${c.size ? ` · ${gb(c.size)}` : ''}`, end: state, late: c.state !== 'done', cells: [['Kiedy', upper(when(c.at))], ['Stan', state], ['Rozmiar', c.size ? gb(c.size) : '–']] }
}
const ITEMS: Record<Panel, readonly Item[]> = {
  a: TASKS.filter(isOpen).toSorted((x, y) => (x.due?.getTime() ?? Infinity) - (y.due?.getTime() ?? Infinity)).map(taskItem),
  b: COPIES.slice(0, 24).map(copyItem),
}
const PHONE = {
  a: { title: 'Zadania', add: 'Dodaj zadanie', nav: ['Moje', 'Zadania', 'Ustawienia'] },
  b: { title: 'Kopie', add: 'Zrób kopię', nav: ['Stan', 'Kopie', 'Ustawienia'] },
}
const PHONE_ICONS = [ShieldCheck, ListChecks, Cog]
function Phone({ p, children }: { p: Panel; children: ReactNode }) {
  const nav = PHONE[p].nav.map((label, i) => { const Icon = PHONE_ICONS[i]; return { href: `#${i}`, label, icon: <Icon size={20} aria-hidden /> } })
  return <div className="phone" onClickCapture={(e) => { if ((e.target as Element).closest('a')) e.preventDefault() }}><Shell name={PHONE[p].title} current="#1" nav={[nav[0], nav[1], nav[2]]}>{children}</Shell></div>
}
function Lines({ items, v }: { items: readonly Item[]; v: number }) {
  return (
    <ul className="lines">{items.map((t) => (
      <li key={t.id}><button type="button">
        {v === 2 && <><b className="cut">{t.name}</b><span className={t.late ? 'late' : 'muted'}>{t.end}</span><span className="muted small cut">{t.second}</span></>}
        {v === 3 && <><b style={{ gridColumn: '1/-1' }}>{t.name}</b><dl>{t.cells.map(([k, x]) => <div key={k}><dt>{k}</dt><dd>{x}</dd></div>)}</dl></>}
        {v === 4 && <><span className="cut">{t.name}</span><span className={t.late ? 'late' : 'muted'}>{t.end}</span></>}
      </button></li>
    ))}</ul>
  )
}
function Dense({ v, p }: Props) {
  const [query, setQuery] = useState('')
  const [picked, setPicked] = useState<string>()
  const items = ITEMS[p].filter((t) => t.name.toLowerCase().includes(query.trim().toLowerCase()))
  const columns: GridColumn<Item>[] = [{ header: p === 'a' ? 'Zadanie' : 'Urządzenie', cell: (t) => t.name, fill: true }, ...ITEMS[p][0].cells.map(([header], i) => ({ header, cell: (t: Item) => t.cells[i][1] }))]
  // Pressing a row only marks it: the question is about the list.
  useEffect(() => { document.documentElement.dataset.picked = picked ?? '' }, [picked])
  return (
    <Phone p={p}>
      <Workbench title={PHONE[p].title} count={String(items.length)} tools={<SearchField label="Szukaj" value={query} onChange={setQuery} />}>
        {v === 1 ? <DataGrid label={PHONE[p].title} columns={columns} rows={items} rowKey={(t) => t.id} selected={picked} onSelect={(t) => setPicked(t.id)} empty="Nic nie pasuje." /> : <Lines items={items} v={v} />}
      </Workbench>
    </Phone>
  )
}
const options = (all: readonly string[]) => all.map((x) => ({ value: x, label: x }))
function Tools({ v, p }: Props) {
  const [query, setQuery] = useState('')
  const [shown, setShown] = useState('all')
  const [open, setOpen] = useState(false)
  const one = useFilter({ label: p === 'a' ? 'Osoba' : 'Urządzenie', all: p === 'a' ? 'Wszyscy' : 'Każde urządzenie', options: options(p === 'a' ? PEOPLE : DEVICES.slice(0, 4).map((d) => d.name)), initial: p === 'a' ? ['Anna Lis'] : ['Laptop Ani'] })
  const second = useFilter({ label: p === 'a' ? 'Projekt' : 'Stan', all: p === 'a' ? 'Każdy projekt' : 'Każdy stan', options: options(p === 'a' ? PROJECTS : Object.values(COPY_STATES).map((s) => s.label)) })
  const items = ITEMS[p].filter((t) => t.name.toLowerCase().includes(query.trim().toLowerCase()) && one.has(p === 'a' ? t.cells[1][1] : t.name) && second.has(p === 'a' ? t.cells[0][1] : t.end))
  const used = one.values.length + second.values.length
  const search = <SearchField label="Szukaj" value={query} onChange={setQuery} />
  const which = <Segmented label="Które" value={shown} onChange={setShown} options={p === 'a' ? [{ value: 'all', label: 'Otwarte' }, { value: 'done', label: 'Zrobione' }] : [{ value: 'all', label: 'Wszystkie' }, { value: 'done', label: 'Zachowane' }]} />
  const add = <Button label={PHONE[p].add} icon={<Plus size={16} aria-hidden />} onPress={() => {}} />
  const field = (f: typeof one) => <SelectField key={f.label} label={f.label} value={f.values[0] ?? ''} onChange={(x) => f.onChange(x ? [x] : [])} options={[{ value: '', label: f.all }, ...f.options]} />
  return (
    <div className={v === 3 ? 'sideways' : undefined}>
      <Phone p={p}>
        <Workbench title={PHONE[p].title} count={String(items.length)} filters={v === 2 ? undefined : [one, second]}
          tools={v === 1 ? <>{add}{search}{which}</> : v === 2 ? <>{search}<Button label={used ? `Filtry: ${used}` : 'Filtry'} icon={<SlidersHorizontal size={16} aria-hidden />} onPress={() => setOpen(true)} /><button type="button" className="croft-button" aria-label={PHONE[p].add}><Plus size={16} aria-hidden /></button></> : <>{search}{which}{add}</>}>
          <Lines items={items} v={2} />
        </Workbench>
      </Phone>
      {open && <><div className="croft-backdrop" style={{ zIndex: 8 }} onClick={() => setOpen(false)} /><div className="sheet" role="dialog" aria-label="Filtry"><h2>Filtry</h2>{which}{field(one)}{field(second)}{primary(`Pokaż: ${items.length}`, () => setOpen(false))}</div></>}
    </div>
  )
}

// ---- signing in
function useSign() {
  const [mail, setMail] = useState('')
  const [pass, setPass] = useState('')
  return {
    mail: <TextField label="E-mail" type="email" value={mail} onChange={setMail} />,
    pass: <TextField label="Hasło" type="password" value={pass} onChange={setPass} />,
    forgot: <a className="forgot" href="#" onClick={(e) => e.preventDefault()}>Nie pamiętam hasła</a>,
  }
}
const Who = ({ p, size = 22 }: { p: Panel; size?: number }) => <div className="who">{p === 'a' ? <Database size={size} aria-hidden /> : <Bot size={size} aria-hidden />}{NAV[p].name}</div>
function Gate({ v, p }: Props) {
  const { mail, pass, forgot } = useSign()
  const form = (top?: ReactNode) => <form className={v === 1 ? 'boxed' : undefined} onSubmit={(e) => e.preventDefault()}>{top}<h1>Zaloguj się</h1>{mail}{pass}{primary('Zaloguj się', undefined, false, 'submit')}{forgot}</form>
  if (v === 2) return <div className="halves"><div><Who p={p} size={26} /></div><div className="gate">{form()}</div></div>
  return <div className={v === 3 ? 'gate plain' : 'gate'}>{form(<Who p={p} />)}</div>
}
function Ways({ v, p }: Props) {
  const { mail, pass, forgot } = useSign()
  const [step, setStep] = useState(1)
  const key = <Button label="Użyj klucza dostępu" icon={<KeyRound size={16} aria-hidden />} onPress={() => {}} />
  const or = <div className="or">lub</div>
  const enter = primary('Zaloguj się', undefined, false, 'submit')
  const first = <button type="button" className="croft-button" data-kind="primary"><KeyRound size={16} aria-hidden />Użyj klucza dostępu</button>
  return (
    <div className="gate"><form className="boxed" onSubmit={(e) => { e.preventDefault(); if (v === 3) setStep(2) }}>
      <Who p={p} /><h1>Zaloguj się</h1>
      {v === 1 && <>{mail}{pass}{enter}{forgot}{or}{key}</>}
      {v === 2 && (step === 1 ? <>{first}{or}<Button label="Użyj hasła" onPress={() => setStep(2)} /></> : <>{mail}{pass}{enter}<Button label="Wstecz" onPress={() => setStep(1)} /></>)}
      {v === 3 && (step === 1 ? <>{mail}{primary('Dalej', undefined, false, 'submit')}</> : <>{pass}{enter}{key}<Button label="Wstecz" onPress={() => setStep(1)} /></>)}
    </form></div>
  )
}

const ALL: Record<string, (props: Props) => ReactNode> = { old: Old, failed: Failed, save: Save, edit: Edit, long: Long, dates: Dates, chart: Charts, past: Past, dense: Dense, tools: Tools, gate: Gate, ways: Ways }
const BRICK = defineBrand({ accent: '#9c3d1c', accentDark: '#f2a98c' })
function App() {
  const [hash, setHash] = useState(location.hash)
  useEffect(() => { const f = () => { if (location.hash.includes('/')) setHash(location.hash) }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  const [id, v, p, theme] = hash.slice(1).split('/')
  const Version = ALL[id]
  if (!Version) return <p>Nie ma takiej próbki.</p>
  const panel = p === 'b' ? 'b' : 'a'
  return <CroftProvider lang="pl" theme={theme === 'dark' ? 'dark' : 'light'} brand={panel === 'b' && (id === 'gate' || id === 'ways') ? BRICK : undefined}><Version key={hash.split('/').slice(0, 3).join('/')} v={Number(v)} p={panel} /></CroftProvider>
}
createRoot(document.getElementById('root')!).render(<App />)
