import { createContext, useContext, useEffect, useRef, useSyncExternalStore } from 'react'

export const AppName = createContext('')
/** Closes the help that lies in the place of the details. For a press that asks for the details. */
export const GiveWay = createContext(() => {})
/** The element of the Shell, for a column that belongs to the whole window and not to the page that opens it. */
export const Frame = createContext<HTMLElement | null>(null)
export const useMedia = (query: string) => useSyncExternalStore(
  (changed) => { const m = matchMedia(query); m.addEventListener('change', changed); return () => m.removeEventListener('change', changed) },
  () => matchMedia(query).matches,
)
/** Where the menu lies at the bottom. The same width as in croft.css. */
export const usePhone = () => useMedia('(width < 720px)')
// Set by Shell when the person follows a link. The first screen does not take the focus.
let moved = false
export const markMoved = () => { moved = true }

/** Names the browser tab and puts the focus on the new screen's title (WCAG 2.4.2, 2.4.3). */
export function useScreen(title: string) {
  const name = useContext(AppName)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { document.title = name ? `${title} – ${name}` : title }, [title, name])
  useEffect(() => {
    if (!moved) return
    moved = false
    heading.current?.focus({ preventScroll: true })
  }, [title])
  return heading
}
