import { FlaskConical, Radar, ShieldAlert } from 'lucide-react'
import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ConfirmButton, DataTable, Message, Page, Row, Rows, Section, Shell, Status, CroftProvider } from '../../src'
import { RULE } from './data'
import { Queue } from './queue'
import { compare, load, NEEDED, nextVariant, save, summary, VARIANTS, type Result, type Summary, type Variant } from './trials'

const percent = (x: number) => `${Math.round(Math.abs(x) * 100)} %`
const seconds = (x: number) => `${x.toFixed(1).replace('.', ',')} s`

function Claim({ label, faster, slower, goal }: { label: string; faster: Summary; slower: Summary; goal: number }) {
  const result = compare(faster, slower, goal)
  const note = `Cel: szybciej o ${percent(goal)}, nie więcej błędów`
  if (!result) return <Row label={label} note={note} value={<Status tone="off">{`Próby: ${Math.min(faster.n, NEEDED)} i ${Math.min(slower.n, NEEDED)} z ${NEEDED}`}</Status>} />
  const change = `${result.saved >= 0 ? 'szybciej' : 'wolniej'} o ${percent(result.saved)}`
  return <Row label={label} note={note} value={<Status tone={result.holds ? 'ok' : 'warn'}>{`${result.holds ? 'Potwierdzone' : 'Niepotwierdzone'}, ${change}`}</Status>} />
}

function Trials({ results, onStart, onClear }: { results: Result[]; onStart: () => void; onClear: () => void }) {
  const base = summary(results, 'base')
  const [wide, setWide] = useState(innerWidth >= 1160)
  useEffect(() => {
    const update = () => setWide(innerWidth >= 1160)
    addEventListener('resize', update)
    return () => removeEventListener('resize', update)
  }, [])
  return (
    <Page title="Próby" action={{ label: results.length ? 'Rozpocznij następną próbę' : 'Rozpocznij rozgrzewkę', onPress: onStart, disabled: !wide }}>
      {!wide && <Message tone="warn">Poszerz okno do co najmniej 1160 px. W węższym układy się nie różnią.</Message>}
      <Section title="Zadanie">
        <p>Rozpatrz 10 alertów najszybciej, jak umiesz bez błędów. {RULE}</p>
        <p>Strzałki zmieniają alert, Enter otwiera szczegóły, 1 to zagrożenie, 2 to fałszywy alarm. Układ wybiera się sam.</p>
      </Section>
      <Section title="Założenia">
        <Rows>
          <Claim label="8 kolumn jest lepsze niż 5" faster={summary(results, 'wide')} slower={base} goal={0.15} />
          <Claim label="Szczegóły obok są lepsze niż osobno" faster={base} slower={summary(results, 'page')} goal={0.2} />
        </Rows>
      </Section>
      <Section title="Wyniki">
        <DataTable
          label="Wyniki prób" rows={results.map((r, i) => ({ ...r, i })).toReversed()} rowKey={(r) => String(r.at)}
          empty={{ title: 'Nie ma jeszcze wyników', text: 'Pierwsza próba to rozgrzewka i się nie liczy.' }}
          columns={[
            { header: 'Próba', cell: (r) => (r.i === 0 ? 'Rozgrzewka' : r.i) },
            { header: 'Układ', cell: (r) => VARIANTS[r.variant].label },
            { header: 'Czas', cell: (r) => seconds(r.seconds), numeric: true },
            { header: 'Błędy', cell: (r) => r.errors, numeric: true },
            { header: 'Otwarte szczegóły', cell: (r) => r.opened, numeric: true },
          ]}
        />
        {results.length > 0 && <ConfirmButton label="Usuń wyniki" danger title="Usunąć wszystkie wyniki?" detail="Próby zaczną się od rozgrzewki. Tego nie da się cofnąć." confirm="Usuń wyniki" onConfirm={onClear} />}
      </Section>
    </Page>
  )
}

function App() {
  const [hash, setHash] = useState(location.hash)
  const [results, setResults] = useState(load)
  const [trial, setTrial] = useState<{ variant: Variant; seed: number }>()
  useEffect(() => {
    const update = () => { setHash(location.hash); setTrial(undefined) }
    addEventListener('hashchange', update)
    return () => removeEventListener('hashchange', update)
  }, [])
  const store = (next: Result[]) => { save(next); setResults(next) }
  const trials = hash === '#/trials'
  return (
    <CroftProvider lang="pl">
      <Shell
        sidebar="icons" name="SOC" logo={<Radar size={24} aria-hidden />} current={trials ? '#/trials' : '#/'}
        nav={[
          { href: '#/', label: 'Alerty', icon: <ShieldAlert size={20} aria-hidden /> },
          { href: '#/trials', label: 'Próby', icon: <FlaskConical size={20} aria-hidden /> },
        ]}
      >
        {trials && !trial
          ? <Trials results={results} onStart={() => setTrial({ variant: nextVariant(results), seed: Date.now() })} onClear={() => store([])} />
          : <Queue key={trial?.seed ?? 'open'} trial={trial} onCancel={() => setTrial(undefined)} onFinish={(r) => { store([...results, r]); setTrial(undefined) }} />}
      </Shell>
    </CroftProvider>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
