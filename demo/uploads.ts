// A pretend server behind a file field. It takes a file in a moment and says how far it is.
import { useEffect, useState } from 'react'
import type { FieldFile } from '../src'

/** `live`: on its way for real. The files that a screen starts with stand still, to show each state. */
export type Upload = { id: string; name: string; size: number; live?: boolean } & (
  | { state: 'chosen' | 'sent' }
  | { state: 'sending'; percent?: number }
  | { state: 'failed'; error: string }
)

let made = 0
/** `fails`: why the first file that is sent here does not get through at its first try. `onSent` runs when one did. */
export function useUploads({ start = [], fails, onSent }: { start?: readonly Upload[]; fails?: string; onSent?: () => void } = {}) {
  const [files, setFiles] = useState(start)
  const [failed, setFailed] = useState(!fails)
  useEffect(() => {
    const moving = files.find((f) => f.live && f.state === 'sending')
    if (!moving || moving.state !== 'sending') return
    const timer = setTimeout(() => {
      const percent = (moving.percent ?? 0) + 25
      const next: Upload = percent >= 60 && !failed ? { ...moving, state: 'failed', error: fails! } : percent > 100 ? { ...moving, state: 'sent' } : { ...moving, percent }
      if (next.state === 'failed') setFailed(true)
      if (next.state === 'sent') onSent?.()
      setFiles((now) => now.map((f) => (f.id === moving.id ? next : f)))
    }, 400)
    return () => clearTimeout(timer)
  }, [files]) // eslint-disable-line react-hooks/exhaustive-deps

  const send = (id: string) => setFiles((now) => now.map((f) => (f.id === id ? { id, name: f.name, size: f.size, live: true, state: 'sending', percent: 0 } : f)))
  const fresh = (chosen: readonly File[], state: 'chosen' | 'sending'): Upload[] => chosen.map((f) => ({ id: `file${made++}`, name: f.name, size: f.size, live: true, ...(state === 'sending' ? { state, percent: 0 } : { state }) }))
  return {
    files: files.map((f): FieldFile => {
      const own = { id: f.id, name: f.name, size: f.size, onRemove: () => setFiles((now) => now.filter((x) => x.id !== f.id)) }
      return f.state === 'failed' ? { ...own, state: f.state, error: f.error, onRetry: () => send(f.id) }
        : f.state === 'sending' ? { ...own, state: f.state, percent: f.percent } : { ...own, state: f.state }
    }),
    /** Sends at once, beside the files that are there. */
    add: (chosen: readonly File[]) => setFiles((now) => [...now, ...fresh(chosen, 'sending')]),
    /** Takes one file, in the place of any other, and sends nothing yet. */
    choose: (chosen: readonly File[]) => setFiles(fresh(chosen, 'chosen')),
    /** Takes one file in the place of any other, and sends it. */
    replace: (chosen: readonly File[]) => setFiles(fresh(chosen, 'sending')),
    send, clear: () => setFiles([]),
  }
}

/** Hands the browser a file that the panel made. */
export function download(name: string, text: string, type: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([text], { type }))
  link.download = name
  link.click()
  // Not at once: Safari reads the file a moment after the press.
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000)
}
