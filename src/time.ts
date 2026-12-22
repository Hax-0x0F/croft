// Hours and time zones, without React, so that Node runs them in the tests.

/** An hour of the clock as typed: "9", "930", "0930" or "9:30". Returns it as "09:30". */
export function readTime(text: string): string | undefined {
  const match = /^\s*(\d{1,2})(?:[:.]?([0-5]\d))?\s*$/.exec(text)
  if (!match || Number(match[1]) > 23) return undefined
  return `${match[1].padStart(2, '0')}:${match[2] ?? '00'}`
}

/** What a clock and a calendar on the wall show. `month` begins with 0, as in `Date`. */
export type Wall = { year: number; month: number; day: number; hour: number; minute: number }

export const ownZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone

const formats = new Map<string, Intl.DateTimeFormat>()
function formatIn(zone: string) {
  let format = formats.get(zone)
  if (!format) formats.set(zone, (format = new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' })))
  return format
}
export function wallOf(at: Date, zone: string): Wall {
  const part = Object.fromEntries(formatIn(zone).formatToParts(at).map((p) => [p.type, Number(p.value)]))
  return { year: part.year, month: part.month - 1, day: part.day, hour: part.hour, minute: part.minute }
}
const asUtc = (w: Wall) => Date.UTC(w.year, w.month, w.day, w.hour, w.minute)
/** How far the wall of the zone is ahead of UTC at this moment, in milliseconds. */
const offset = (at: number, zone: string) => asUtc(wallOf(new Date(at), zone)) - Math.floor(at / 60_000) * 60_000

/** The moments at which the wall of the zone shows this: none when the clocks jump over it, two when they are turned
 *  back over it, the earlier one first. */
export function moments(wall: Wall, zone: string): Date[] {
  const guess = asUtc(wall)
  // The offsets on both sides of a change, if one is near.
  const offsets = new Set([offset(guess - 86_400_000, zone), offset(guess + 86_400_000, zone)])
  return [...offsets].map((o) => guess - o).filter((at) => asUtc(wallOf(new Date(at), zone)) === guess).toSorted((a, b) => a - b).map((at) => new Date(at))
}

/** Whether both zones show the same hours all year, so that naming one of them would tell the person nothing. */
export function sameClock(zone: string, own: string, year: number): boolean {
  return [Date.UTC(year, 0, 15), Date.UTC(year, 6, 15)].every((at) => offset(at, zone) === offset(at, own))
}
