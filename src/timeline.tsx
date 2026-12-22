import { Glyph } from './content'
import type { Tone } from './types'

/** `when` is written by the app, as everywhere else. `tone` is required, and `off` is for what is neither good nor bad. */
export type Happened = { text: string; when: string; who?: string; tone: Exclude<Tone, 'busy'> }

/** What happened to one thing and who did it, newest first. Marks on a line show the order and where the trouble was. */
export function Timeline({ items }: { items: readonly Happened[] }) {
  return (
    <ol className="croft-timeline" role="list">
      {items.map((e, i) => <li key={i} data-tone={e.tone}><Glyph tone={e.tone} /><span>{e.text}{e.who && <small>{e.who}</small>}</span><time>{e.when}</time></li>)}
    </ol>
  )
}
