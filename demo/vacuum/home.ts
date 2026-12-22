// A made-up flat, in centimetres, and the way a robot takes through it.
import type { Point } from '../../src'

export type Room = { id: string; name: string; points: readonly Point[]; labelAt: Point; outside: Point; inside: Point; boxes: readonly (readonly [number, number, number, number])[] }
export const SIZE = { width: 1000, height: 720 }
export const ROOMS: Room[] = [
  { id: 'salon', name: 'Salon', points: [[0, 0], [520, 0], [520, 400], [0, 400]], labelAt: [260, 200], outside: [580, 325], inside: [485, 325], boxes: [[0, 0, 520, 400]] },
  { id: 'kuchnia', name: 'Kuchnia', points: [[520, 0], [1000, 0], [1000, 260], [520, 260]], labelAt: [760, 130], outside: [780, 310], inside: [780, 225], boxes: [[520, 0, 1000, 260]] },
  { id: 'korytarz', name: 'Korytarz', points: [[520, 260], [1000, 260], [1000, 360], [640, 360], [640, 720], [520, 720]], labelAt: [780, 310], outside: [780, 310], inside: [780, 310], boxes: [[640, 260, 1000, 360], [520, 260, 640, 720]] },
  { id: 'sypialnia', name: 'Sypialnia', points: [[0, 400], [520, 400], [520, 720], [0, 720]], labelAt: [260, 560], outside: [580, 555], inside: [485, 555], boxes: [[0, 400, 520, 720]] },
  { id: 'lazienka', name: 'Łazienka', points: [[640, 360], [820, 360], [820, 720], [640, 720]], labelAt: [730, 540], outside: [725, 310], inside: [725, 395], boxes: [[640, 360, 820, 720]] },
  { id: 'gabinet', name: 'Gabinet', points: [[820, 360], [1000, 360], [1000, 720], [820, 720]], labelAt: [910, 540], outside: [915, 310], inside: [915, 395], boxes: [[820, 360, 1000, 720]] },
]
export const OUTER: readonly Point[] = [[0, 0], [1000, 0], [1000, 720], [0, 720]]
export const WALLS: readonly (readonly Point[])[] = [
  [[520, 0], [520, 290]], [[520, 360], [520, 520]], [[520, 590], [520, 720]], [[0, 400], [520, 400]], [[520, 260], [740, 260]], [[820, 260], [1000, 260]],
  [[640, 360], [690, 360]], [[760, 360], [880, 360]], [[950, 360], [1000, 360]], [[640, 360], [640, 720]], [[820, 360], [820, 720]],
]
export const DOCK: Point = [992, 310]
export const HOME: Point = [962, 310]
export const area = (r: Room) => r.boxes.reduce((s, [x0, y0, x1, y1]) => s + ((x1 - x0) * (y1 - y0)) / 10000, 0)

/** Along the L-shaped corridor, around its corner. */
const along = (a: Point, b: Point): Point[] => (a[0] === 580) === (b[0] === 580) ? [b] : [[580, 310], b]
export function route(rooms: readonly Room[]): Point[] {
  const out: Point[] = [HOME]
  for (const r of rooms) {
    out.push(...along(out[out.length - 1], r.outside), r.inside)
    for (const [x0, y0, x1, y1] of r.boxes) {
      let right = true
      for (let y = y0 + 32; y <= y1 - 30; y += 38) { out.push(...(right ? [[x0 + 32, y], [x1 - 32, y]] : [[x1 - 32, y], [x0 + 32, y]]) as Point[]); right = !right }
    }
    if (r.id === 'korytarz') out.push([580, 310])
    out.push(r.inside, r.outside)
  }
  return out
}
export const wayHome = (from: Point): Point[] => {
  const room = ROOMS.find((r) => r.id !== 'korytarz' && r.boxes.some(([x0, y0, x1, y1]) => from[0] > x0 && from[0] < x1 && from[1] > y0 && from[1] < y1))
  const start: Point[] = room ? [from, room.inside, room.outside] : [from, [from[0] < 640 ? 580 : from[0], from[0] < 640 ? from[1] : 310]]
  return [...start, ...along(start[start.length - 1], HOME)]
}
export const length = (points: readonly Point[]) => points.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - points[i][0], p[1] - points[i][1]), 0)
/** The part of a path up to a distance, and the direction at its end. */
export function upTo(points: readonly Point[], distance: number): { done: Point[]; heading: number } {
  const done: Point[] = [points[0]]
  let heading = 180
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]]
    const d = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (d === 0) continue
    heading = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI
    if (distance <= d) { done.push([a[0] + ((b[0] - a[0]) * distance) / d, a[1] + ((b[1] - a[1]) * distance) / d]); return { done, heading } }
    done.push(b)
    distance -= d
  }
  return { done, heading }
}
