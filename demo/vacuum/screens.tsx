import { BatteryFull, CalendarPlus, CheckCheck, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import {
  Button, Chart, Checkbox, CheckboxField, ChoiceField, Code, ConfirmButton, DataTable, DateTimeRangeField, EditPane, Facts, FileField, Form, Meter, NumberField, Page, Row, Rows, Section, Segmented, SelectField, Switch, TextField, TimeField, Timeline, useFilter, useSorted, type Happened, type Point, type Range, type TableColumns,
} from '../../src'
import { at, changesIn, daysTo, f, go, MONTHS, NOW, upper, WEEK } from '../shared'
import { download, useUploads } from '../uploads'
import { due, inDays, lastIn, metres, next, REPEAT, RESULT, roomNames, square, type Part, type Pause, type Plan, type Run, type Settled } from './data'
import { OUTER, ROOMS, route, WALLS } from './home'

const how = (p: Plan) => `${p.repeat === 'chosen' ? upper(WEEK.filter((d) => p.days.includes(d.value)).map((d) => d.label).join(', ')) : REPEAT.find((r) => r.value === p.repeat)!.label}, ${p.hour}`

/** A new thing with two fields: it opens beside the list, not on a page of its own. */
function NewPause({ onAdd, onClose }: { onAdd: (p: Omit<Pause, 'id'>) => void; onClose: () => void }) {
  const [range, setRange] = useState<Range>()
  const [why, setWhy] = useState('')
  const past = !!range && range.to <= NOW
  return (
    <EditPane title="Nowa przerwa" submit="Dodaj" changed={!!range || !!why} onClose={onClose} onSave={() => { if (range && !past) onAdd({ ...range, why: why.trim() }) }}>
      <DateTimeRangeField label="Kiedy" value={range} onChange={setRange} today={NOW} error={!range ? 'Wybierz, od kiedy do kiedy.' : past ? 'Ta przerwa już minęła.' : undefined} />
      <TextField label="Powód" optional value={why} onChange={setWhy} />
    </EditPane>
  )
}

export function Plans({ plans, pauses, onPause }: { plans: readonly Plan[]; pauses: readonly Pause[]; onPause: (p: Omit<Pause, 'id'>) => void }) {
  const [adding, setAdding] = useState(false)
  return (
    <Page title="Plany" action={{ label: 'Dodaj plan', icon: <CalendarPlus size={18} aria-hidden />, href: '#/plans/new' }}>
      <DataTable
        label="Plany" rows={plans} rowKey={(p) => p.id} rowHref={(p) => `#/plans/${p.id}`}
        empty={{ title: 'Nie ma jeszcze żadnego planu', text: 'Robot sprząta tylko, gdy klikniesz.', action: { label: 'Dodaj plan', href: '#/plans/new' } }}
        columns={[
          { header: 'Nazwa', cell: (p) => p.name }, { header: 'Kiedy', cell: how }, { header: 'Pokoje', cell: (p) => roomNames(p.rooms) },
          { header: 'Następne', cell: (p) => next(p) ?? { tone: 'off', text: 'Wyłączony' } },
        ]}
      />
      <Section title="Przerwy">
        <Rows>{pauses.map((p) => <Row key={p.id} label={`${upper(f.when(p.from))} do ${f.when(p.to)}`} note={p.why || undefined} />)}</Rows>
        <Button label="Dodaj przerwę" onPress={() => setAdding(true)} />
      </Section>
      {adding && <NewPause onClose={() => setAdding(false)} onAdd={(p) => { onPause(p); setAdding(false) }} />}
    </Page>
  )
}

const MODES = [
  { value: 'vacuum', label: 'Odkurzanie', note: 'Kurz i okruchy, także z dywanów.' },
  { value: 'both', label: 'Oba', note: 'Odkurza i od razu myje. Omija dywany.' },
  { value: 'mop', label: 'Mop', note: 'Tylko myje, bez szczotek. Potrzebuje wody w zbiorniku.' },
] as const
const EMPTY: Plan = { id: '', name: '', repeat: 'daily', days: [], hour: '10:00', rooms: [], work: 'vacuum', on: true }
export function PlanForm({ plan, onSave, onDelete }: { plan?: Plan; onSave: (p: Plan) => void; onDelete?: () => void }) {
  const [draft, setDraft] = useState(plan ?? EMPTY)
  const set = (change: Partial<Plan>) => setDraft((d) => ({ ...d, ...change }))
  const noDays = draft.repeat === 'chosen' && draft.days.length === 0
  const run = next(draft)
  const save = () => {
    if (draft.name.trim() && draft.hour && draft.rooms.length && !noDays) onSave({ ...draft, name: draft.name.trim() })
  }
  return (
    <Page title={plan?.name ?? 'Nowy plan'} back={{ href: '#/plans', label: 'Plany' }}>
      <Form submit={plan ? 'Zapisz' : 'Dodaj plan'} cancelHref="#/plans" changed={changesIn(draft, plan ?? EMPTY) > 0} onSubmit={save}>
        <TextField label="Nazwa" value={draft.name} onChange={(name) => set({ name })} error={draft.name.trim() ? undefined : 'Wpisz nazwę planu.'} />
        <SelectField label="Powtarzaj" value={draft.repeat} onChange={(repeat) => set({ repeat })} options={REPEAT} />
        {draft.repeat === 'chosen' && <CheckboxField label="Dni" values={draft.days} onChange={(days) => set({ days })} options={WEEK} error={noDays ? 'Wybierz co najmniej jeden dzień.' : undefined} />}
        <TimeField label="Godzina" hint={run && `Następne sprzątanie: ${f.when(run)}`} value={draft.hour || undefined} onChange={(hour) => set({ hour: hour ?? '' })} error={draft.hour ? undefined : 'Wpisz godzinę.'} />
        <CheckboxField label="Pokoje" values={draft.rooms} onChange={(rooms) => set({ rooms })} options={ROOMS.map((r) => ({ value: r.id, label: r.name }))} error={draft.rooms.length ? undefined : 'Wybierz co najmniej jeden pokój.'} />
        <ChoiceField label="Tryb" value={draft.work} onChange={(work) => set({ work })} options={MODES} />
        <NumberField label="Najdłużej" optional hint="Potem robot wraca do stacji." unit="min" min={10} max={180} whole value={draft.longest} onChange={(longest) => set({ longest })} />
        <Checkbox label="Plan włączony" checked={draft.on} onChange={(on) => set({ on })} />
      </Form>
      {onDelete && <Section title="Usuwanie"><Button label="Usuń plan" danger onPress={onDelete} /></Section>}
    </Page>
  )
}

const RESULTS = [{ value: 'done', label: RESULT.done }, { value: 'stopped', label: RESULT.stopped }, { value: 'stuck', label: RESULT.stuck }] as const
const RUN_COLUMNS: TableColumns<Run> = [
  { header: 'Kiedy', cell: (r) => r.at, sort: (r) => r.at }, { header: 'Pokoje', cell: (r) => roomNames(r.rooms) },
  { header: 'Wynik', cell: (r) => ({ tone: r.result === 'done' ? 'ok' : r.result === 'stuck' ? 'warn' : 'off', text: RESULT[r.result] }) },
  { header: 'Powierzchnia', cell: (r) => metres(r.cleaned), numeric: true, sort: (r) => r.cleaned }, { header: 'Czas', cell: (r) => f.duration(r.minutes * 60), numeric: true, sort: (r) => r.minutes },
]
/** Every room of a run, also of one of the whole flat, which its cell does not name one by one. */
const roomsOf = (r: Run) => ROOMS.filter((x) => r.rooms.includes(x.id)).map((x) => x.name).join(' ').toLocaleLowerCase('pl')

/** A table that is one group among others: its search and filters stand between the name of the group and its box. */
export function History({ runs }: { runs: readonly Run[] }) {
  const [room, setRoom] = useState('')
  const result = useFilter({ label: 'Wynik', all: 'Każdy wynik', options: RESULTS })
  const needle = room.trim().toLocaleLowerCase('pl')
  const list = useSorted(runs.filter((r) => result.has(r.result) && roomsOf(r).includes(needle)), RUN_COLUMNS, { by: 'Kiedy', down: true })
  const week = inDays(runs, 7)
  const broken = inDays(runs, 30).filter((r) => r.result !== 'done').length
  const month = Array.from({ length: 30 }, (_, i) => i - 29).map((d) => ({ label: f.day(at(d)), value: runs.filter((r) => daysTo(r.at) === d).reduce((s, r) => s + r.cleaned, 0) }))
  return (
    <Page
      title="Historia"
      highlights={[
        { label: 'posprzątane w 7 dni', value: f.number(week.reduce((s, r) => s + r.cleaned, 0), 'm²', 0) },
        { label: `${f.plural(week.length, { pl: { one: 'sprzątanie', few: 'sprzątania', many: 'sprzątań', other: 'sprzątania' } })} w 7 dni`, value: f.number(week.length) },
        { label: 'przerwane w 30 dni', value: f.number(broken) },
      ]}
      aside={
        <Section title="Ostatnio posprzątane">
          <Rows>
            {ROOMS.map((r) => {
              const last = lastIn(runs, r.id)
              return <Row key={r.id} label={r.name} value={last ? { at: last, day: true } : 'Nigdy'} />
            })}
          </Rows>
        </Section>
      }
    >
      <Section title="Ostatnie 30 dni">
        <Chart kind="time" label="Posprzątana powierzchnia, ostatnie 30 dni" names={['Dzień', 'Powierzchnia']} format={(n) => f.number(n, 'm²', 0)} points={month} />
      </Section>
      <Section title="Sprzątania">
        <DataTable
          label="Sprzątania" {...list} rowKey={(r) => r.id} rowHref={(r) => `#/history/${r.id}`} empty={{ title: 'Robot jeszcze nie sprzątał' }} columns={RUN_COLUMNS}
          search={{ label: 'Szukaj pokoju', value: room, onChange: setRoom }} filters={[result]}
        />
      </Section>
    </Page>
  )
}

export function RunPage({ run, busy, onRepeat }: { run?: Run; busy: boolean; onRepeat: (rooms: readonly string[]) => void }) {
  const back = { href: '#/history', label: 'Historia' }
  if (!run) return <Page title="Nie ma takiego sprzątania" back={back}>{null}</Page>
  const planned = square(run.rooms)
  return (
    <Page
      title={`${roomNames(run.rooms)}, ${f.when(run.at)}`} back={back} status={run.result === 'stuck' ? { tone: 'warn', text: 'Robot utknął przy pralce i nie skończył' } : undefined}
      action={{ label: 'Sprzątaj ponownie', icon: <RotateCcw size={18} aria-hidden />, disabled: busy && 'Robot jest zajęty. Poczekaj, aż wróci do stacji.', onPress: () => { onRepeat(run.rooms); go('#/') } }}
      aside={
        <Section title="Szczegóły">
          <Facts items={[['Uruchomił', run.by], ['Czas', f.duration(run.minutes * 60)], ['Pokoje', roomNames(run.rooms)]]} />
        </Section>
      }
    >
      <Section title="Wynik">
        <Meter label="Posprzątane" value={run.cleaned} max={planned} text={`${metres(run.cleaned)} z ${metres(planned)}`} limits={false} />
      </Section>
      <Section title="Przebieg"><Timeline items={run.log} /></Section>
    </Page>
  )
}

/** The settings in a file, or nothing when the file holds something else. */
function settingsIn(text: string): Settled | undefined {
  try {
    const { quiet, lock, voice, longest, report } = JSON.parse(text) as Settled
    if (typeof quiet === 'boolean' && typeof lock === 'boolean' && ['off', 'low', 'high'].includes(voice)) return { quiet, lock, voice, longest, report }
  } catch { /* not JSON */ }
}
/** Settings from a file, such as of the robot that this one replaces. Nothing changes before the person says so. */
function Transfer({ settings, onImport }: { settings: Settled; onImport: (s: Settled) => void }) {
  const [read, setRead] = useState<Settled>()
  const [wrong, setWrong] = useState<string>()
  const file = useUploads({ onSent: () => onImport(read!) })
  const take = async (chosen: readonly File[]) => {
    const found = settingsIn(await chosen[0].text())
    setRead(found)
    setWrong(found ? undefined : `„${chosen[0].name}” nie zawiera ustawień odkurzacza. Wybierz plik pobrany z tego panelu.`)
    if (found) file.choose(chosen)
    else file.clear()
  }
  const [chosen] = file.files
  return (
    <Section title="Przenoszenie ustawień">
      <FileField label="Plik z ustawieniami" kinds={['.json']} maxMB={1} files={file.files} onAdd={take} error={wrong} />
      {chosen?.state === 'chosen' && <ConfirmButton label="Zastąp ustawienia" danger title="Zastąpić ustawienia robota?" detail={`Obecne ustawienia przepadną. Nowe przyjdą z pliku „${chosen.name}”.`} confirm="Zastąp ustawienia" onConfirm={() => file.send(chosen.id)} />}
      <Button label="Pobierz ustawienia" onPress={() => download('odkurzacz-ustawienia.json', JSON.stringify(settings, null, 2), 'application/json')} />
    </Section>
  )
}
/** Pictures of the rooms, sent at once: they replace nothing. */
function RoomPictures() {
  const pictures = useUploads({ fails: 'Robot nie odpowiedział. Wyślij ponownie.' })
  return (
    <Section title="Zdjęcia pokoi">
      <FileField label="Zdjęcia" multiple kinds={['.jpg', '.png']} maxMB={5} files={pictures.files} onAdd={pictures.add} />
    </Section>
  )
}

export function Robot({ parts, care, battery, onCleaned, settings, onImport }: { parts: readonly Part[]; care: readonly Happened[]; battery: number; onCleaned: (p: Part) => void; settings: Settled; onImport: (s: Settled) => void }) {
  const [calling, setCalling] = useState(false)
  const worn = parts.find(due)
  return (
    <Page
      title="Robot" status={worn && { tone: 'warn', text: `${worn.name} czeka na czyszczenie` }}
      action={worn && { label: `${worn.name} wyczyszczony`, icon: <CheckCheck size={18} aria-hidden />, onPress: () => onCleaned(worn) }}
      aside={
        <>
          <Section title="Bateria" icon={<BatteryFull />}><Meter label="Naładowana" value={battery} max={100} text={f.percent(battery)} limits={false} /></Section>
          <Section title="Urządzenie">
            <Facts items={[['Nazwa', 'Robot w korytarzu'], ['Adres', <Code key="a" copy="adres">192.0.2.77</Code>], ['Wersja', <Code key="v">4.2.1</Code>], ['Pracuje od', f.count(14, MONTHS)]]} />
            <Button label={calling ? 'Robot gra…' : 'Znajdź robota'} onPress={() => { setCalling(true); setTimeout(() => setCalling(false), 3000) }} busy={calling} />
          </Section>
        </>
      }
    >
      <Section title="Części">
        {parts.map((p) => <Meter key={p.id} label={p.name} value={Math.min(p.weeks, p.every)} max={p.every} text={`${f.number(p.weeks)} z ${f.number(p.every, 'tyg.')}`} limits={{ warn: 100, bad: 101 }} />)}
      </Section>
      <RoomPictures />
      <Transfer settings={settings} onImport={onImport} />
      <Section title="Historia"><Timeline items={care} /></Section>
    </Page>
  )
}

export function Settings({ saved, onSave }: { saved: Settled; onSave: (s: Settled) => void }) {
  const [draft, setDraft] = useState(saved)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const [tries, setTries] = useState(0)
  const set = (change: Partial<Settled>) => { setDraft({ ...draft, ...change }); setError(undefined) }
  // The first try fails, to show that the changes stay.
  const save = () => {
    setBusy(true)
    setTimeout(() => { setBusy(false); setTries(tries + 1); if (tries === 0) setError('Robot nie odpowiedział. Zmiany czekają.'); else { setError(undefined); onSave(draft) } }, 900)
  }
  return (
    <Page title="Ustawienia" save={{ changes: changesIn(draft, saved), busy, error, onSave: save, onDiscard: () => { setDraft(saved); setError(undefined) } }}>
      <Section title="Robot">
        <Rows>
          <Row label="Cisza nocna" note="22:00–07:00, plany czekają do rana" control={<Switch label="Cisza nocna" checked={draft.quiet} onChange={(quiet) => set({ quiet })} />} />
          <Row label="Blokada przycisków" control={<Switch label="Blokada przycisków" checked={draft.lock} onChange={(lock) => set({ lock })} />} />
          <Row label="Najdłuższe sprzątanie" control={<NumberField label="Najdłuższe sprzątanie" optional unit="min" min={10} max={180} whole value={draft.longest} onChange={(longest) => set({ longest })} />} />
          <Row label="Godzina raportu" control={<TimeField label="Godzina raportu" optional value={draft.report} onChange={(report) => set({ report })} />} />
          <Row label="Głos" control={<Segmented label="Głos" value={draft.voice} onChange={(voice) => set({ voice })} options={[{ value: 'off', label: 'Wyłączony' }, { value: 'low', label: 'Cichy' }, { value: 'high', label: 'Głośny' }]} />} />
        </Rows>
      </Section>
    </Page>
  )
}

/** The flat and the way of the robot, for the sign-in screen. */
export const FloorPlan = () => {
  const line = (points: readonly Point[]) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('')
  return (
    <svg viewBox="-20 -20 1040 760" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <path d={line(route([ROOMS[0], ROOMS[1]]))} strokeWidth="5" opacity="0.35" />
      {WALLS.map((w, i) => <path key={i} d={line(w)} strokeWidth="10" />)}
      <path d={`${line(OUTER)}Z`} strokeWidth="16" />
      <circle cx="600" cy="225" r="26" fill="currentColor" />
    </svg>
  )
}
