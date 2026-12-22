// Made-up alerts. The right answer always follows from the fields shown on screen.
export type Severity = 'critical' | 'high' | 'medium' | 'low'
export type Verdict = 'threat' | 'false'
export type Alert = {
  id: string; severity: Severity; title: string; host: string; source: string; country: string
  account: string; events: number; time: string; change?: string; log: readonly [string, string][]
}

export const SCANNER = '192.0.2.50'
export const RULE = `Fałszywy alarm: źródło ${SCANNER}, konto svc-backup między 02:00 a 03:00 albo zgłoszona zmiana. Reszta to zagrożenie.`

export function truth(a: Alert): Verdict {
  const backupWindow = a.account === 'svc-backup' && a.time >= '02:00' && a.time < '03:00'
  return a.source === SCANNER || backupWindow || a.change ? 'false' : 'threat'
}

export function random(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export function shuffle<T>(items: readonly T[], next: () => number): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [out[i], out[j]] = [out[j], out[i]] }
  return out
}

const TITLES = [
  'Wiele nieudanych logowań', 'Logowanie z nowego kraju', 'Skanowanie portów', 'Duży transfer na zewnątrz', 'Nowe konto administratora',
  'Wyłączony antywirus', 'Nietypowe polecenie PowerShell', 'Połączenie z podejrzaną domeną', 'Zmiana reguł zapory', 'Odczyt wielu plików naraz',
]
const HOSTS = ['web-01', 'web-02', 'db-01', 'mail-01', 'vpn-01', 'files-02', 'hr-14', 'dev-07']
const ACCOUNTS = ['a.lis', 'm.wrona', 'k.sowa', 'admin', 'root', 'j.kos']
const OUTSIDE: [string, string][] = [['198.51.100.23', 'NL'], ['198.51.100.77', 'BR'], ['203.0.113.9', 'US'], ['203.0.113.140', 'VN'], ['203.0.113.61', 'DE']]
const SEVERITIES: Severity[] = ['critical', 'high', 'high', 'medium', 'medium', 'medium', 'low', 'low']
export const ORDER: Record<Severity, number> = { critical: 0, high: 1, medium: 2, low: 3 }

const KINDS = ['scanner', 'scanner', 'backup', 'backup', 'change', 'change', 'late-backup', 'near-scanner', 'plain', 'plain'] as const

/** Ten alerts: six false, four real, two of the real ones made to look false. */
export function makeSet(seed: number): Alert[] {
  const next = random(seed)
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(next() * xs.length)]
  const titles = shuffle(TITLES, next)
  const alerts = KINDS.map((kind, i): Alert => {
    const [source, country] = kind === 'scanner' ? [SCANNER, '–'] : kind === 'near-scanner' ? ['192.0.2.150', '–']
      : kind.endsWith('backup') ? ['192.0.2.12', '–'] : pick(OUTSIDE)
    const hour = kind === 'backup' ? 2 : kind === 'late-backup' ? 4 + Math.floor(next() * 5) : Math.floor(next() * 24)
    const time = `${String(hour).padStart(2, '0')}:${String(Math.floor(next() * 60)).padStart(2, '0')}`
    const account = kind.endsWith('backup') ? 'svc-backup' : pick(ACCOUNTS)
    const host = pick(HOSTS)
    const events = 1 + Math.floor(next() * 240)
    return {
      id: `${seed}-${i}`, severity: pick(SEVERITIES), title: titles[i], host, source, country, account, events, time,
      change: kind === 'change' ? `ZM-${1000 + Math.floor(next() * 900)}, prace na ${host}` : undefined,
      log: [[`${time}:04`, `${account} z ${source}`], [`${time}:19`, `${events} zdarzeń na ${host}`], [`${time}:20`, 'Reguła przekroczyła próg']],
    }
  })
  return sortAlerts(alerts)
}
export function sortAlerts(alerts: readonly Alert[]) {
  return alerts.toSorted((a, b) => ORDER[a.severity] - ORDER[b.severity] || b.time.localeCompare(a.time) || a.id.localeCompare(b.id))
}
