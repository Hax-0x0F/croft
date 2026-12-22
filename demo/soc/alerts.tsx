import { CircleCheck, Flame, UserCheck } from 'lucide-react'
import { useState } from 'react'
import { Actions, Button, Code, DataGrid, Facts, More, NoteButton, Pane, Raw, Row, Rows, SearchField, Section, Select, Status, Toast, Workbench } from '../../src'
import { CLIENTS, clientName, SEVERITY, STATE, type Alert, type Severity, type State } from './data'

export const severity = (a: Alert) => <Status tone={SEVERITY[a.severity].tone}>{SEVERITY[a.severity].label}</Status>
const count = (n: number) => `${n} ${n === 1 ? 'alert' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'alerty' : 'alertów'}`

export function Alerts({ alerts, setAlerts, client: initialClient = 'all', onIncident }: {
  alerts: Alert[]; setAlerts: (next: Alert[]) => void; client?: string; onIncident: (a: Alert) => string
}) {
  const [query, setQuery] = useState('')
  const [level, setLevel] = useState<Severity | 'all'>('all')
  const [client, setClient] = useState(initialClient)
  const [state, setState] = useState<'open' | State>('open')
  const [openId, setOpenId] = useState<string>()
  const [checked, setChecked] = useState<ReadonlySet<string>>(new Set())
  const [focus, setFocus] = useState<{ key: string }>()
  const [undo, setUndo] = useState<{ text: string; before?: Alert[] }>()


  const needle = query.trim().toLowerCase()
  const rows = alerts.filter((a) => (state === 'open' ? a.state !== 'closed' : a.state === state)
    && (level === 'all' || a.severity === level) && (client === 'all' || a.client === client)
    && (!needle || [a.title, a.host, a.address, a.rule, a.id].some((t) => t.toLowerCase().includes(needle))))
  const open = rows.find((a) => a.id === openId)
  const picked = rows.filter((a) => checked.has(a.id))

  const change = (list: Alert[], to: State, text: string, note?: string) => {
    const ids = new Set(list.map((a) => a.id))
    setUndo({ text: `${count(list.length)}: ${text}`, before: alerts })
    setAlerts(alerts.map((a) => (ids.has(a.id) ? { ...a, state: to, history: [...a.history, { at: '09:54', text: note ? `Zamknięty: ${note}` : 'Przejęty: Ty' }] } : a)))
    setChecked(new Set())
    if (open && ids.has(open.id) && to === 'closed') {
      const at = rows.indexOf(open)
      const next = rows.slice(at + 1).find((a) => !ids.has(a.id)) ?? rows.slice(0, at).findLast((a) => !ids.has(a.id))
      setOpenId(next?.id)
      if (next) setFocus({ key: next.id })
    }
  }
  const closing = (list: Alert[], label: string) => (
    <NoteButton
      label={label} icon={<CircleCheck size={18} aria-hidden />} title={list.length === 1 ? 'Zamknąć alert?' : `Zamknąć ${count(list.length)}?`} field="Co sprawdzono" hint="Notatka zostaje w historii alertu."
      confirm="Zamknij" onConfirm={(note) => change(list, 'closed', 'zamknięto', note)}
    />
  )
  return (
    <>
      <Workbench
        title="Alerty" count={String(rows.length)}
        tools={
          <>
            <SearchField label="Szukaj: tytuł, host, IP" value={query} onChange={setQuery} />
            <Select label="Stan" value={state} onChange={setState} options={[{ value: 'open', label: 'Otwarte' }, { value: 'new', label: 'Nowe' }, { value: 'progress', label: 'W toku' }, { value: 'closed', label: 'Zamknięte' }]} />
            <Select label="Ważność" value={level} onChange={setLevel} options={[{ value: 'all', label: 'Każda ważność' }, { value: 'critical', label: 'Krytyczna' }, { value: 'high', label: 'Wysoka' }, { value: 'medium', label: 'Średnia' }, { value: 'low', label: 'Niska' }]} />
            <Select label="Zakład" value={client} onChange={setClient} options={[{ value: 'all', label: 'Wszystkie zakłady' }, ...CLIENTS.map((c) => ({ value: c.id, label: c.name }))]} />
          </>
        }
        notice={picked.length > 0 && (
          <Actions>
            <Status tone="off">{`Zaznaczono: ${picked.length}`}</Status>
            <Button label="Przejmij" icon={<UserCheck size={18} aria-hidden />} disabled={!picked.some((a) => a.state === 'new')} onPress={() => change(picked.filter((a) => a.state === 'new'), 'progress', 'przejęto')} />
            {closing(picked, 'Zamknij…')}
            <Button label="Odznacz" onPress={() => setChecked(new Set())} />
          </Actions>
        )}
        detail={open && (
          <Pane
            title={open.title} status={severity(open)} onClose={() => { setFocus({ key: open.id }); setOpenId(undefined) }}
            actions={open.state === 'closed' ? <Status tone="off">Zamknięty</Status> : (
              <Actions>
                {open.state === 'new' && <Button label="Przejmij" icon={<UserCheck size={18} aria-hidden />} onPress={() => change([open], 'progress', 'przejęto')} />}
                {closing([open], 'Zamknij…')}
                {!open.incident && <Button label="Incydent" icon={<Flame size={18} aria-hidden />} onPress={() => { const id = onIncident(open); setUndo({ text: `Otwarto ${id}` }) }} />}
              </Actions>
            )}
          >
            <Section title="Najważniejsze">
              <Facts items={[
                ['Zakład', clientName(open.client)], ['Host', `${open.host}, ${open.hostClass.toLowerCase()}`], ['Adres', <Code key="a">{open.address}</Code>],
                ['Zgłoszony', `dziś, ${open.raised}`], ['Stan', STATE[open.state]], ...(open.incident ? [['Incydent', open.incident] as const] : []),
              ]} />
              <More label="Więcej danych">
                <Facts items={[
                  ['Kategoria', open.category], ['Źródło', `${open.source}, poziom ${open.level}`], ['Reguła', <Code key="r">{open.rule}</Code>], ['Blackbox', <Code key="b">{open.blackbox}</Code>],
                  ['Numer alertu', <Code key="i">{open.id}</Code>], ['W centrali od', `dziś, ${open.copied}`],
                ]} />
              </More>
            </Section>
            <Section title="Historia"><Facts items={open.history.map((h) => [h.at, h.text] as const)} /></Section>
            <Section title="Dalej">
              <Rows>
                <Row label="Ten host w Wazuh" value="" href="#/alerts" />
                <Row label="Wycisz podobne alerty" value="" href="#/alerts" />
              </Rows>
              <More label="Dane źródłowe">
                <Raw label="Dane źródłowe">{JSON.stringify({ rule: { id: open.rule, level: open.level, description: open.title }, agent: { name: open.host }, data: { srcip: open.address }, location: 'EventChannel' }, null, 2)}</Raw>
              </More>
            </Section>
          </Pane>
        )}
      >
        <DataGrid
          label="Alerty" rows={rows} rowKey={(a) => a.id} selected={open?.id} onSelect={(a) => setOpenId(a.id)} focus={focus} checked={checked} onCheck={setChecked}
          empty="Żaden alert nie pasuje do filtrów."
          columns={[
            { header: 'Ważność', cell: severity }, { header: 'Alert', cell: (a) => a.title, fill: true }, { header: 'Zakład', cell: (a) => clientName(a.client) },
            { header: 'Host', cell: (a) => a.host, code: true, yields: true }, { header: 'Stan', cell: (a) => STATE[a.state], yields: true }, { header: 'Czas', cell: (a) => a.raised, numeric: true },
          ]}
        />
      </Workbench>
      {undo && (
        <Toast onClose={() => setUndo(undefined)} action={undo.before && { label: 'Cofnij', onPress: () => { if (undo.before) setAlerts(undo.before); setUndo(undefined) } }}>{undo.text}</Toast>
      )}
    </>
  )
}
