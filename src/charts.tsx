import { useContext, useState, type CSSProperties } from 'react'
import { numberText } from './format'
import { LangContext } from './texts'

export type Trend = { kind: 'trend'; caption: string; points: readonly { label: string; value: number }[] }
export type Share = { kind: 'share'; part: number; whole: number }
/** The number always comes first. A chart is added only for what a number cannot say: a part of a whole (`share`) or a
 *  change over time (`trend`). A plain count stays a plain count. */
export type Highlight = { label: string; value: string; tone?: 'warn' | 'bad'; href?: string; chart?: Share | Trend }

const ROUND = 2 * Math.PI * 24
function Ring({ part, whole }: Share) {
  const share = whole > 0 ? Math.min(1, Math.max(0, part / whole)) : 0
  return (
    <svg className="croft-ringchart" width="60" height="60" viewBox="0 0 60 60" aria-hidden="true">
      <circle cx="30" cy="30" r="24" /><circle cx="30" cy="30" r="24" style={{ '--full': ROUND, strokeDasharray: ROUND, strokeDashoffset: ROUND * (1 - share) } as CSSProperties} />
    </svg>
  )
}
/** One series, so no legend. Pointing at a bar puts its value in the caption. */
function Bars({ caption, points }: Trend) {
  const [at, setAt] = useState<number>()
  const lang = useContext(LangContext)
  const top = Math.max(1, ...points.map((p) => p.value))
  const shown = at === undefined ? undefined : points[at]
  const said = points.filter((p) => p.value > 0).map((p) => `${p.label}: ${numberText(p.value, lang)}`).join(', ')
  return (
    <div className="croft-trend">
      <div role="img" aria-label={`${caption}. ${said || '0'}`} data-many={points.length > 12 || undefined} onPointerLeave={() => setAt(undefined)}>
        {points.map((p, i) => <span key={p.label} data-on={i === at || undefined} data-zero={p.value === 0 || undefined} onPointerEnter={() => setAt(i)}><i style={{ '--i': i, height: `${(p.value / top) * 100}%` } as CSSProperties} /></span>)}
      </div>
      <p aria-hidden="true">{shown ? <>{shown.label}: <b>{numberText(shown.value, lang)}</b></> : caption}</p>
    </div>
  )
}

export type Highlights = readonly [Highlight] | readonly [Highlight, Highlight] | readonly [Highlight, Highlight, Highlight]
/** Internal: the numbers at the top of a `Page`. */
export function HighlightRow({ items }: { items: Highlights }) {
  return (
    <div className="croft-highlights" data-count={items.length}>
      {items.map((h) => {
        const body = (
          <>
            <div className="croft-figure"><strong>{h.value}</strong><span>{h.label}</span></div>
            {h.chart?.kind === 'share' && <Ring {...h.chart} />}
            {h.chart?.kind === 'trend' && <Bars {...h.chart} />}
          </>
        )
        const props = { className: 'croft-highlight', 'data-tone': h.tone, 'data-kind': h.chart?.kind }
        return h.href ? <a key={h.label} {...props} href={h.href}>{body}</a> : <div key={h.label} {...props}>{body}</div>
      })}
    </div>
  )
}
