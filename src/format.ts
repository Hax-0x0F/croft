// The one way to write a time, without React, so that Node runs it in the tests. The table is in docs/text.md.
// The words of the formats stand here and not in texts.tsx, because Node cannot load that file.
import { ownZone, sameClock, wallOf, type Wall } from './time'

export type Lang = 'pl' | 'en'

/** A moment, as the app has it. A bare `Date` is the usual one. With more about it: `zone` is the zone whose clock it
 *  is meant by, such as "America/New_York", `day` says that only the day counts, such as a due date, and `tone` draws
 *  it as a state, such as a time that has passed. */
export type Moment = Date | ({ at: Date; tone?: 'ok' | 'warn' | 'bad' | 'off' } & ({ zone?: string; day?: false } | { day: true; zone?: never }))

export const isMoment = (value: unknown): value is Moment => value instanceof Date || (!!value && typeof value === 'object' && (value as { at?: unknown }).at instanceof Date)
export const partsOf = (moment: Moment) => (moment instanceof Date ? { at: moment, zone: undefined, day: false, tone: undefined } : { zone: undefined, day: false, tone: undefined, ...moment })

const WORDS = {
  pl: { now: 'teraz', ago: (n: string) => `${n}\u00a0min temu`, ahead: (n: string) => `za ${n}\u00a0min`, today: 'dziś', yesterday: 'wczoraj', tomorrow: 'jutro', yours: 'Twojego czasu' },
  en: { now: 'now', ago: (n: string) => `${n}\u00a0min ago`, ahead: (n: string) => `in ${n}\u00a0min`, today: 'today', yesterday: 'yesterday', tomorrow: 'tomorrow', yours: 'your time' },
}

const two = (n: number) => String(n).padStart(2, '0')
export const clockText = (hour: number, minute: number) => `${two(hour)}:${two(minute)}`

/** As the date fields write and read it. */
export const writeDate = (d: Date, lang: Lang) => (lang === 'pl' ? `${two(d.getDate())}.${two(d.getMonth() + 1)}.${d.getFullYear()}` : `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`)

const kept = new Map<string, Intl.DateTimeFormat>()
function dateFormat(lang: Lang, options: Intl.DateTimeFormatOptions) {
  const key = `${lang} ${JSON.stringify(options)}`
  let format = kept.get(key)
  // British English, so that a day stands before its month, as in Polish.
  if (!format) kept.set(key, (format = new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : lang, options)))
  return format
}
/** A day of a wall clock, written by `Intl` in UTC so that the zone of the machine cannot move it. */
const wallDate = (lang: Lang, wall: Wall, options: Intl.DateTimeFormatOptions) => dateFormat(lang, { ...options, timeZone: 'UTC' }).format(Date.UTC(wall.year, wall.month, wall.day, 12))

