import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'

const EASE = 'cubic-bezier(0.2, 0.8, 0.2, 1)'
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** A short tint when a value changes by itself, so that a change is noticed. Never on the first drawing, and not for a
 *  value that keeps running, such as progress. */
export function useNoticed(ref: RefObject<HTMLElement | null>, value: string, running: boolean) {
  const last = useRef(value)
  useEffect(() => {
    if (last.current === value) return
    last.current = value
    if (!running && !still()) ref.current?.animate([{ boxShadow: '0 0 0 6px var(--accent-soft)', backgroundColor: 'var(--accent-soft)' }, { boxShadow: '0 0 0 6px transparent' }], { duration: 900, easing: 'ease-out' })
  }, [ref, value, running])
}

const FEW = 5
/** When a few rows leave or come, the others move to their new place and the new ones light up. A filter that
 *  changes the whole list changes it at once. */
export function useSettlingRows(body: RefObject<HTMLElement | null>, keys: readonly string[]) {
  const before = useRef<Map<string, number>>(undefined)
  const signature = keys.join('\n')
  useLayoutEffect(() => {
    const rows = [...(body.current?.children ?? [])] as HTMLElement[]
    const names = signature.split('\n')
    if (rows.length !== names.length) { before.current = undefined; return }
    const old = before.current
    const now = new Map(names.map((key, i) => [key, rows[i].offsetTop]))
    before.current = now
    if (!old || still()) return
    const came = names.filter((k) => !old.has(k)).length
    const left = [...old.keys()].filter((k) => !now.has(k)).length
    if (came + left === 0 || came > FEW || left > FEW) return
    rows.forEach((row, i) => {
      const from = old.get(names[i])
      if (from === undefined) row.animate([{ backgroundColor: 'var(--accent-soft)' }, {}], { duration: 1200, easing: 'ease-out' })
      else if (from !== row.offsetTop) row.animate([{ transform: `translateY(${from - row.offsetTop}px)` }, { transform: 'none' }], { duration: 220, easing: EASE })
    })
  }, [body, signature])
}

export type Place = { x: number; y: number; w: number; h: number }
/** Where the current item of a menu is, for the mark that slides to it. */
export function useCurrentPlace(menu: RefObject<HTMLElement | null>, current: string) {
  const [place, setPlace] = useState<Place>()
  useLayoutEffect(() => {
    const el = menu.current
    if (!el) return
    const measure = () => {
      const item = el.querySelector<HTMLElement>('[aria-current]')
      setPlace(item ? { x: item.offsetLeft, y: item.offsetTop, w: item.offsetWidth, h: item.offsetHeight } : undefined)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [menu, current])
  return place
}

function bringIn(menu: HTMLElement | null, moving: boolean) {
  const item = menu?.querySelector<HTMLElement>('[aria-current]')
  if (!menu || !item) return
  const [room, at] = [menu.getBoundingClientRect(), item.getBoundingClientRect()]
  const by = at.left < room.left ? at.left - room.left : at.right > room.right ? at.right - room.right : 0
  // Not `scrollIntoView`, which also moves the page.
  if (by) menu.scrollBy({ left: by, behavior: moving ? 'smooth' : 'instant' })
}
/** A menu that scrolls sideways, as the one at the bottom of a phone can, shows its current item: on load and on each
 *  new screen it is wholly in view. A menu that the person has scrolled stays there until the screen changes. */
export function useCurrentInView(menu: RefObject<HTMLElement | null>, current: string) {
  const shown = useRef<string>(undefined)
  // Looked at after every drawing, because two screens can share their current item.
  useLayoutEffect(() => {
    const screen = `${current} ${location.href}`
    if (shown.current === screen) return
    bringIn(menu.current, shown.current !== undefined && !still())
    shown.current = screen
  })
  // A phone that is turned, or a window that becomes as narrow as one.
  useLayoutEffect(() => {
    const observer = new ResizeObserver(() => bringIn(menu.current, false))
    observer.observe(menu.current!)
    return () => observer.disconnect()
  }, [menu])
}
