import { useEffect, useEffectEvent, useState } from 'react'
import {
  Actions, Button, DataGrid, Message, Pane, Row, Rows, SearchField, Section, Segmented, Status, Toast, useFilter, useSorted, Workbench,
  type GridColumn, type Tone,
} from '../../src'
import { makeSet, ORDER, RULE, sortAlerts, truth, type Alert, type Severity, type Verdict } from './data'
import { VARIANTS, type Columns, type Detail, type Result, type Variant } from './trials'

const SEVERITY: Record<Severity, { label: string; tone: Tone }> = {
  critical: { label: 'Krytyczna', tone: 'bad' }, high: { label: 'Wysoka', tone: 'warn' },
  medium: { label: 'Średnia', tone: 'off' }, low: { label: 'Niska', tone: 'off' },
}
const VERDICT: Record<Verdict, string> = { threat: 'Zagrożenie', false: 'Fałszywy alarm' }
const severity = (a: Alert) => <Status tone={SEVERITY[a.severity].tone}>{SEVERITY[a.severity].label}</Status>

const LEVELS = (Object.keys(SEVERITY) as Severity[]).map((value) => ({ value, label: SEVERITY[value].label }))

const minutes = (a: Alert) => Number(a.time.replace(':', ''))
const COLUMNS: Record<Columns, readonly GridColumn<Alert>[]> = {
  5: [
    { header: 'Waga', cell: severity, sort: (a) => -ORDER[a.severity] }, { header: 'Alert', cell: (a) => a.title, fill: true, sort: (a) => a.title }, { header: 'Host', cell: (a) => a.host, code: true, sort: (a) => a.host },
    { header: 'Zdarzenia', cell: (a) => a.events, numeric: true, sort: (a) => a.events }, { header: 'Czas', cell: (a) => a.time, numeric: true, sort: minutes },
  ],
  8: [
    { header: 'Waga', cell: severity, sort: (a) => -ORDER[a.severity] }, { header: 'Alert', cell: (a) => a.title, fill: true, sort: (a) => a.title }, { header: 'Host', cell: (a) => a.host, code: true, sort: (a) => a.host },
    { header: 'Źródło', cell: (a) => a.source, code: true, sort: (a) => a.source }, { header: 'Kraj', cell: (a) => a.country, sort: (a) => a.country }, { header: 'Konto', cell: (a) => a.account, code: true, sort: (a) => a.account },
    { header: 'Zdarzenia', cell: (a) => a.events, numeric: true, sort: (a) => a.events }, { header: 'Czas', cell: (a) => a.time, numeric: true, sort: minutes },
  ],
}
const BROWSE = sortAlerts([101, 102, 103, 104].flatMap(makeSet))

