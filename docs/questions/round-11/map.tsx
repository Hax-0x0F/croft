// Question 8: a map of connected things. Where the name of a link and the number of problems stand.
import { Cloud, HardDrive, Laptop, Lightbulb, Router, Server, Smartphone, Thermometer, Tv, Wifi } from 'lucide-react'
import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Facts, MapCanvas, MapLink, MapNode, MapScreen, Row, Rows, Section, Status, type Point, type Tone } from '../../../src'
import { problems, useSaid, Win, type Props } from './shared'

type Node = { id: string; name: string; icon: typeof Router; at: Point; up?: string; link?: string; linkTone?: Tone; about: string; wrong?: readonly string[]; bad?: boolean }
type Kit = { kind: 'home' | 'copies'; here: number; title: string; about: string; all: string; size: readonly [number, number]; act: string; nodes: readonly Node[] }
const KITS: Record<'a' | 'b', Kit> = {
  a: {
    kind: 'home', here: 1, title: 'Połączenia', about: 'Rodzaj', all: 'Cały dom', size: [460, 620], act: 'Sprawdź teraz',
    nodes: [
      { id: 'net', name: 'Internet', icon: Cloud, at: [220, 40], about: 'Łącze' },
      { id: 'hub', name: 'Bramka', icon: Router, at: [220, 190], up: 'net', link: 'światłowód', about: 'Bramka domu' },
      { id: 'light', name: 'Światła', icon: Lightbulb, at: [55, 370], up: 'hub', link: 'Zigbee', about: '14 lamp', bad: true, wrong: ['Lampa w garażu nie odpowiada', 'Lampa na ganku nie odpowiada', 'Lampka nocna ma starą wersję'] },
      { id: 'heat', name: 'Ogrzewanie', icon: Thermometer, at: [215, 375], up: 'hub', link: 'Zigbee', about: '5 termostatów', wrong: ['Termostat w łazience ma słabą baterię'] },
      { id: 'wifi', name: 'Wi-Fi na piętrze', icon: Wifi, at: [385, 370], up: 'hub', link: 'kabel', about: 'Punkt Wi-Fi' },
      { id: 'tv', name: 'Telewizor', icon: Tv, at: [292, 570], up: 'wifi', link: '5 GHz', about: 'Telewizor' },
      { id: 'phone', name: 'Telefon', icon: Smartphone, at: [420, 570], up: 'wifi', link: '2,4 GHz', linkTone: 'warn', about: 'Telefon' },
    ],
  },
  b: {
    kind: 'copies', here: 1, title: 'Droga kopii', about: 'Rodzaj', all: 'Wszystkie miejsca', size: [460, 620], act: 'Zrób kopię teraz',
    nodes: [
      { id: 'disk', name: 'Dysk w biurze', icon: HardDrive, at: [220, 190], about: 'Miejsce na kopie, wolne 640 GB', wrong: ['Wolne miejsce skończy się za 9 dni'] },
      { id: 'cloud', name: 'Chmura', icon: Cloud, at: [220, 40], up: 'disk', link: 'co tydzień', about: 'Druga kopia' },
      { id: 'desk', name: 'Kasa', icon: Laptop, at: [55, 370], up: 'disk', link: 'co godzinę', about: 'Komputer' },
      { id: 'anna', name: 'Laptop Anny', icon: Laptop, at: [220, 400], up: 'disk', link: 'co noc', linkTone: 'bad', about: 'Laptop', bad: true, wrong: ['Brak kopii od 4 dni', 'Dysk laptopa jest prawie pełny'] },
      { id: 'serv', name: 'Serwer w piwnicy', icon: Server, at: [385, 370], up: 'disk', link: 'co noc', about: 'Serwer', bad: true, wrong: Array.from({ length: 12 }, (_, i) => `Folder „projekt ${i + 1}” nie ma kopii`) },
      { id: 'old', name: 'Archiwum', icon: HardDrive, at: [385, 570], up: 'serv', link: 'ręcznie', linkTone: 'off', about: 'Dysk przenośny' },
    ],
  },
}
const toneOf = (n: Node): Tone => (!n.wrong ? 'ok' : n.bad ? 'bad' : 'warn')

