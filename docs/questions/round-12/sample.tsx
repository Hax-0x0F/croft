// The live versions of round 12. One version of one question from the library. All data is made up.
import { useEffect, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { CroftProvider } from '../../../src'
import { Access } from './access'
import { Remarks } from './comments'
import { Keys } from './keys'
import { Lines } from './lines'
import { Session } from './session'
import type { Props } from './shared'
import { Widths } from './widths'
import { Words } from './words'

// "Od nowa" loads the sample again and must not ask about its made-up changes.
addEventListener('beforeunload', (e) => e.stopImmediatePropagation(), true)

const ALL: Record<string, (props: Props) => ReactNode> = { lines: Lines, widths: Widths, keys: Keys, comments: Remarks, session: Session, access: Access, words: Words }
function App() {
  const [hash, setHash] = useState(location.hash)
  useEffect(() => { const f = () => { if (location.hash.includes('/')) setHash(location.hash) }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  const [id, v, p, theme, lines] = hash.slice(1).split('/')
  const Version = ALL[id]
  if (!Version) return <p>Nie ma takiej próbki.</p>
  return <CroftProvider lang="pl" theme={theme === 'dark' ? 'dark' : 'light'}><Version key={hash.split('/').slice(0, 3).join('/')} v={Number(v)} p={p === 'b' ? 'b' : 'a'} lines={Number(lines) || 3} /></CroftProvider>
}
createRoot(document.getElementById('root')!).render(<App />)
