// The live versions of round 11. One version of one question from the library. All data is made up.
import { useEffect, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { CroftProvider } from '../../../src'
import { AllOfThem } from './all'
import { Groups } from './groups'
import { Inside } from './inside'
import { Connected } from './map'
import { Parts } from './parts'
import { Places } from './places'
import { Provider } from './provider'
import { Session } from './session'
import type { Props } from './shared'
import { InSteps } from './steps'

const ALL: Record<string, (props: Props) => ReactNode> = { groups: Groups, steps: InSteps, places: Places, parts: Parts, all: AllOfThem, provider: Provider, session: Session, map: Connected, inside: Inside }
function App() {
  const [hash, setHash] = useState(location.hash)
  useEffect(() => { const f = () => { if (location.hash.includes('/')) setHash(location.hash) }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  const [id, v, p, theme] = hash.slice(1).split('/')
  const Version = ALL[id]
  if (!Version) return <p>Nie ma takiej próbki.</p>
  return <CroftProvider lang="pl" theme={theme === 'dark' ? 'dark' : 'light'}><Version key={hash.split('/').slice(0, 3).join('/')} v={Number(v)} p={(p as Props['p']) || 'a'} /></CroftProvider>
}
createRoot(document.getElementById('root')!).render(<App />)
