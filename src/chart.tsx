import { useState, type CSSProperties } from 'react'
import { DataTable, More, OnStart } from './content'
import { useTexts } from './texts'

export type ChartPoint = { label: string; value: number }

/** Round steps for an axis from zero: three to five lines, the last one at or above the largest value. */
function axis(largest: number) {
  const rough = Math.max(largest, Number.EPSILON) / 4
  const ten = 10 ** Math.floor(Math.log10(rough))
  const step = [1, 2, 2.5, 5, 10].map((n) => n * ten).find((n) => n >= rough)!
  const count = Math.ceil(largest / step - 1e-9) || 1
  return Array.from({ length: count + 1 }, (_, i) => Number((i * step).toPrecision(12)))
}
const NAMES = 7

/** One series of values, larger than the one in `highlights` and with an axis. `time` stands up, oldest first.
 *  `compare` lies down, one bar for each thing, in the order of the app. The values are also in a table below, because
 *  a chart alone cannot be read without a pointer or without sight. @beta */
export function Chart({ kind, label, points, names, format, limit }: {
  kind: 'time' | 'compare'; label: string; points: readonly ChartPoint[]
  /** The headers of the table: what a point is, and what its value is. */
  names: readonly [point: string, value: string]
  /** Writes a value with its unit. */
  format: (value: number) => string
  /** A line that the values should not cross, such as the size of a disk. */
  limit?: ChartPoint
}) {
  const t = useTexts()
  const [at, setAt] = useState<number>()
  const largest = Math.max(0, ...points.map((p) => p.value))
  const ticks = axis(Math.max(largest, limit?.value ?? 0))
  const top = ticks[ticks.length - 1]
  // Lying bars have no axis, so the longest one fills the box.
  const share = (value: number) => `${(value / (kind === 'time' ? top : largest || 1)) * 100}%`
  const shown = at === undefined ? undefined : points[at]
  const every = Math.ceil(points.length / NAMES)
  const said = `${label}. ${names[1]}: ${format(Math.min(...points.map((p) => p.value)))} – ${format(largest)}${limit ? `. ${limit.label}: ${format(limit.value)}` : ''}`
  return (
    <div className="croft-chart" data-kind={kind}>
      {kind === 'compare' ? (
        <div className="croft-lying" role="img" aria-label={said}>
          {points.map((p) => <div key={p.label}><span>{p.label}</span><span>{format(p.value)}</span><i style={{ width: share(p.value) }} /></div>)}
        </div>
      ) : (
        <>
          {/* Pointing at a bar puts its value here, as in the small charts. Otherwise the line says what the axis shows. */}
          <p aria-hidden="true">{shown ? <>{shown.label}: <b>{format(shown.value)}</b></> : names[1]}</p>
          <div className="croft-standing" role="img" aria-label={said}>
            <div className="croft-axis">{ticks.map((v) => <span key={v} style={{ bottom: share(v) }}>{format(v)}</span>)}</div>
            <div className="croft-plot" onPointerLeave={() => setAt(undefined)}>
              {ticks.map((v) => <hr key={v} style={{ bottom: share(v) }} />)}
              {points.map((p, i) => (
                <div key={p.label} data-on={i === at || undefined} onPointerEnter={() => setAt(i)}>
                  <i style={{ '--i': i, height: share(p.value) } as CSSProperties} />
                  {/* Counted from the newest one, which always has its name. */}
                  {(points.length - 1 - i) % every === 0 && <span>{p.label}</span>}
                </div>
              ))}
              {limit && <div className="croft-limit" style={{ bottom: share(limit.value) }}><span>{limit.label}</span></div>}
            </div>
          </div>
        </>
      )}
      {/* The values of the chart are all of one thing, asked for: not a list that Start cuts short. */}
      <More label={t.values}>
        <OnStart value={false}>
          <DataTable label={label} rows={points} rowKey={(p) => p.label} empty={{ title: t.nothing }}
            columns={[{ header: names[0], cell: (p) => p.label }, { header: names[1], cell: (p) => format(p.value), numeric: true }]} />
        </OnStart>
      </More>
    </div>
  )
}
