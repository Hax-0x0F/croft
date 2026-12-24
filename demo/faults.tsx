import { useEffect, useState } from 'react'
import { Page, Row, Rows, Section, Select, type Failure, type Lost } from '../src'
import { at } from './shared'

export type Fault = 'none' | 'short' | 'long'
/** Why a button that sends something is off while the connection is broken. */
export const OFFLINE = 'Nie ma połączenia z serwerem.'
/** A pretend break in the connection. Each try takes a moment. A short break ends by itself. */
export function useFault() {
  const [fault, setFault] = useState<Fault>('none')
  const [busy, setBusy] = useState(false)
  const [unread, setUnread] = useState(false)
  useEffect(() => {
    if (fault !== 'short') return
    const timer = setTimeout(() => setFault('none'), 15_000)
    return () => clearTimeout(timer)
  }, [fault])
  const wait = (then: () => void) => { setBusy(true); setTimeout(() => { setBusy(false); then() }, 1200) }
  const lost: Lost | undefined = fault === 'none' ? undefined : { since: at(0, 9, 42), busy, onRetry: () => wait(() => { if (fault === 'short') setFault('none') }) }
  const failed = (text: string): Failure | undefined => (unread ? { text, busy, onRetry: () => wait(() => setUnread(false)) } : undefined)
  return { fault, setFault, unread, setUnread, lost, failed }
}

/** Not a screen of the panel: it switches the pretend faults on. */
export function Faults({ fault, setFault, unread, setUnread }: ReturnType<typeof useFault>) {
  return (
    <Page title="Udawane awarie">
      <Section title="Awaria">
        <Rows>
          <Row label="Połączenie" control={<Select label="Połączenie" value={fault} onChange={setFault} options={[{ value: 'none', label: 'Działa' }, { value: 'short', label: 'Zerwane na 15 sekund' }, { value: 'long', label: 'Zerwane na stałe' }]} />} />
          <Row label="Lista kopii" control={<Select label="Lista kopii" value={unread ? 'bad' : 'good'} onChange={(v) => setUnread(v === 'bad')} options={[{ value: 'good', label: 'Wczytuje się' }, { value: 'bad', label: 'Nie wczytuje się' }]} />} />
        </Rows>
      </Section>
    </Page>
  )
}
