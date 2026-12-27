import { createContext, useContext, useEffect, useLayoutEffect, useRef, useSyncExternalStore } from 'react'

export const AppName = createContext('')
/** Closes the help that lies in the place of the details. For a press that asks for the details. */
export const GiveWay = createContext(() => {})
/** The element of the Shell, for a column that belongs to the whole window and not to the page that opens it. */
export const Frame = createContext<HTMLElement | null>(null)
/** The one box at the bottom, for a row that belongs to the page. `undefined`: no `Shell`, so the row draws a box of its
 *  own. `null`: the box is not there yet. */
export const Tray = createContext<HTMLElement | null | undefined>(undefined)
// Set when the person says after the end of a session that they are somebody else. What was typed is not theirs to keep,
// so nothing asks before it goes, also when the app changes the address for real. It holds while the box is up.
let dropped = false
export const dropWork = (yes: boolean) => { dropped = yes }
export const workDropped = () => dropped
/** Internal: a row of the box leaves with the button that was pressed, and the focus must not fall out of the page. */
export function useLeft(onLeft: (() => void) | undefined) {
  const left = useRef(onLeft)
  useEffect(() => { left.current = onLeft })
  useEffect(() => () => { setTimeout(() => { if (document.activeElement === document.body) left.current?.() }) }, [])
}
export const useMedia = (query: string) => useSyncExternalStore(
  (changed) => { const m = matchMedia(query); m.addEventListener('change', changed); return () => m.removeEventListener('change', changed) },
  () => matchMedia(query).matches,
)
/** Where the menu lies at the bottom. The same width as in croft.css. */
export const usePhone = () => useMedia('(width < 720px)')
// Set by Shell when the person follows a link. For an app whose screens differ only after "?".
let moved = false
export const markMoved = () => { moved = true }

/** The part of the address that says which screen this is: the path, and a route after "#". What follows "?", in either
 *  of them, is the view of a screen: its filters, order, search and open entry. */
const screenPath = () => {
  const route = location.hash.split('?')[0]
  return location.pathname + (route === '#' || route === '#/' ? '' : route)
}
/** The screen that was drawn last. */
let seen: { path: string; heading: HTMLElement; title: string } | undefined
/** Where the person last was on the screen of each step of the history, by its mark. The browser puts the place back on
 *  Back before an app that routes with "#" has drawn the screen, so a shorter screen before it loses the place. */
const places = new Map<string, number>()
// A mark ends with the path that it was made for: a router may copy the whole state into the step of another screen.
const markOf = () => {
  const mark = (history.state as { croftScreen?: string } | null)?.croftScreen
  return mark?.split(' ')[1] === screenPath() ? mark : undefined
}
// Only while the address is the one of the screen on show: after Back it is another one, and the screen still the old.
const keepPlace = () => { const mark = markOf(); if (mark && seen?.path === screenPath()) places.set(mark, scrollY) }

/** Names the browser tab. A new screen starts at its top, with the focus on its title (WCAG 2.4.2, 2.4.3), and one
 *  reached with Back or Forward at the place where the person was. It is new when the path of the address has changed,
 *  and the heading or its words with it: a path that changes under the same title, such as one that names an open
 *  entry, is the same screen. */
export function useScreen(title: string) {
  const name = useContext(AppName)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { document.title = name ? `${title} – ${name}` : title }, [title, name])
  // After each drawing, because a router of the app says nothing when it changes the path. A layout effect, so that the
  // screen is not seen in the old place first, and so that a field which the screen focuses afterwards keeps the focus.
  useLayoutEffect(() => {
    const el = heading.current
    if (!el) return
    const path = screenPath()
    const changed = !seen || seen.heading !== el || seen.title !== title
    if (seen && seen.path !== path && !changed) return
    const fresh = !!seen && seen.path !== path
    const mark = markOf()
    seen = { path, heading: el, title }
    // A step that has a mark was seen before. Its place is unknown after a reload, and then the browser has its own.
    if (fresh) {
      const place = mark ? places.get(mark) : 0
      if (place !== undefined) scrollTo({ top: place, left: 0, behavior: 'instant' })
    }
    if (fresh || (moved && changed)) el.focus({ preventScroll: true })
    if (changed) moved = false
    // Safari refuses many writes in a few seconds. That step then starts at the top when the person comes back.
    if (!mark) try { history.replaceState({ ...(history.state as object | null), croftScreen: `${Math.random().toString(36).slice(2)} ${path}` }, '') } catch { /* see above */ }
    keepPlace()
    addEventListener('scroll', keepPlace, { passive: true })
  })
  return heading
}
