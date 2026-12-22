// Made-up requests for the timed trials. The right answer always follows from the fields shown on screen.
import { random, shuffle } from '../shared'

export type Weight = 'urgent' | 'high' | 'normal' | 'low'
export type Verdict = 'task' | 'no'
export type Request = {
  id: string; weight: Weight; title: string; page: string; source: string; channel: string
  account: string; votes: number; time: string; copy?: string; log: readonly [string, string][]
}

const TESTER = 'Automat testowy'
export const RULE = `Odrzuć: zgłasza ${TESTER}, konto import między 02:00 a 03:00 albo jest duplikat. Reszta to zadanie.`

export function truth(r: Request): Verdict {
  const nightly = r.account === 'import' && r.time >= '02:00' && r.time < '03:00'
  return r.source === TESTER || nightly || r.copy ? 'no' : 'task'
}

const TITLES = [
  'Zły numer telefonu na stronie', 'Nie działa formularz zapisów', 'Brakuje mapy dojazdu', 'Literówka w tytule', 'Zdjęcie nie wczytuje się',
  'Prośba o większe litery', 'Stary cennik do pobrania', 'Nie przychodzi potwierdzenie', 'Złe godziny otwarcia', 'Brakuje wersji do druku',
]
const PAGES = ['/kontakt', '/zapisy', '/galeria', '/cennik', '/dojazd', '/festyn', '/regulamin', '/druk']
const ACCOUNTS = ['a.lis', 'm.wrona', 'k.sowa', 'biuro', 'gosc', 'j.kos']
const OUTSIDE: [string, string][] = [['Czytelnik', 'Strona'], ['Wolontariusz', 'E-mail'], ['Szkoła nr 4', 'Telefon'], ['Sponsor', 'E-mail'], ['Sąsiad', 'Osobiście']]
const WEIGHTS: Weight[] = ['urgent', 'high', 'high', 'normal', 'normal', 'normal', 'low', 'low']
export const ORDER: Record<Weight, number> = { urgent: 0, high: 1, normal: 2, low: 3 }

const KINDS = ['tester', 'tester', 'night', 'night', 'copy', 'copy', 'late-night', 'near-tester', 'plain', 'plain'] as const

/** Ten requests: six to refuse, four real, two of the real ones made to look like the others. */
export function makeSet(seed: number): Request[] {
  const next = random(seed)
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(next() * xs.length)]
  const titles = shuffle(TITLES, next)
  const requests = KINDS.map((kind, i): Request => {
    const night = kind.endsWith('night')
    const [source, channel] = kind === 'tester' ? [TESTER, 'Automat'] : kind === 'near-tester' ? ['Automat płatności', 'Automat'] : night ? ['Import poczty', 'Automat'] : pick(OUTSIDE)
    const hour = kind === 'night' ? 2 : kind === 'late-night' ? 4 + Math.floor(next() * 5) : Math.floor(next() * 24)
    const time = `${String(hour).padStart(2, '0')}:${String(Math.floor(next() * 60)).padStart(2, '0')}`
    const account = night ? 'import' : pick(ACCOUNTS)
    const page = pick(PAGES)
    const votes = 1 + Math.floor(next() * 240)
    return {
      id: `${seed}-${i}`, weight: pick(WEIGHTS), title: titles[i], page, source, channel, account, votes, time,
      copy: kind === 'copy' ? `Z-${100 + Math.floor(next() * 900)}` : undefined,
      log: [[`${time}:04`, `Przyjęte: ${channel.toLowerCase()}`], [`${time}:19`, `Strona ${page}`], [`${time}:20`, 'Czeka na decyzję']],
    }
  })
  return requests.toSorted((a, b) => ORDER[a.weight] - ORDER[b.weight] || b.time.localeCompare(a.time) || a.id.localeCompare(b.id))
}
