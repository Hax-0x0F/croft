import { DataTable, Facts, Page, Section, useFormat, useSorted, type Moment } from '../src'
import { at, DAYS, NOW } from './shared'

const later = (seconds: number) => new Date(NOW.getTime() + seconds * 1000)
/** One moment of each kind, by the clock of the demos, which stands on Tuesday 22 December 2026 at 10:00. */
const EVENTS: readonly { what: string; when: Moment }[] = [
  { what: 'Kopia rozpoczęta', when: later(-20) },
  { what: 'Sprawdzone połączenie', when: later(-5 * 60) },
  { what: 'Następna kopia', when: later(5 * 60) },
  { what: 'Zmieniony plan', when: at(0, 8, 12) },
  { what: 'Serwis dysku', when: at(1, 22) },
  { what: 'Przerwana kopia', when: at(-1, 14, 5) },
  { what: 'Dodane urządzenie', when: at(-4, 16, 40) },
  { what: 'Pierwsza kopia', when: new Date(2025, 9, 28, 11, 2) },
  { what: 'Przegląd w serwerowni', when: at(2, 8) },
  { what: 'Termin faktury', when: { at: at(-3), day: true, tone: 'warn' } },
  { what: 'Kopia serwera w Nowym Jorku', when: { at: at(0, 8), zone: 'America/New_York' } },
]
const moment = (when: Moment) => (when instanceof Date ? when : when.at)
const COLUMNS = [
  { header: 'Zdarzenie', cell: (e: (typeof EVENTS)[number]) => e.what, sort: (e: (typeof EVENTS)[number]) => e.what },
  { header: 'Kiedy', cell: (e: (typeof EVENTS)[number]) => e.when, sort: (e: (typeof EVENTS)[number]) => moment(e.when) },
] as const

/** Each way of writing a time, and each kind of number. */
export function Formats() {
  const f = useFormat()
  const events = useSorted(EVENTS, COLUMNS, { by: 'Kiedy', down: true })
  return (
    <Page title="Czas i liczby" back={{ href: '#/catalog', label: 'Komponenty' }}>
      <Section title="Czas">
        <DataTable label="Zdarzenia" {...events} columns={COLUMNS} rowKey={(e) => e.what} empty={{ title: 'Nie ma jeszcze żadnego zdarzenia' }} />
      </Section>
      <Section title="Czas poza listą">
        <Facts items={[
          ['Ostatnie połączenie', later(-5 * 60)], ['Zmieniony plan', at(-4, 16, 40)], ['Termin faktury', { at: at(-3), day: true, tone: 'warn' }],
          ['Kopia w Nowym Jorku', { at: at(0, 8), zone: 'America/New_York' }],
        ]} />
      </Section>
      <Section title="Liczby">
        <Facts items={[
          ['Zajęte', `${f.size(1.8e12)} z ${f.size(4e12)}`], ['Ostatnia kopia', f.size(14_000_000_000)], ['Plików', 12_480], ['Trwało', f.duration(5400)],
          ['Do końca', f.duration(12.3)], ['Posprzątane', f.number(10_240.5, 'm²')], ['Bateria', f.percent(84)], ['Koszt', f.money(1299.5, 'PLN')],
          ['Przechowywane', f.count(22, DAYS)], ['Zostało', f.count(5, DAYS)],
        ]} />
      </Section>
    </Page>
  )
}