/** The size of the letters stays the same at any zoom. The library does not give the zoom away, so this reads it. */
function Still({ at, children }: { at: Point; children: ReactNode }) {
  const box = useRef<SVGGElement>(null)
  useLayoutEffect(() => {
    const el = box.current!, view = el.parentElement!.closest('g[transform]')!
    const fit = () => { const k = Number(/scale\(([\d.]+)\)/.exec(view.getAttribute('transform')!)?.[1] ?? 1); el.setAttribute('transform', `translate(${at[0]} ${at[1]}) scale(${1 / k})`) }
    fit()
    const watch = new MutationObserver(fit)
    watch.observe(view, { attributes: true, attributeFilter: ['transform'] })
    return () => watch.disconnect()
  }, [at])
  return <g ref={box}>{children}</g>
}
const wide = (text: string) => text.length * 6.6 + 14
/** A place on the curve of a link. Two thirds of the way: the name of the upper thing stands at its beginning. */
const along = (a: Point, b: Point, t = 0.64): Point => { const s = 1 - t, y = (a[1] + b[1]) / 2; const at = (p0: number, p1: number, p2: number, p3: number) => s ** 3 * p0 + 3 * s * s * t * p1 + 3 * s * t * t * p2 + t ** 3 * p3; return [at(a[0], a[0], b[0], b[0]), at(a[1], y, y, b[1])] }
/** The name of a link, on its curve. Version 1 has it on a white tag, version 2 as plain letters. */
function LinkName({ v, from, to, tone, name, ends }: { v: number; from: Point; to: Point; tone: Tone; name: string; ends: string }) {
  const at = useMemo(() => (from[1] < to[1] ? along(from, to) : along(to, from)), [from, to])
  return (
    <Still at={at}>
      <g className="m-link" data-tone={tone} role="img" aria-label={`${ends}: ${name}`}>
        {v === 1 && <rect x={-wide(name) / 2} y="-11" width={wide(name)} height="22" rx="6" />}
        <text dy="0.35em">{name}</text>
      </g>
    </Still>
  )
}

export function Connected({ v, p }: Props) {
  const kit = KITS[p === 'b' ? 'b' : 'a']
  const [open, setOpen] = useState<string>()
  const [said, say] = useSaid()
  const node = kit.nodes.find((n) => n.id === open)
  const up = kit.nodes.find((n) => n.id === node?.up)
  const wrong = kit.nodes.filter((n) => n.wrong).toSorted((a, b) => Number(!!b.bad) - Number(!!a.bad) || b.wrong!.length - a.wrong!.length)
  const total = wrong.reduce((sum, n) => sum + n.wrong!.length, 0)
  return (
    <Win kind={kit.kind} here={kit.here}>
      <MapScreen title={kit.title} side={node ? {
        title: node.name, status: <Status tone={toneOf(node)}>{node.wrong ? problems(node.wrong.length) : 'Działa'}</Status>, back: { label: kit.all, onPress: () => setOpen(undefined) },
        action: { label: kit.act, onPress: () => say(`${kit.act}: ${node.name}.`) },
        children: (
          <>
            {node.wrong && <Section title="Do sprawdzenia"><Rows>{node.wrong.map((x) => <Row key={x} label={x} />)}</Rows></Section>}
            <Section title="O tym"><Facts items={[[kit.about, node.about], ...(up ? [['Połączenie', `${up.name}, ${node.link}`] as const] : [])]} /></Section>
          </>
        ),
      } : {
        title: problems(total), children: <Section title="Gdzie"><Rows>{wrong.map((n) => <Row key={n.id} icon={<n.icon />} label={n.name} value={<Status tone={toneOf(n)}>{problems(n.wrong!.length)}</Status>} onPress={() => setOpen(n.id)} />)}</Rows></Section>,
      }}>
        <div className="m-map" data-v={v}>
          <MapCanvas label={kit.title} width={kit.size[0]} height={kit.size[1]}>
            {kit.nodes.map((n) => { const to = kit.nodes.find((x) => x.id === n.up); return to && <MapLink key={n.id} from={to.at} to={n.at} tone={n.linkTone ?? 'ok'} /> })}
            {kit.nodes.map((n) => { const to = kit.nodes.find((x) => x.id === n.up); return to && <LinkName key={n.id} v={v} from={to.at} to={n.at} tone={n.linkTone ?? 'ok'} name={n.link!} ends={`${to.name} – ${n.name}`} /> })}
            {kit.nodes.map((n) => <MapNode key={n.id} at={n.at} label={n.name} tone={toneOf(n)} state={n.wrong ? problems(n.wrong.length) : 'działa'} selected={n.id === open} onSelect={() => setOpen(n.id)} icon={<><n.icon size={20} aria-hidden /><Count v={v} node={n} /></>} />)}
          </MapCanvas>
        </div>
      </MapScreen>
      {said}
    </Win>
  )
}
/** The number of problems: on the mark in the corner of the node, or in words under its name. */
function Count({ v, node }: { v: number; node: Node }) {
  if (!node.wrong) return null
  const n = node.wrong.length
  if (v === 1) {
    const text = String(n), w = Math.max(20, text.length * 8 + 12)
    return <g transform="translate(30 -10)" className="m-count" data-tone={toneOf(node)}><rect x={-w / 2} y="-10" width={w} height="20" rx={node.bad ? 5 : 10} /><text dy="0.35em">{text}</text></g>
  }
  const text = problems(n)
  return <g transform="translate(10 65)" className="m-words" data-tone={toneOf(node)}><rect x={-(text.length * 7 + 14) / 2} y="-10" width={text.length * 7 + 14} height="20" rx="5" /><text dy="0.35em">{text}</text></g>
}
