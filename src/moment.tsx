// A time on a screen: it moves on by itself and says the whole of it in a tip.
import { createContext, useContext, useSyncExternalStore } from 'react'
import { formats, fullText, isoText, partsOf, sinceText, timeText, type Moment } from './format'
import { LangContext } from './texts'
import { Tipped } from './tip'

/** The clock of the panel, which `CroftProvider now` sets. */
export const NowContext = createContext<() => Date>(() => new Date())
/** Internal: true inside a link or a button, where a time cannot be a button of its own. */
export const Still = createContext(false)

/** How often the times on the screen look at the clock, in milliseconds. */
const EVERY = 10_000
const watching = new Set<() => void>()
let timer: ReturnType<typeof setInterval> | undefined
const tick = () => { for (const changed of watching) changed() }
/** One timer for all times of the page. Each asks for its text, and only one whose text changed is drawn again. */
function watch(changed: () => void) {
  watching.add(changed)
  if (!timer) {
    timer = setInterval(tick, EVERY)
    // A tab in the background is slowed down, so it looks again when it comes back.
    document.addEventListener('visibilitychange', tick)
  }
  return () => {
    watching.delete(changed)
    if (watching.size) return
    clearInterval(timer)
    timer = undefined
    document.removeEventListener('visibilitychange', tick)
  }
}

/** Internal: a moment as a value. `since`: it follows a word that says since when, so it has no "5 min ago".
 *  `keepHour`: an earlier day has its hour too. */
export function Time({ value, since, keepHour }: { value: Moment; since?: boolean; keepHour?: boolean }) {
  const lang = useContext(LangContext)
  const now = useContext(NowContext)
  const still = useContext(Still)
  const read = () => (since ? sinceText : timeText)(value, { now: now(), lang, keepHour })
  const text = useSyncExternalStore(watch, read, read)
  const { tone } = partsOf(value)
  const shown = <time dateTime={isoText(value)}>{text}</time>
  const look = tone ? <span className="croft-status" data-tone={tone} data-form="word">{shown}</span> : shown
  if (still) return look
  // A press on the time shows its tip, and does not open the row that it stands in.
  return <Tipped text={fullText(value, { now: now(), lang })}><button type="button" className="croft-tipped croft-when" onClick={(e) => e.stopPropagation()}>{look}</button></Tipped>
}

/** The formats of the panel, for a sentence of the app: `const f = useFormat()`, then `f.when(copy.at)`. */
export function useFormat() {
  return formats(useContext(LangContext), useContext(NowContext))
}
