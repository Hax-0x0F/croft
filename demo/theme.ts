import type { Theme } from '../src'

// ?theme=dark, for the accessibility check.
const wanted = new URLSearchParams(location.search).get('theme')
export const THEME: Theme = wanted === 'light' || wanted === 'dark' ? wanted : 'system'
