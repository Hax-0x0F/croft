import { CellValue, Glyph } from './content'
import type { Moment } from './format'
import type { Tone } from './types'

/** `when` is the moment, which the library writes. `tone` is required, and `off` is for what is neither good nor bad. */
export type Happened = { text: string; when: Moment; who?: string; tone: Exclude<Tone, 'busy'> }

/** What happened to one thing and who did it, newest first. Marks on a line show the order and where the trouble was.
 *  Each step has its hour, however old, so that the steps of one day can be told apart. @beta */
export function Timeline({ items }: { items: readonly Happened[] }) {
  return (
    <ol className="croft-timeline" role="list">
      {items.map((e, i) => <li key={i} data-tone={e.tone}><Glyph tone={e.tone} /><span>{e.text}{e.who && <small>{e.who}</small>}</span><span className="croft-timeline-when"><CellValue value={e.when} keepHour /></span></li>)}
    </ol>
  )
}
