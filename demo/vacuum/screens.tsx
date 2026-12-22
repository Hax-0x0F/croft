import { BatteryFull, CalendarPlus, CheckCheck, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import {
  Button, Chart, Checkbox, CheckboxField, Code, DataTable, Facts, Form, Meter, Page, Row, Rows, Section, Segmented, SelectField, Status, Switch, TextField,
} from '../../src'
import { at, day, daysTo, go, HOURS, plural, upper, WEEK, when } from '../shared'
import { due, inDays, lastIn, metres, next, REPEAT, RESULT, roomNames, square, WORK, type Part, type Plan, type Run } from './data'
import { ROOMS } from './home'

const how = (p: Plan) => `${p.repeat === 'chosen' ? upper(WEEK.filter((d) => p.days.includes(d.value)).map((d) => d.label).join(', ')) : REPEAT.find((r) => r.value === p.repeat)!.label}, ${HOURS[Number(p.hour)].label}`

export function Plans({ plans }: { plans: readonly Plan[] }) {
  return (
    <Page title="Plany" action={{ label: 'Dodaj plan', icon: <CalendarPlus size={18} aria-hidden />, href: '#/plans/new' }}>
      <DataTable
        label="Plany" rows={plans} rowKey={(p) => p.id} rowHref={(p) => `#/plans/${p.id}`}
        empty={{ title: 'Nie ma jeszcze żadnego planu', text: 'Robot sprząta tylko, gdy klikniesz.', action: { label: 'Dodaj plan', href: '#/plans/new' } }}
        columns={[
          { header: 'Nazwa', cell: (p) => p.name }, { header: 'Kiedy', cell: how }, { header: 'Pokoje', cell: (p) => roomNames(p.rooms) },
          { header: 'Następne', cell: (p) => { const d = next(p); return d ? upper(when(d)) : <Status tone="off">Wyłączony</Status> } },
        ]}
      />
    </Page>
  )
}

const EMPTY: Plan = { id: '', name: '', repeat: 'daily', days: [], hour: '10', rooms: [], work: 'vacuum', on: true }
export function PlanForm({ plan, onSave, onDelete }: { plan?: Plan; onSave: (p: Plan) => void; onDelete?: () => void }) {
  const [draft, setDraft] = useState(plan ?? EMPTY)
  const [sent, setSent] = useState(false)
  const set = (change: Partial<Plan>) => setDraft((d) => ({ ...d, ...change }))
  const noDays = draft.repeat === 'chosen' && draft.days.length === 0
  const run = next(draft)
  const save = () => {
    setSent(true)
    if (draft.name.trim() && draft.rooms.length && !noDays) onSave({ ...draft, name: draft.name.trim() })
  }
  return (
    <Page title={plan?.name ?? 'Nowy plan'} back={{ href: '#/plans', label: 'Plany' }}>
      <Form submit={plan ? 'Zapisz' : 'Dodaj plan'} cancelHref="#/plans" onSubmit={save}>
        <TextField label="Nazwa" value={draft.name} onChange={(name) => set({ name })} error={sent && !draft.name.trim() ? 'Wpisz nazwę planu.' : undefined} />
        <SelectField label="Powtarzaj" value={draft.repeat} onChange={(repeat) => set({ repeat })} options={REPEAT} />
        {draft.repeat === 'chosen' && <CheckboxField label="Dni" values={draft.days} onChange={(days) => set({ days })} options={WEEK} error={sent && noDays ? 'Wybierz co najmniej jeden dzień.' : undefined} />}
        <SelectField label="Godzina" hint={run && `Następne sprzątanie: ${when(run)}`} value={draft.hour} onChange={(hour) => set({ hour })} options={HOURS} />
        <CheckboxField label="Pokoje" values={draft.rooms} onChange={(rooms) => set({ rooms })} options={ROOMS.map((r) => ({ value: r.id, label: r.name }))} error={sent && !draft.rooms.length ? 'Wybierz co najmniej jeden pokój.' : undefined} />
        <SelectField label="Tryb" value={draft.work} onChange={(work) => set({ work })} options={WORK} />
        <Checkbox label="Plan włączony" checked={draft.on} onChange={(on) => set({ on })} />
      </Form>
      {onDelete && <Section title="Usuwanie"><Button label="Usuń plan" danger onPress={onDelete} /></Section>}
    </Page>
  )
}

const FIRST = 8
export function History({ runs }: { runs: readonly Run[] }) {
  const [all, setAll] = useState(false)
  const week = inDays(runs, 7)
  const broken = inDays(runs, 30).filter((r) => r.result !== 'done').length
  const month = Array.from({ length: 30 }, (_, i) => i - 29).map((d) => ({ label: day(at(d)), value: runs.filter((r) => daysTo(r.at) === d).reduce((s, r) => s + r.cleaned, 0) }))
  return (
    <Page
      title="Historia"
      highlights={[
        { label: 'posprzątane w 7 dni', value: `${Math.round(week.reduce((s, r) => s + r.cleaned, 0))} m²` },
        { label: `${plural(week.length, 'sprzątanie', 'sprzątania', 'sprzątań')} w 7 dni`, value: String(week.length) },
        { label: 'przerwane w 30 dni', value: String(broken) },
      ]}
      aside={
        <Section title="Ostatnio posprzątane">
          <Rows>
            {ROOMS.map((r) => {
              const last = lastIn(runs, r.id)
              return <Row key={r.id} label={r.name} value={last ? upper(day(last)) : 'Nigdy'} />
            })}
          </Rows>
        </Section>
      }
    >
      <Section title="Ostatnie 30 dni">
        <Chart kind="time" label="Posprzątana powierzchnia, ostatnie 30 dni" names={['Dzień', 'Powierzchnia']} format={(n) => `${Math.round(n)} m²`} points={month} />
      </Section>
      <Section title="Sprzątania">
        <DataTable
          label="Sprzątania" rows={all ? runs : runs.slice(0, FIRST)} rowKey={(r) => r.id} rowHref={(r) => `#/history/${r.id}`} empty={{ title: 'Robot jeszcze nie sprzątał' }}
          columns={[
            { header: 'Kiedy', cell: (r) => upper(when(r.at)) }, { header: 'Pokoje', cell: (r) => roomNames(r.rooms) },
            { header: 'Wynik', cell: (r) => <Status tone={r.result === 'done' ? 'ok' : r.result === 'stuck' ? 'warn' : 'off'}>{RESULT[r.result]}</Status> },
            { header: 'Powierzchnia', cell: (r) => metres(r.cleaned), numeric: true }, { header: 'Czas', cell: (r) => `${r.minutes} min`, numeric: true },
          ]}
        />
        {!all && runs.length > FIRST && <Button label={`Pokaż wszystkie (${runs.length})`} onPress={() => setAll(true)} />}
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
      title={`${roomNames(run.rooms)}, ${when(run.at)}`} back={back} status={run.result === 'stuck' ? { tone: 'warn', text: 'Robot utknął przy pralce i nie skończył' } : undefined}
      action={{ label: 'Sprzątaj ponownie', icon: <RotateCcw size={18} aria-hidden />, disabled: busy, onPress: () => { onRepeat(run.rooms); go('#/') } }}
      aside={
        <Section title="Szczegóły">
          <Facts items={[['Uruchomił', run.by], ['Czas', `${run.minutes} min`], ['Pokoje', roomNames(run.rooms)]]} />
        </Section>
      }
    >
      <Section title="Wynik">
        <Meter label="Posprzątane" value={run.cleaned} max={planned} text={`${metres(run.cleaned)} z ${metres(planned)}`} limits={false} />
      </Section>
      <Section title="Przebieg"><Facts items={run.log} /></Section>
    </Page>
  )
}

export function Robot({ parts, battery, onCleaned }: { parts: readonly Part[]; battery: string; onCleaned: (p: Part) => void }) {
  const [quiet, setQuiet] = useState(true)
  const [lock, setLock] = useState(false)
  const [voice, setVoice] = useState<'off' | 'low' | 'high'>('low')
  const [calling, setCalling] = useState(false)
  const worn = parts.find(due)
  return (
    <Page
      title="Robot" status={worn && { tone: 'warn', text: `${worn.name} czeka na czyszczenie` }}
      action={worn && { label: `${worn.name} wyczyszczony`, icon: <CheckCheck size={18} aria-hidden />, onPress: () => onCleaned(worn) }}
      aside={
        <>
          <Section title="Bateria" icon={<BatteryFull />}><Meter label="Naładowana" value={Number.parseInt(battery)} max={100} text={battery} limits={false} /></Section>
          <Section title="Urządzenie">
            <Facts items={[['Nazwa', 'Robot w korytarzu'], ['Adres', <Code key="a">192.0.2.77</Code>], ['Wersja', <Code key="v">4.2.1</Code>], ['Pracuje od', '14 miesięcy']]} />
            <Button label={calling ? 'Robot gra…' : 'Znajdź robota'} onPress={() => { setCalling(true); setTimeout(() => setCalling(false), 3000) }} busy={calling} />
          </Section>
        </>
      }
    >
      <Section title="Części">
        {parts.map((p) => <Meter key={p.id} label={p.name} value={Math.min(p.weeks, p.every)} max={p.every} text={`${p.weeks} z ${p.every} tyg.`} limits={{ warn: 100, bad: 101 }} />)}
      </Section>
      <Section title="Ustawienia">
        <Rows>
          <Row label="Cisza nocna" note="22:00–07:00, plany czekają do rana" control={<Switch label="Cisza nocna" checked={quiet} onChange={setQuiet} />} />
          <Row label="Blokada przycisków" control={<Switch label="Blokada przycisków" checked={lock} onChange={setLock} />} />
          <Row label="Głos" control={<Segmented label="Głos" value={voice} onChange={setVoice} options={[{ value: 'off', label: 'Wyłączony' }, { value: 'low', label: 'Cichy' }, { value: 'high', label: 'Głośny' }]} />} />
        </Rows>
      </Section>
    </Page>
  )
}
