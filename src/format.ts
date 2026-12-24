// The one way to write times, numbers, sizes, durations and counts, without React, so that Node runs it in the tests.
// The tables are in docs/text.md.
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
  /** An earlier day keeps its hour too, as in a step of a `Timeline`. */
  keepHour?: boolean
  /** The zone of the person. Only the tests give it. */
  own?: string
}

/** The zone whose clock the moment is shown by, and its name when that clock is not the person's own. */
function shownIn(moment: Moment, own: string) {
  const { at, zone } = partsOf(moment)
  return zone && !sameClock(zone, own, wallOf(at, zone).year) ? { zone, foreign: true } : { zone: own, foreign: false }
}

/** The day and the hour, never "5 min ago": "dziś, 14:05", "wczoraj, 14:05", "jutro, 22:00", then the date. A date to
 *  come keeps its hour, because a person plans by it, and a past one only with `keepHour`. For a sentence, which is not drawn again as time goes by. */
export function whenText(moment: Moment, { now, lang, keepHour, own = ownZone() }: TimeOptions): string {
  const { at, day } = partsOf(moment)
  const { zone, foreign } = shownIn(moment, own)
  const [wall, today] = [wallOf(at, zone), wallOf(now, zone)]
  const days = daysBetween(wall, today)
  const t = WORDS[lang]
  const named = days === 0 ? t.today : days === -1 ? t.yesterday : days === 1 ? t.tomorrow : undefined
  if (day) return named ?? shortDate(wall, today, lang)
  const hour = clockText(wall.hour, wall.minute)
  // The day does not leave its hour, as a number does not leave its unit.
  const text = named ? `${named},\u00a0${hour}` : days < 0 && !keepHour ? shortDate(wall, today, lang) : `${shortDate(wall, today, lang)},\u00a0${hour}`
  return foreign ? `${text} (${zoneName(at, zone, lang, lang === 'pl' ? 'shortGeneric' : 'longGeneric')})` : text
}

/** A time after a word that says since when, as in "od 09:42": today is the hour alone, and another day is as in
 *  `whenText`. */
