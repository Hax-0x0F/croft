// The live versions of round 13. One version of the question from the library. All data is made up.
import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { CroftProvider } from '../../../src'
import { Home, Rental } from './filters'

// "Od nowa" loads the sample again and must not ask about its made-up changes.
addEventListener('beforeunload', (e) => e.stopImmediatePropagation(), true)

// A sample would take the focus for its title. It stays with the page of questions until the person does something in
// this sample or with a button under it.
let awake = false
const wake = () => { awake = true }
addEventListener('pointerdown', wake, true)
addEventListener('keydown', wake, true)
addEventListener('message', (e) => { if (e.data?.act) wake() })
const focus = HTMLElement.prototype.focus
HTMLElement.prototype.focus = function (options) { if (awake || parent === window) focus.call(this, options) }

function App() {
  const [hash, setHash] = useState(location.hash)
  useEffect(() => { const f = () => { if (!location.hash.includes('/')) return; awake = false; setHash(location.hash) }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  const [id, v, p, theme] = hash.slice(1).split('/')
  if (id !== 'filters') return <p>Nie ma takiej próbki.</p>
  const Panel = p === 'b' ? Home : Rental
  return <CroftProvider lang="pl" theme={theme === 'dark' ? 'dark' : 'light'}><Panel key={`${v}/${p}`} v={Number(v)} /></CroftProvider>
}
createRoot(document.getElementById('root')!).render(<App />)
