import { createContext, useContext, useEffect, useRef } from 'react'

export const AppName = createContext('')
/** Closes the help that lies in the place of the details. For a press that asks for the details. */
export const GiveWay = createContext(() => {})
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