export function sinceText(moment: Moment, options: TimeOptions): string {
  const text = whenText(moment, options)
  const today = `${WORDS[options.lang].today},\u00a0`
  return text.startsWith(today) ? text.slice(today.length) : text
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

const numbers = new Map<string, Intl.NumberFormat>()
function numberFormat(lang: Lang, options: Intl.NumberFormatOptions) {
  const key = `${lang} ${JSON.stringify(options)}`
  let format = numbers.get(key)
  if (!format) numbers.set(key, (format = new Intl.NumberFormat(lang === 'en' ? 'en-GB' : lang, options)))
  return format
}
/** A number and its unit, which never part at the end of a line. In Polish a decimal comma and a space for thousands
 *  from 10 000, as `Intl` writes it. */
export function numberText(n: number, lang: Lang, unit?: string, decimals = 3) {
  const text = numberFormat(lang, { maximumFractionDigits: decimals }).format(n)
  return unit ? `${text}\u00a0${unit}` : text
}
/** As a person types it into a field and reads it there. In English without commas between thousands, which would be
 *  read back as the mark of the decimals. */
export const typedNumber = (n: number, lang: Lang) => numberFormat(lang, { maximumFractionDigits: 10, ...(lang === 'en' && { useGrouping: false }) }).format(n)

export const percentText = (percent: number, lang: Lang, decimals = 0) => `${numberText(percent, lang, undefined, decimals)}${lang === 'pl' ? '\u00a0' : ''}%`

/** Powers of 1000, as the names say (SI), as disks, networks, macOS and phones count. Powers of 1024 have other names,
 *  "KiB" and "MiB", which people do not know. */
const SIZES = ['B', 'kB', 'MB', 'GB', 'TB', 'PB']
/** A size of so many bytes with one decimal place at most. `up` rounds up, so that a size just over a limit is not said
 *  to be the limit. */
export function sizeText(bytes: number, lang: Lang, up = false) {
  const round = up ? Math.ceil : Math.round
  let at = 0
  // By the rounded number, so that 999 999 bytes are "1 MB" and not "1000 kB".
  const shown = () => (at === 0 ? round(bytes) : round((bytes / 1000 ** at) * 10) / 10)
  while (at < SIZES.length - 1 && Math.abs(shown()) >= 1000) at++
  return numberText(shown(), lang, SIZES[at], 1)
}

/** How long something takes or took, in the two largest units, rounded to the smaller one: "12,3 s", "6 min",
 *  "1 godz. 30 min", "2 dni 3 godz.". Only under a minute it has a decimal place. */
export function durationText(seconds: number, lang: Lang) {
  const tenths = Math.round(seconds * 10) / 10
  if (tenths < 60) return numberText(tenths, lang, 's', 1)
  const [step, large, small] = seconds < 3600 - 0.5 ? [1, 60, 's'] as const : seconds < 86_400 - 30 ? [60, 3600, 'min'] as const : [3600, 86_400, 'h'] as const
  const whole = Math.round(seconds / step) * step
  const [first, rest] = [Math.floor(whole / large), Math.round((whole % large) / step)]
  const unit = (n: number, of: 'd' | 'h' | 'min' | 's') => numberText(n, lang, of === 'h' ? (lang === 'pl' ? 'godz.' : 'h') : of === 'd' ? (lang === 'pl' ? (n === 1 ? 'dzień' : 'dni') : n === 1 ? 'day' : 'days') : of)
  const head = unit(first, large === 60 ? 'min' : large === 3600 ? 'h' : 'd')
  return rest ? `${head} ${unit(rest, small)}` : head
}

/** An amount of money, without the zeros of a whole one: "22,50 zł", "12 500 zł". `currency` is its code, such as
 *  "PLN". */
export const moneyText = (amount: number, currency: string, lang: Lang) => numberFormat(lang, { style: 'currency', currency, trailingZeroDisplay: 'stripIfInteger' }).format(amount)

/** The forms of a noun after a number, for each language that the app speaks. Polish has four: 1 `plik`, 2 `pliki`,
 *  5 `plików`, 1,5 `pliku`. */
export type Forms = {
  pl?: { one: string; few: string; many: string; other: string }
  en?: { one: string; other: string }
} & ({ pl: object } | { en: object })

const rules = new Map<Lang, Intl.PluralRules>()
/** The form of the noun that goes after this number, without the number. */
export function pluralWord(n: number, forms: Forms, lang: Lang): string {
  const own: Partial<Record<Intl.LDMLPluralRule, string>> | undefined = forms[lang]
  if (!own) throw new Error(`The forms ${JSON.stringify(forms)} have none for the language "${lang}".`)
  let rule = rules.get(lang)
  if (!rule) rules.set(lang, (rule = new Intl.PluralRules(lang)))
  return own[rule.select(n)]!
}
/** "22 pliki" */
export const countText = (n: number, forms: Forms, lang: Lang) => numberText(n, lang, pluralWord(n, forms, lang))

/** The formats in one language. In a component use `useFormat`, which knows the language and the clock of the panel.
 *  This one is for text made outside of React, such as a constant. @beta */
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
    /** "12 480", and with a unit "43,5 m²". `decimals`: at most so many places, 3 without it. */
    number: (n: number, unit?: string, decimals?: number) => numberText(n, lang, unit, decimals),
    /** "84 %" for 84. */
    percent: (percent: number, decimals?: number) => percentText(percent, lang, decimals),
    /** "1,1 TB" for so many bytes. */
    size: (bytes: number) => sizeText(bytes, lang),
    /** "1 godz. 30 min" for so many seconds. */
    duration: (seconds: number) => durationText(seconds, lang),
    /** "22,50 zł" */
    money: (amount: number, currency: string) => moneyText(amount, currency, lang),
    /** "22 pliki" */
    count: (n: number, forms: Forms) => countText(n, forms, lang),
    /** "pliki", for a number that stands apart from its noun. */
    plural: (n: number, forms: Forms) => pluralWord(n, forms, lang),
  }
}
