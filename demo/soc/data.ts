// Made-up clients, hosts and alerts for the mock-up.
import { formats, type Tone } from '../../src'
import { at, random } from '../shared'

export type Severity = 'critical' | 'high' | 'medium' | 'low'
export type State = 'new' | 'progress' | 'closed'
export type Event = { at: Date; text: string }
/** The clock of the mock-up stands six minutes before that of the other demos. */
export const now = () => at(0, 9, 54)
export const f = formats('pl', now)
export type Alert = {
  id: string; severity: Severity; state: State; title: string; client: string; blackbox: string; host: string; hostClass: string
  source: 'Wazuh' | 'Zabbix'; level: number; rule: string; category: string; address: string; raised: Date; copied: Date
  incident?: string; history: Event[]
}
/** Puts the open entry into the address, without a step for Back. The whole address: WebKit reads a bare `#…` against the
 *  page of the script that pressed, and in the screen test that is the test. */
export const show = (hash: string) => location.replace(new URL(hash, location.href))
export const SEVERITY: Record<Severity, { label: string; tone: Tone; rank: number }> = {
  critical: { label: 'Krytyczna', tone: 'bad', rank: 0 }, high: { label: 'Wysoka', tone: 'warn', rank: 1 },
  medium: { label: 'Średnia', tone: 'off', rank: 2 }, low: { label: 'Niska', tone: 'off', rank: 3 },
}
export const STATE: Record<State, string> = { new: 'Nowy', progress: 'W toku', closed: 'Zamknięty' }

export type Client = { id: string; name: string; group: string; code: string; problem?: { tone: 'bad' | 'warn'; text: string }; hosts: number; offline: number }
export const CLIENTS: Client[] = [
  { id: 'olszyna', name: 'Wodociągi Olszyna', group: 'Wodociągi', code: '0412', hosts: 64, offline: 9, problem: { tone: 'bad', text: `Blackbox bez połączenia od ${formats('pl').duration(14 * 60)}` } },
  { id: 'jesionka', name: 'Klinika Jesionka', group: 'Ochrona zdrowia', code: '0118', hosts: 212, offline: 3, problem: { tone: 'warn', text: `Kopia alertów spóźniona o ${formats('pl').duration(6 * 60)}` } },
  { id: 'modrzew', name: 'Szkoła Modrzew', group: 'Szkoły', code: '0315', hosts: 88, offline: 0, problem: { tone: 'warn', text: 'Nowsza konfiguracja czeka na wdrożenie' } },
  { id: 'kalina', name: 'Urząd Kalina', group: 'Urzędy', code: '0207', hosts: 140, offline: 1 },
  { id: 'wierzba', name: 'Biblioteka Wierzba', group: 'Kultura', code: '0533', hosts: 23, offline: 0 },
  { id: 'leszczyna', name: 'Szkoła Leszczyna', group: 'Szkoły', code: '0316', hosts: 71, offline: 0 },
  { id: 'jarzebina', name: 'Przychodnia Jarzębina', group: 'Ochrona zdrowia', code: '0121', hosts: 39, offline: 0 },
  { id: 'topola', name: 'Urząd Topola', group: 'Urzędy', code: '0211', hosts: 97, offline: 2 },
]
/** Devices of a network, as the map counts them. */
export const DEVICE_FORMS = { pl: { one: 'urządzenie', few: 'urządzenia', many: 'urządzeń', other: 'urządzenia' } }
export const clientName = (id: string) => CLIENTS.find((c) => c.id === id)?.name ?? id

export type Blackbox = {
  id: string; client: string; link: { tone: Tone; label: string }; contact: Date; applied: number; desired: number
  health: { tone: Tone; label: string }; pack: string; agent: string; address: string; endpoint: string; disk: number
}
export const PACK = '2026.12.2'
export const BLACKBOXES: Blackbox[] = CLIENTS.map((c, i) => ({
  id: `bb-${c.id}-1`, client: c.id, contact: new Date(now().getTime() - (i === 0 ? 14 * 60 : 4 + i * 3) * 1000),
  link: i === 0 ? { tone: 'bad', label: 'Brak' } : { tone: 'ok', label: 'Połączony' },
  applied: 41 + i, desired: i === 2 ? 44 : 41 + i, health: i === 1 ? { tone: 'warn', label: 'Osłabione' } : { tone: 'ok', label: 'Dobre' },
  pack: i % 3 === 2 ? '2026.11.4' : i % 3 === 1 ? '2026.12.1' : PACK, agent: '0.9.3', address: `10.66.0.${11 + i}`, endpoint: `198.51.100.${20 + i}:51820`, disk: [71, 93, 38, 55, 22, 41, 34, 82][i],
}))

