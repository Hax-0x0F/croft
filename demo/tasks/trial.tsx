import { useEffect, useEffectEvent, useState } from 'react'
import { DataGrid, Message, Pane, Row, Rows, Section, Status, Workbench, type CellState, type GridColumn, type Tone } from '../../src'
import { makeSet, RULE, truth, type Request, type Verdict, type Weight } from './requests'
import { VARIANTS, type Columns, type Result, type Variant } from './trials'

const WEIGHT: Record<Weight, { label: string; tone: Tone }> = {
  urgent: { label: 'Pilna', tone: 'bad' }, high: { label: 'Wysoka', tone: 'warn' }, normal: { label: 'Zwykła', tone: 'off' }, low: { label: 'Niska', tone: 'off' },
}
const weight = (r: Request): CellState => ({ tone: WEIGHT[r.weight].tone, text: WEIGHT[r.weight].label })
const FIRST: readonly GridColumn<Request>[] = [{ header: 'Waga', cell: weight }, { header: 'Zgłoszenie', cell: (r) => r.title, fill: true }, { header: 'Strona', cell: (r) => r.page, code: true }]
const LAST: readonly GridColumn<Request>[] = [{ header: 'Głosy', cell: (r) => r.votes, numeric: true }, { header: 'Czas', cell: (r) => r.time, numeric: true }]
const COLUMNS: Record<Columns, readonly GridColumn<Request>[]> = {
  5: [...FIRST, ...LAST],
  8: [...FIRST, { header: 'Zgłasza', cell: (r) => r.source }, { header: 'Kanał', cell: (r) => r.channel }, { header: 'Konto', cell: (r) => r.account, code: true }, ...LAST],
}

/** Ten requests in one variant. It measures the time, the mistakes and how often the details were opened. */
export function Trial({ variant, seed, onFinish, onCancel }: { variant: Variant; seed: number; onFinish: (r: Result) => void; onCancel: () => void }) {
  const { columns, detail } = VARIANTS[variant]
  const [requests] = useState(() => makeSet(seed))
  const [verdicts, setVerdicts] = useState<Record<string, Verdict>>({})
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set())
  const [openId, setOpenId] = useState<string>()
  const [focus, setFocus] = useState<{ key: string }>()
  const [start] = useState(() => performance.now())
  const rows = requests.filter((r) => !verdicts[r.id])
  const open = rows.find((r) => r.id === openId)

  const select = (r: Request) => { setOpenId(r.id); setOpened((s) => new Set(s).add(r.id)) }
  const close = () => { if (openId) setFocus({ key: openId }); setOpenId(undefined) }
  const decide = (r: Request, verdict: Verdict) => {
    const all = { ...verdicts, [r.id]: verdict }
    if (rows.length === 1) {
      onFinish({ at: Date.now(), variant, seconds: (performance.now() - start) / 1000, errors: requests.filter((x) => truth(x) !== all[x.id]).length, opened: opened.size })
      return
    }
    const at = rows.indexOf(r)
    const next = rows[at + 1] ?? rows[at - 1]
    setVerdicts(all)
    setFocus({ key: next.id })
    // Beside the list the next one opens by itself, but only if one was open.
    if (open && detail === 'beside') select(next)
    else setOpenId(undefined)
  }
  // 1 and 2 decide the open request, or the row that has the keyboard focus.
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return
    if (e.key === 'Escape' && open) { close(); return }
    const target = open ?? rows.find((r) => r.id === (document.activeElement as HTMLElement | null)?.dataset.key)
    if (target && (e.key === '1' || e.key === '2')) decide(target, e.key === '1' ? 'task' : 'no')
  })
  useEffect(() => {
    const handler = (e: KeyboardEvent) => onKey(e)
    addEventListener('keydown', handler)
    return () => removeEventListener('keydown', handler)
  }, [])
  return (
    <Workbench
      title="Próba" count={`${11 - rows.length} z 10`} detailMode={detail} notice={<Message tone="off" action={{ label: 'Przerwij', onPress: onCancel }}>{RULE}</Message>}
      detail={open && (
        <Pane title={open.title} status={<Status tone={weight(open).tone}>{weight(open).text}</Status>} onClose={close} actions={[{ label: 'Zadanie (1)', onPress: () => decide(open, 'task') }, { label: 'Odrzuć (2)', onPress: () => decide(open, 'no') }]}>
          <Section title="Zgłoszenie">
            <Rows>
              <Row label="Duplikat" value={open.copy ?? 'Nie'} /><Row label="Zgłasza" value={`${open.source} (${open.channel})`} /><Row label="Konto" value={open.account} />
              <Row label="Czas" value={open.time} /><Row label="Strona" value={open.page} />
            </Rows>
          </Section>
          <Section title="Przebieg"><Rows>{open.log.map(([time, text]) => <Row key={time} label={time} value={text} />)}</Rows></Section>
        </Pane>
      )}
    >
      <DataGrid label="Zgłoszenia" columns={COLUMNS[columns]} rows={rows} rowKey={(r) => r.id} selected={open?.id} onSelect={select} focus={focus} empty={{ done: true, title: 'Wszystkie zgłoszenia rozpatrzone' }} />
    </Workbench>
  )
}
