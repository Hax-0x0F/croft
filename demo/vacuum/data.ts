// Made-up plans, cleanings and parts of the robot.
import { at, NOW } from '../shared'
import { area, ROOMS } from './home'
import type { Happened } from '../../src'
import type { Finished } from './robot'

export type Work = 'vacuum' | 'both' | 'mop'
export const WORK = [{ value: 'vacuum', label: 'Odkurzanie' }, { value: 'both', label: 'Oba' }, { value: 'mop', label: 'Mop' }] as const
export type Repeat = 'daily' | 'work' | 'weekend' | 'chosen'
export const REPEAT = [{ value: 'daily', label: 'Codziennie' }, { value: 'work', label: 'W dni robocze' }, { value: 'weekend', label: 'W weekend' }, { value: 'chosen', label: 'W wybrane dni' }] as const
const DAYS: Record<Exclude<Repeat, 'chosen'>, readonly string[]> = { daily: ['0', '1', '2', '3', '4', '5', '6'], work: ['1', '2', '3', '4', '5'], weekend: ['6', '0'] }

/** `longest` is after how many minutes the robot goes back, even if it has not finished. */
export type Plan = { id: string; name: string; repeat: Repeat; days: readonly string[]; hour: string; rooms: readonly string[]; work: Work; longest?: number; on: boolean }
export const PLANS: readonly Plan[] = [
  { id: 'dom', name: 'Cały dom', repeat: 'chosen', days: ['1', '4'], hour: '09:00', rooms: ROOMS.map((r) => r.id), work: 'vacuum', longest: 90, on: true },
  { id: 'kuchnia', name: 'Kuchnia po obiedzie', repeat: 'daily', days: [], hour: '14:00', rooms: ['kuchnia'], work: 'both', on: true },
  { id: 'sypialnia', name: 'Sypialnia w weekend', repeat: 'weekend', days: [], hour: '11:00', rooms: ['sypialnia'], work: 'vacuum', on: false },
]
/** The hour of a plan, "09:30", on a day. */
const atHour = (days: number, hour: string) => at(days, Number(hour.slice(0, 2)), Number(hour.slice(3)))
const runsOn = (p: Plan, d: Date) => (p.repeat === 'chosen' ? p.days : DAYS[p.repeat]).includes(String(d.getDay()))
export function next(p: Plan): Date | undefined {
  if (!p.on || !p.hour) return undefined
  return Array.from({ length: 8 }, (_, i) => atHour(i, p.hour)).find((d) => d > NOW && runsOn(p, d))
}
export const roomNames = (ids: readonly string[]) => (ids.length === ROOMS.length ? 'Cały dom' : ROOMS.filter((r) => ids.includes(r.id)).map((r) => r.name).join(', '))
export const square = (ids: readonly string[]) => ROOMS.filter((r) => ids.includes(r.id)).reduce((s, r) => s + area(r), 0)
export const metres = (n: number) => `${n.toFixed(1).replace('.', ',')} m²`

export type Run = { id: string; at: Date; rooms: readonly string[]; by: string; result: 'done' | 'stopped' | 'stuck'; cleaned: number; minutes: number; log: readonly Happened[] }
const later = (d: Date, minutes: number) => new Date(d.getTime() + minutes * 60_000)
function run(id: string, start: Date, rooms: readonly string[], by: string, result: Run['result'] = 'done', share = 1): Run {
  const cleaned = square(rooms) * share
  const minutes = Math.max(1, Math.round(cleaned * 1.1))
  const end = later(start, minutes)
  const step = (text: string, after: number, tone: Happened['tone'] = 'off', who?: string): Happened => ({ text, when: later(end, after), tone, who })
  // Newest first.
  const log = {
    done: [step('W stacji', 2), step('Koniec', 0, 'ok')],
    stopped: [step('W stacji', 2), step('Zatrzymany w panelu', 0, 'off', 'Anna Lis')],
    stuck: [step('Zdjęty ręcznie, wraca do stacji', 41, 'off', 'Jan Kos'), step('Utknął przy pralce', 0, 'warn')],
  }[result]
  return { id, at: start, rooms, by, result, cleaned, minutes, log: [...log, { text: 'Start', when: start, who: by, tone: 'off' }] }
}
/** Thirty days, newest first, as the plans above would have made them. */
export const RUNS: readonly Run[] = Array.from({ length: 30 }, (_, i) => -i).flatMap((days) => PLANS.filter((p) => p.id !== 'sypialnia' && runsOn(p, at(days)) && atHour(days, p.hour) < NOW)
  .toReversed().map((p) => {
    const start = atHour(days, p.hour)
    const id = `${p.id}${-days}`
    return id === 'dom1' ? run(id, start, p.rooms, `Plan „${p.name}”`, 'stuck', 0.72) : id === 'kuchnia12' ? run(id, start, p.rooms, `Plan „${p.name}”`, 'stopped', 0.4) : run(id, start, p.rooms, `Plan „${p.name}”`)
  }))
export const fromPanel = (f: Finished, i: number): Run => run(`panel${i}`, NOW, f.rooms, 'Z panelu', f.share < 1 ? 'stopped' : 'done', f.share)

export const inDays = (runs: readonly Run[], days: number) => runs.filter((r) => r.at >= at(1 - days))
export const lastIn = (runs: readonly Run[], room: string) => runs.find((r) => r.result === 'done' && r.rooms.includes(room))?.at
export const RESULT = { done: 'Gotowe', stopped: 'Przerwane', stuck: 'Utknął' }

/** A time in which no plan starts, such as when guests are in. */
export type Pause = { id: string; from: Date; to: Date; why: string }
export const PAUSES: readonly Pause[] = [{ id: 'swieta', from: at(2, 8), to: at(4, 18), why: 'Goście na święta' }]

/** Weeks since the last cleaning, and after how many weeks the next one is due. */
export type Part = { id: string; name: string; weeks: number; every: number }
export const due = (p: Part) => p.weeks >= p.every
export const PARTS: readonly Part[] = [
  { id: 'filter', name: 'Filtr', weeks: 6, every: 4 },
  { id: 'side', name: 'Szczotka boczna', weeks: 5, every: 8 },
  { id: 'main', name: 'Szczotka główna', weeks: 4, every: 12 },
  { id: 'mop', name: 'Nakładka mopa', weeks: 1, every: 4 },
]

/** What people did with the robot itself, newest first. */
export const CARE: readonly Happened[] = [
  { text: 'Nakładka mopa wyprana', when: { at: at(-7), day: true }, who: 'Anna Lis', tone: 'ok' },
  { text: 'Wersja 4.2.1 zainstalowana', when: { at: at(-10), day: true }, who: 'Robot', tone: 'off' },
  { text: 'Aktualizacja nieudana: słaba bateria', when: { at: at(-11), day: true }, who: 'Robot', tone: 'bad' },
  { text: 'Szczotka główna wyczyszczona', when: { at: at(-28), day: true }, who: 'Jan Kos', tone: 'ok' },
]
export type Volume = 'off' | 'low' | 'high'
export type Settled = { quiet: boolean; lock: boolean; voice: Volume
  /** After how many minutes the robot returns. `undefined`: it has no limit. */
  longest?: number
  /** When the report of the day comes. `undefined`: there is none. */
  report?: string }
