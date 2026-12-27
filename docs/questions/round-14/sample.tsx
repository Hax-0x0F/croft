// The live versions of round 14. One version of one question from the library. All data is made up.
import { useEffect, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { CroftProvider } from '../../../src'
import { Clash } from './clash'
import { After, Last, Next, NotMe, SHORT } from './session'
import type { Props } from './shared'

// "Od nowa" loads the sample again and must not ask about its made-up changes.
addEventListener('beforeunload', (e) => e.stopImmediatePropagation(), true)

// A sample opens with a dialog, which would take the focus. It stays with the page of questions until the person does
// something in this sample or with a button under it.
let awake = parent === window
const wake = () => { awake = true }
addEventListener('pointerdown', wake, true)
addEventListener('keydown', wake, true)
addEventListener('message', (e) => { if (e.data?.act) wake() })
const { focus } = HTMLElement.prototype
HTMLElement.prototype.focus = function (options) { if (awake) focus.call(this, options) }
const { showModal } = HTMLDialogElement.prototype
HTMLDialogElement.prototype.showModal = function () { const quiet = !awake && !this.inert; if (quiet) this.inert = true; showModal.call(this); if (quiet) this.inert = false }

const ALL: Record<string, (props: Props) => ReactNode> = { after: After, last: Last, next: Next, notme: NotMe, clash: Clash, ...SHORT }
function App() {
  const [hash, setHash] = useState(location.hash)
  useEffect(() => { const f = () => { if (location.hash.includes('/')) setHash(location.hash) }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  const [id, v, p, theme] = hash.slice(1).split('/')
  const Version = ALL[id]
  if (!Version) return <p>Nie ma takiej próbki.</p>
  return <CroftProvider lang="pl" theme={theme === 'dark' ? 'dark' : 'light'}><Version key={`${id}/${v}/${p}`} v={Number(v)} p={p === 'b' ? 'b' : 'a'} /></CroftProvider>
}
createRoot(document.getElementById('root')!).render(<App />)
