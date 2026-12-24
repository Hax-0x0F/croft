import { CSPProvider } from '@base-ui/react/csp-provider'
import { useLayoutEffect, type ReactNode } from 'react'
import { NowContext } from './moment'
import { LangContext, type Lang } from './texts'

export type Theme = 'system' | 'light' | 'dark'
/** `side`: the sidebar takes a tint of the accent, or the accent itself. */
export type Brand = { accent: string; accentDark: string; side?: 'tint' | 'solid' }

// The same values as in tokens.css; check-contrast.mjs compares them.
export const BASE = {
  light: { sheet: '#ffffff', ground: '#e6ebea', ink: '#17201e', ink2: '#4f5c59' },
  dark: { sheet: '#1a2220', ground: '#111716', ink: '#e8eeec', ink2: '#a3b0ac' },
}
const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
function luminance(hex: string) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) throw new Error(`Brand colour must be #rrggbb, got "${hex}"`)
  const [r, g, b] = channels(hex).map((v) => {
    const c = v / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}
const mix = (from: string, to: string, share: number) => {
  const [a, b] = [channels(from), channels(to)]
  return `#${a.map((v, i) => Math.round(v + (b[i] - v) * share).toString(16).padStart(2, '0')).join('')}`
}

function palette(brand: Brand, dark: boolean) {
  const base = dark ? BASE.dark : BASE.light
  const accent = dark ? brand.accentDark : brand.accent
  const accentInk = contrast(accent, '#ffffff') >= 4.5 ? '#ffffff' : '#111716'
  const solid = brand.side === 'solid'
  // A solid pale accent would glare in the dark, so there it is only a stronger tint.
  const side = solid && !dark ? accent : mix(base.ground, accent, solid ? 0.24 : 0.1)
  return {
    '--accent': accent, '--accent-ink': accentInk, '--accent-soft': mix(base.sheet, accent, dark ? 0.18 : 0.12),
    '--side': side, '--side-ink': solid && !dark ? accentInk : base.ink, '--side-ink-2': solid && !dark ? accentInk : base.ink2,
    '--side-icon': solid && !dark ? accentInk : accent, '--side-icon-ink': solid && !dark ? accent : accentInk,
  }
}

/** A project's brand. Refuses colours that would be unreadable anywhere the library uses them. @beta */
export function defineBrand(brand: Brand): Brand {
  for (const dark of [false, true]) {
    const p = palette(brand, dark)
    const pairs = [
      ['accent as text', p['--accent'], dark ? BASE.dark.sheet : BASE.light.sheet, 4.5],
      ['icon on the accent tint', p['--accent'], p['--accent-soft'], 3],
      ['text on the accent', p['--accent-ink'], p['--accent'], 4.5],
      ['text in the sidebar', p['--side-ink-2'], p['--side'], 4.5],
      ['icon in the sidebar', p['--side-icon'], p['--side'], 3],
    ] as const
    for (const [what, a, b, min] of pairs) {
      const ratio = contrast(a, b)
      if (ratio < min) throw new Error(`${dark ? 'accentDark' : 'accent'}: ${what} has contrast ${ratio.toFixed(1)}:1; it needs ${min}:1 (WCAG 1.4.3, 1.4.11)`)
    }
  }
  return brand
}
const DEFAULT = defineBrand({ accent: '#0a5ba8', accentDark: '#7db8f2' })
const browserClock = () => new Date()

/** Applies language, theme and brand to the document. Put it once, around the app. `lang` is the language of the app's
 *  own words. It is required, because a screen reader reads the whole page in it (WCAG 3.1.1). @beta */
export function CroftProvider({ lang, theme = 'system', brand = DEFAULT, now = browserClock, children }: { lang: Lang; theme?: Theme; brand?: Brand
  /** The clock by which "5 min ago" and "today" are counted. Give it when the clock of the server differs from that of
   *  the browser: `() => new Date(Date.now() + ahead)`. Without it, the clock of the browser. */
  now?: () => Date; children: ReactNode }) {
  useLayoutEffect(() => { document.documentElement.lang = lang }, [lang])
  useLayoutEffect(() => {
    const root = document.documentElement
    const media = matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && media.matches)
      root.dataset.theme = dark ? 'dark' : 'light'
      for (const [name, value] of Object.entries(palette(brand, dark))) root.style.setProperty(name, value)
    }
    apply()
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [theme, brand])
  // Base UI would put a <style> into the page for a list that lies over its field, and a strict policy blocks it. Our
  // lists open below the field, so nothing needs that style.
  return <LangContext value={lang}><NowContext value={now}><CSPProvider disableStyleElements>{children}</CSPProvider></NowContext></LangContext>
}