const TITLES: [string, string, 'Wazuh' | 'Zabbix', string][] = [
  ['Wiele nieudanych logowań, potem udane', 'Dostęp', 'Wazuh', '100212'], ['Nowe konto w grupie Administratorzy', 'Uprawnienia', 'Wazuh', '60154'],
  ['Wyłączona ochrona antywirusowa', 'Złośliwe oprogramowanie', 'Wazuh', '62123'], ['Mało miejsca na dysku systemowym', 'Dostępność', 'Zabbix', '23118'],
  ['Połączenie z adresem z listy zagrożeń', 'Sieć', 'Wazuh', '100340'], ['Host nie odpowiada od 5 minut', 'Dostępność', 'Zabbix', '23091'],
  ['Wyczyszczony dziennik zdarzeń systemu Windows', 'Ukrywanie śladów', 'Wazuh', '60116'], ['Zmieniony plik w katalogu /etc', 'Integralność', 'Wazuh', '550'],
  ['Wysokie obciążenie procesora od 30 minut', 'Dostępność', 'Zabbix', '23140'], ['Logowanie VPN poza godzinami pracy', 'Dostęp', 'Wazuh', '100251'],
]
const HOSTS: [string, string][] = [['srv-dc01', 'Serwer'], ['srv-pliki', 'Serwer'], ['kom-ksiegowosc', 'Stacja robocza'], ['fw-brzeg', 'Urządzenie sieciowe'], ['srv-www', 'Serwer'], ['kom-recepcja', 'Stacja robocza']]
const LEVELS: Severity[] = ['critical', 'high', 'high', 'medium', 'medium', 'medium', 'medium', 'low', 'low', 'low']

export const ALERTS: Alert[] = (() => {
  const next = random(273)
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(next() * xs.length)]
  return Array.from({ length: 46 }, (_, i): Alert => {
    const severity = pick(LEVELS)
    const [title, category, source, rule] = pick(TITLES)
    const client = pick(CLIENTS).id
    const [host, hostClass] = pick(HOSTS)
    const minutes = 9 * 60 + 52 - i * 11
    const state = i % 5 === 3 ? 'progress' : 'new'
    const raised = at(0, 0, minutes)
    return {
      id: String(48210 - i), severity, state, title, category, source, rule, client, blackbox: `bb-${client}-1`, host, hostClass,
      level: { critical: 14, high: 11, medium: 8, low: 5 }[severity], address: `203.0.113.${10 + Math.floor(next() * 200)}`, raised, copied: at(0, 0, minutes + 1),
      history: [{ at: raised, text: 'Zgłoszony' }, ...(state === 'progress' ? [{ at: at(0, 0, minutes + 4), text: 'Przejęty: M. Wrona' }] : [])],
    }
  }).sort((a, b) => SEVERITY[a.severity].rank - SEVERITY[b.severity].rank || Number(b.id) - Number(a.id))
})()

export type Incident = { id: string; title: string; client: string; state: string; tone: Tone; owner: string; changed: Date }
export const INCIDENTS: Incident[] = [
  { id: 'INC-204', title: 'Przejęte konto księgowości', client: 'kalina', state: 'Otwarty', tone: 'bad', owner: 'M. Wrona', changed: at(0, 9, 31) },
  { id: 'INC-203', title: 'Podejrzany załącznik u trzech osób', client: 'jesionka', state: 'Ocena', tone: 'warn', owner: 'Nikt', changed: at(0, 8, 47) },
  { id: 'INC-201', title: 'Skanowanie sieci z komputera gościa', client: 'modrzew', state: 'Opanowany', tone: 'ok', owner: 'K. Sowa', changed: at(-1, 16, 20) },
]
