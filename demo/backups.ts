// Made-up devices, backups and files of the backup demo.
import type { Tone } from '../src'
import { at, daysTo, HOURS, NOW } from './shared'

export type Repeat = 'daily' | 'work' | 'weekly' | 'off'
export const REPEAT = [{ value: 'daily', label: 'Codziennie' }, { value: 'work', label: 'W dni robocze' }, { value: 'weekly', label: 'W niedziele' }, { value: 'off', label: 'Wcale' }] as const
export type Keep = '30' | '90' | '365'
export const KEEP = [{ value: '30', label: '30 dni' }, { value: '90', label: '90 dni' }, { value: '365', label: 'Rok' }] as const
export type Device = { id: string; name: string; address: string; size: number; repeat: Repeat; hour: string; keep: Keep; encrypt: boolean
  /** How many keys the device has had. Each new one replaces the one before. */
  key?: number }
export const DEVICES: readonly Device[] = [
  { id: 'laptop', name: 'Laptop Ani', size: 184, address: '192.0.2.14', repeat: 'work', hour: '8', keep: '90', encrypt: true },
  { id: 'desktop', name: 'Komputer w biurze', size: 412, address: '192.0.2.20', repeat: 'daily', hour: '22', keep: '90', encrypt: true },
  { id: 'server', name: 'Serwer zdjęć', size: 1130, address: '192.0.2.31', repeat: 'daily', hour: '9', keep: '365', encrypt: false },
  { id: 'phone', name: 'Telefon Łukasza', size: 58, address: '192.0.2.38', repeat: 'daily', hour: '2', keep: '30', encrypt: true },
  { id: 'tablet', name: 'Tablet', size: 0, address: '192.0.2.45', repeat: 'off', hour: '22', keep: '30', encrypt: true },
]
export const DISK = 4000
/** The key with which the program on a device signs in to the server. Plainly made up. */
export const keyOf = (d: Device) => `przyklad-to-nie-jest-klucz-${d.id}-${d.key ?? 1}`
export const gb = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1).replace('.0', '').replace('.', ',')} TB` : `${Math.round(n)} GB`)

export type State = 'done' | 'late' | 'failed'
export const STATES: Record<State, { label: string; tone: Tone; rank: number }> = {
  failed: { label: 'Nieudana', tone: 'bad', rank: 2 }, late: { label: 'Spóźniona', tone: 'warn', rank: 1 }, done: { label: 'Gotowa', tone: 'ok', rank: 0 },
}
/** `size` is what this copy added to the disk. */
export type Copy = { id: string; device: string; state: State; size: number; at: Date; kept: boolean; note?: string }
/** Two weeks, oldest first. The computer in the office has had no connection for eight days. */
const MADE = Array.from({ length: 15 }, (_, i) => i - 14).flatMap((days) => DEVICES.filter((d) => d.repeat !== 'off').toSorted((a, b) => Number(a.hour) - Number(b.hour)).flatMap((d, n) => {
  const start = at(days, Number(d.hour), d.id === 'laptop' ? 12 : 0)
  if (start > NOW || (d.repeat === 'work' && [0, 6].includes(start.getDay())) || (d.id === 'server' && days === 0)) return []
  const state: State = d.id === 'desktop' && days >= -8 ? 'failed' : d.id === 'phone' && days % 5 === -3 ? 'late' : 'done'
  return [{ device: d.id, state, size: state === 'failed' ? 0 : 1 + ((days * -7 + n * 5) % 19), at: state === 'late' ? at(days, Number(d.hour) + 5, 20) : start, kept: d.id === 'server' && days === -9 }]
}))
export const COPIES: readonly Copy[] = MADE.map((c, i) => ({ ...c, id: `K-${131 + i - MADE.length}` })).toReversed()

/** What people changed in a device. The copies are a list of their own. */
export type Change = { device: string; at: Date; who: string; text: string }
export const YOU = 'Anna Lis'
export const CHANGES: readonly Change[] = [
  { device: 'laptop', at: at(-1, 19, 40), who: YOU, text: 'Godzina zmieniona z 22:00 na 08:00' }, { device: 'laptop', at: at(-41, 12, 5), who: 'Łukasz Lis', text: 'Dodane urządzenie' },
  { device: 'desktop', at: at(-60, 9, 30), who: YOU, text: 'Szyfrowanie włączone' }, { device: 'desktop', at: at(-60, 9, 12), who: YOU, text: 'Dodane urządzenie' },
  { device: 'server', at: at(-9, 9, 30), who: 'Łukasz Lis', text: 'Kopie trzymane przez rok, wcześniej 90 dni' }, { device: 'server', at: at(-200, 18, 0), who: 'Łukasz Lis', text: 'Dodane urządzenie' },
  { device: 'phone', at: at(-35, 20, 15), who: 'Łukasz Lis', text: 'Dodane urządzenie' }, { device: 'tablet', at: at(-20, 10, 0), who: YOU, text: 'Kopie wyłączone' }, { device: 'tablet', at: at(-20, 9, 50), who: YOU, text: 'Dodane urządzenie' },
]

export const lastGood = (copies: readonly Copy[], device: string) => copies.find((c) => c.device === device && c.state !== 'failed')?.at
const FRESH = 3
export const isFresh = (copies: readonly Copy[], device: string) => { const last = lastGood(copies, device); return !!last && daysTo(last) >= -FRESH }
/** Also while a new copy is being made: until it is ready, there is none. */
export const isLate = (d: Device, copies: readonly Copy[]) => d.repeat !== 'off' && !isFresh(copies, d.id)
/** `running` holds the share of each copy that is being made now. */
export function stateOf(d: Device, copies: readonly Copy[], running: Readonly<Record<string, number>>): { tone: Tone; label: string } {
  if (running[d.id] !== undefined) return { tone: 'busy', label: 'Kopiowanie' }
  if (d.repeat === 'off') return { tone: 'off', label: 'Wyłączona' }
  return isFresh(copies, d.id) ? { tone: 'ok', label: 'Aktualna' } : { tone: 'warn', label: 'Zaległa' }
}
export const planOf = (d: Device) => (d.repeat === 'off' ? 'Wyłączony' : `${REPEAT.find((r) => r.value === d.repeat)!.label}, ${HOURS[Number(d.hour)].label}`)
export function nextCopy(d: Device): Date | undefined {
  const days = { daily: [0, 1, 2, 3, 4, 5, 6], work: [1, 2, 3, 4, 5], weekly: [0], off: [] as number[] }[d.repeat]
  return Array.from({ length: 8 }, (_, i) => at(i, Number(d.hour))).find((x) => x > NOW && days.includes(x.getDay()))
}

/** The end of each month, in GB. */
export const USED = [['sty.', 610], ['lut.', 700], ['mar.', 790], ['kwi.', 930], ['maj', 980], ['cze.', 1090], ['lip.', 1310], ['sie.', 1420], ['wrz.', 1480], ['paź.', 1590], ['lis.', 1700], ['gru.', 1784]]
  .map(([label, value]) => ({ label: String(label), value: Number(value) }))

export type Entry = { name: string; changed: Date; size: number; items?: readonly Entry[] }
const file = (name: string, days: number, hour: number, size: number): Entry => ({ name, changed: at(days, hour, (hour * 7) % 60), size })
const folder = (name: string, items: readonly Entry[]): Entry => ({ name, items, size: items.reduce((s, e) => s + e.size, 0), changed: items.map((e) => e.changed).toSorted((a, b) => b.getTime() - a.getTime())[0] })
/** The same in every copy, sizes in MB. */
export const FILES = folder('Pliki', [
  folder('Dokumenty', [
    folder('Rachunki', [file('Prąd, listopad.pdf', -19, 18, 0.4), file('Internet, grudzień.pdf', -6, 9, 0.2), file('Woda, 3. kwartał.pdf', -52, 12, 0.3)]),
    folder('Umowy', [file('Najem biura.pdf', -210, 11, 2.1), file('Ubezpieczenie 2027.pdf', -12, 15, 1.4)]),
    file('Budżet domowy.xlsx', -2, 21, 0.9), file('CV Ania.docx', -88, 20, 0.3), file('Lista gości.docx', -1, 19, 0.1), file('Przepis na sernik.txt', -34, 17, 0.1),
  ]),
  folder('Zdjęcia', [
    folder('Góry, sierpień', Array.from({ length: 14 }, (_, i) => file(`IMG_${4210 + i * 3}.jpg`, -128, 9 + (i % 9), 3 + ((i * 7) % 5)))),
    folder('Urodziny Tosi', Array.from({ length: 9 }, (_, i) => file(`IMG_${5102 + i}.jpg`, -17, 15 + (i % 4), 4 + ((i * 5) % 3)))),
    file('Okładka kalendarza.psd', -9, 22, 184),
  ]),
  folder('Pulpit', [file('notatki.txt', -1, 8, 0.1), file('zrzut ekranu.png', -3, 13, 1.8)]),
])
/** Follows names from the address. */
export function find(path: readonly string[]): Entry | undefined {
  let here: Entry | undefined = FILES
  for (const name of path) here = here?.items?.find((e) => e.name === name)
  return here
}
export const mb = (n: number) => (n < 1 ? `${Math.round(n * 1000)} KB` : `${n.toFixed(1).replace('.', ',')} MB`)