export const monthAndYear = (d: Date, lang: Lang) => dateFormat(lang, { month: 'long', year: 'numeric' }).format(d)
export const monthName = (d: Date, lang: Lang) => dateFormat(lang, { month: 'short' }).format(d)
export const weekdayName = (d: Date, lang: Lang, width: 'short' | 'long' = 'short') => dateFormat(lang, { weekday: width }).format(d)
/** "wtorek, 22 grudnia 2026" */
export const longDate = (d: Date, lang: Lang) => dateFormat(lang, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(d)

export function zoneName(at: Date, zone: string, lang: Lang, style: 'long' | 'longGeneric' | 'shortGeneric' | 'shortOffset') {
  return dateFormat(lang, { timeZone: zone, timeZoneName: style }).formatToParts(at).find((p) => p.type === 'timeZoneName')!.value
}

/** Days of the calendar from the day of `now` to the day of `at`. A day with a change of the clock is one day too. */
const daysBetween = (at: Wall, now: Wall) => (Date.UTC(at.year, at.month, at.day) - Date.UTC(now.year, now.month, now.day)) / 86_400_000

/** "18.12" in this year and "28.10.2025" in another one. In English "18 Dec" and "28 Oct 2025". */
function shortDate(wall: Wall, now: Wall, lang: Lang) {
  const year = wall.year !== now.year
  if (lang === 'pl') return `${two(wall.day)}.${two(wall.month + 1)}${year ? `.${wall.year}` : ''}`
  return wallDate(lang, wall, { day: 'numeric', month: 'short', ...(year && { year: 'numeric' }) })
}

export type TimeOptions = {
  now: Date
  lang: Lang
  /** The zone of the person. Only the tests give it. */
  own?: string
}

/** The zone whose clock the moment is shown by, and its name when that clock is not the person's own. */
function shownIn(moment: Moment, own: string) {
  const { at, zone } = partsOf(moment)
  return zone && !sameClock(zone, own, wallOf(at, zone).year) ? { zone, foreign: true } : { zone: own, foreign: false }
}

/** The day and the hour, never "5 min ago": "dziś, 14:05", "wczoraj, 14:05", "jutro, 22:00", then the date. A date to
 *  come keeps its hour, because a person plans by it. For a sentence, which is not drawn again as time goes by. */
export function whenText(moment: Moment, { now, lang, own = ownZone() }: TimeOptions): string {
  const { at, day } = partsOf(moment)
  const { zone, foreign } = shownIn(moment, own)
  const [wall, today] = [wallOf(at, zone), wallOf(now, zone)]
  const days = daysBetween(wall, today)
  const t = WORDS[lang]
  const named = days === 0 ? t.today : days === -1 ? t.yesterday : days === 1 ? t.tomorrow : undefined
  if (day) return named ?? shortDate(wall, today, lang)
  const hour = clockText(wall.hour, wall.minute)
  // The day does not leave its hour, as a number does not leave its unit.
  const text = named ? `${named},\u00a0${hour}` : days < 0 ? shortDate(wall, today, lang) : `${shortDate(wall, today, lang)},\u00a0${hour}`
  return foreign ? `${text} (${zoneName(at, zone, lang, lang === 'pl' ? 'shortGeneric' : 'longGeneric')})` : text
}

/** A time as it stands in a list: up to an hour from now as minutes, further as in `whenText`. Under a minute is "now"
 *  to both sides, so that a server a little ahead of the browser does not make a thing that happened look planned.
 *  Minutes are whole ones, rounded down. */
export function timeText(moment: Moment, options: TimeOptions): string {
  const { at, day } = partsOf(moment)
  const passed = options.now.getTime() - at.getTime()
  const minutes = Math.floor(Math.abs(passed) / 60_000)
  if (day || minutes >= 60) return whenText(moment, options)
  const t = WORDS[options.lang]
  return minutes < 1 ? t.now : passed > 0 ? t.ago(String(minutes)) : t.ahead(String(minutes))
}

/** The whole of it, for the tip: "wtorek, 22 grudnia 2026, 09:55", by the person's own clock. For a moment of another
 *  zone it says so, because the list beside it shows the other clock. */
export function fullText(moment: Moment, { lang, own = ownZone() }: TimeOptions): string {
  const { at, day } = partsOf(moment)
  const wall = wallOf(at, own)
  const date = wallDate(lang, wall, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  if (day) return date
  const text = `${date}, ${clockText(wall.hour, wall.minute)}`
  return shownIn(moment, own).foreign ? `${text} ${WORDS[lang].yours}` : text
}

/** For the `dateTime` of a `<time>`. */
export function isoText(moment: Moment) {
  const { at, day } = partsOf(moment)
  return day ? `${at.getFullYear()}-${two(at.getMonth() + 1)}-${two(at.getDate())}` : at.toISOString()
}

/** The formats in one language. In a component use `useFormat`, which knows the language and the clock of the panel.
 *  This one is for text made outside of React, such as a constant. */
export function formats(lang: Lang, now: () => Date = () => new Date()) {
  const options = () => ({ now: now(), lang })
  return {
    /** "dziś, 14:05", "wczoraj, 14:05", "18.12": for a sentence. It does not say "5 min ago", because a sentence is
     *  not drawn again as time goes by. Where the library takes a `Moment`, give the moment itself. */
    when: (moment: Moment) => whenText(moment, options()),
    /** "dziś", "wczoraj", "18.12" */
    day: (d: Date) => whenText({ at: d, day: true }, options()),
    /** "14:05" */
    clock: (d: Date) => clockText(d.getHours(), d.getMinutes()),
    /** "18.12.2026", in English "2026-12-18": as in a date field. */
    date: (d: Date) => writeDate(d, lang),
    /** "18.12.2026 14:05", for a file such as a spreadsheet, where a time has to be whole. */
    stamp: (d: Date) => `${writeDate(d, lang)} ${clockText(d.getHours(), d.getMinutes())}`,
    /** "wtorek, 22 grudnia 2026" */
    longDate: (d: Date) => longDate(d, lang),
    /** "gru" */
    month: (d: Date) => monthName(d, lang),
    /** "wt." */
    weekday: (d: Date) => weekdayName(d, lang),
  }
}