/** `trial` runs ten alerts in one variant and reports; without it this is the open queue. */
export function Queue({ trial, onFinish, onCancel }: { trial?: { variant: Variant; seed: number }; onFinish: (r: Result) => void; onCancel: () => void }) {
  const fixed = trial && VARIANTS[trial.variant]
  const [columns, setColumns] = useState<Columns>(fixed?.columns ?? '5')
  const [detail, setDetail] = useState<Detail>(fixed?.detail ?? 'beside')
  const [alerts, setAlerts] = useState(() => (trial ? makeSet(trial.seed) : BROWSE))
  const [incoming, setIncoming] = useState<Alert[]>([])
  const [verdicts, setVerdicts] = useState<Record<string, Verdict>>({})
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set())
  const [openId, setOpenId] = useState<string>()
  const [focus, setFocus] = useState<{ key: string }>()
  const [undo, setUndo] = useState<{ id: string; verdict: Verdict }>()
  const [query, setQuery] = useState('')
  const level = useFilter({ label: 'Waga', all: 'Każda waga', options: LEVELS })
  const [start] = useState(() => performance.now())

  // New alerts wait behind a button: the list never moves under the reader's hand.
  useEffect(() => {
    if (trial) return
    let n = 0
    const timer = setInterval(() => { n++; const a = makeSet(500 + n)[n % 10]; setIncoming((xs) => (xs.length < 30 ? [...xs, a] : xs)) }, 6000)
    return () => clearInterval(timer)
  }, [trial])

  const waiting = alerts.filter((a) => !verdicts[a.id])
  const needle = query.trim().toLowerCase()
  const sorted = useSorted(waiting.filter((a) => level.has(a.severity)
    && (!needle || [a.title, a.host, a.source, a.account].some((t) => t.toLowerCase().includes(needle)))), COLUMNS[columns], { by: 'Waga', down: true })
  const { rows } = sorted
  const open = rows.find((a) => a.id === openId)

  const select = (a: Alert) => { setOpenId(a.id); setOpened((s) => new Set(s).add(a.id)) }
  const close = () => { if (openId) setFocus({ key: openId }); setOpenId(undefined) }
  const decide = (a: Alert, verdict: Verdict) => {
    const all = { ...verdicts, [a.id]: verdict }
    if (trial && waiting.length === 1) {
      onFinish({
        at: Date.now(), variant: trial.variant, seconds: (performance.now() - start) / 1000,
        errors: alerts.filter((x) => truth(x) !== all[x.id]).length, opened: opened.size,
      })
      return
    }
    const at = rows.indexOf(a)
    const next = rows[at + 1] ?? rows[at - 1]
    setVerdicts(all)
    setUndo({ id: a.id, verdict })
    if (!next) { setOpenId(undefined); return }
    setFocus({ key: next.id })
    // Beside the list the next alert opens by itself, but only if one was open.
    if (open && detail === 'beside') select(next)
    else setOpenId(undefined)
  }
  const revert = () => {
    if (!undo) return
    const { [undo.id]: _, ...rest } = verdicts
    setVerdicts(rest)
    setFocus({ key: undo.id })
    setOpenId(undefined)
    setUndo(undefined)
  }

  // 1 and 2 decide the open alert, or the row that has the keyboard focus.
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || (e.target as HTMLElement).closest('input, [role="listbox"], [role="combobox"]')) return
    if (e.key === 'Escape' && open) { close(); return }
    const target = open ?? rows.find((a) => a.id === (document.activeElement as HTMLElement | null)?.dataset.key)
    if (target && (e.key === '1' || e.key === '2')) decide(target, e.key === '1' ? 'threat' : 'false')
  })
  useEffect(() => {
    const handler = (e: KeyboardEvent) => onKey(e)
    addEventListener('keydown', handler)
    return () => removeEventListener('keydown', handler)
  }, [])

  return (
    <>
      <Workbench
        title={trial ? 'Próba' : 'Alerty'} count={trial ? `${11 - waiting.length} z 10` : rows.length === waiting.length ? `${waiting.length}` : `${rows.length} z ${waiting.length}`}
        detailMode={detail}
        notice={trial ? <Message tone="off" action={{ label: 'Przerwij', onPress: onCancel }}>{RULE}</Message> : undefined}
        tools={!trial && (
          <>
            <SearchField label="Szukaj alertów" value={query} onChange={setQuery} />
            <Segmented label="Liczba kolumn" value={columns} onChange={setColumns} options={[{ value: '5', label: '5 kolumn' }, { value: '8', label: '8 kolumn' }]} />
            <Segmented label="Szczegóły" value={detail} onChange={setDetail} options={[{ value: 'beside', label: 'Obok' }, { value: 'over', label: 'Osobno' }]} />
            {/* Always there, so the first new alert does not push the filter aside. */}
            <Button label={`Pokaż nowe: ${incoming.length}`} disabled={incoming.length === 0} onPress={() => { setAlerts(sortAlerts([...alerts, ...incoming])); setIncoming([]) }} />
          </>
        )}
        filters={trial ? undefined : [level]}
        detail={open && (
          <Pane
            title={open.title} status={severity(open)} onClose={close}
            actions={<Actions><Button label="Zagrożenie (1)" onPress={() => decide(open, 'threat')} /><Button label="Fałszywy alarm (2)" onPress={() => decide(open, 'false')} /></Actions>}
          >
            <Section title="Fakty">
              <Rows>
                <Row label="Zgłoszona zmiana" value={open.change ?? 'Brak'} />
                <Row label="Źródło" value={open.country === '–' ? open.source : `${open.source} (${open.country})`} />
                <Row label="Konto" value={open.account} />
                <Row label="Czas" value={open.time} />
                <Row label="Host" value={open.host} />
              </Rows>
            </Section>
            <Section title="Zdarzenia">
              <Rows>{open.log.map(([time, text]) => <Row key={time} label={time} value={text} />)}</Rows>
            </Section>
          </Pane>
        )}
      >
        <DataGrid
          label="Alerty" columns={COLUMNS[columns]} {...(trial ? { rows } : sorted)} rowKey={(a) => a.id} selected={open?.id} onSelect={select} focus={focus}
          empty={waiting.length ? 'Żaden alert nie pasuje do filtrów.' : 'Wszystkie alerty rozpatrzone.'}
        />
      </Workbench>
      {undo && <Toast onClose={() => setUndo(undefined)} action={{ label: 'Cofnij', onPress: revert }}>{`Zamknięto: ${VERDICT[undo.verdict].toLowerCase()}`}</Toast>}
    </>
  )
}
