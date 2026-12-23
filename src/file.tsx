import { RotateCcw, Upload, X } from 'lucide-react'
import { useContext, useEffect, useId, useRef, useState, type DragEvent } from 'react'
import { useChecked } from './checked'
import { Glyph, Meter, Status } from './content'
import { LangContext, useTexts } from './texts'
import { Tipped } from './tip'

/** A file of a `FileField`. The app sends it, so the app says where it is. `chosen`: taken and not sent, such as in a
 *  form before "Save". `percent` of `sending` is left out when the server does not say. `onRemove` also stops a file
 *  that is on its way. */
export type FieldFile = { id: string; name: string; /** In bytes. */ size: number; onRemove: () => void } & (
  | { state: 'chosen' | 'sent' }
  | { state: 'sending'; percent?: number }
  /** `error`: what happened and what to do. */
  | { state: 'failed'; error: string; onRetry: () => void }
)

/** Endings of file names, such as `.pdf`. One at least. */
export type FileKinds = readonly [`.${string}`, ...`.${string}`[]]

/** A marked place to drop a file, with a link to choose one. The library checks the kind, by the ending of the name,
 *  and the size at once, also of a dropped file, and gives the app only what passes. The server has to check again. */
export function FileField({ label, kinds, maxMB, files, onAdd, multiple, hint, error: given, optional }: {
  label: string; kinds: FileKinds
  /** The largest size of one file, in MB of 1 000 000 bytes. */
  maxMB: number
  /** Without `multiple`, none or one: a new file takes the place of the one that is there. */
  files: readonly FieldFile[]
  /** The files that passed. Without `multiple`, one. */
  onAdd: (files: readonly File[]) => void
  multiple?: boolean; hint?: string; error?: string; optional?: boolean
}) {
  const t = useTexts()
  const lang = useContext(LangContext)
  const id = useId()
  const [labelId, placeId, limitsId, noteId, refusedId] = ['label', 'place', 'limits', 'note', 'refused'].map((part) => `${id}-${part}`)
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  // The number of the try makes a second refusal of the same file a new sentence, which a screen reader reads again.
  const [refused, setRefused] = useState<{ round: number; why: readonly string[] }>({ round: 0, why: [] })
  const [leaving, setLeaving] = useState<{ id: string; name: string }>()
  // A screen reader hears how files get on after the person did something, not those that were there before.
  const [acted, setActed] = useState(false)
  const { ref, shown: error } = useChecked(files.map((f) => f.id).join(' '), given)

  // Said once the file has left the list, not at the press: the app may take a moment, or keep it.
  const gone = leaving && !files.some((f) => f.id === leaving.id) ? leaving.name : undefined
  // The button that was pressed left with its file.
  useEffect(() => { if (gone && (!document.activeElement || document.activeElement === document.body)) input.current!.focus({ preventScroll: true }) }, [gone])

  const endings: string[] = kinds.map((k) => k.toLowerCase())
  // One kind of picture with two endings.
  if (endings.includes('.jpg') !== endings.includes('.jpeg')) endings.push(endings.includes('.jpg') ? '.jpeg' : '.jpg')
  const names = new Intl.ListFormat(lang, { type: 'disjunction' }).format(new Set(endings.map((e) => e.slice(1).toUpperCase().replace('JPEG', 'JPG'))))
  const size = (bytes: number, round = Math.round) => (
    bytes < 1000 ? `${bytes} B` : bytes < 1_000_000 ? `${round(bytes / 1000)} KB` : `${(round(bytes / 100_000) / 10).toLocaleString(lang)} MB`
  )
  const most = maxMB * 1_000_000
  const wrong = (file: File) => (
    !endings.some((e) => file.name.toLowerCase().endsWith(e)) ? t.wrongKind(file.name, names)
      // Rounded up, so that a file just over the limit is never said to have the size of the limit.
      : file.size > most ? t.tooBig(file.name, size(file.size, Math.ceil), size(most)) : undefined
  )
  const take = (chosen: readonly File[]) => {
    if (!chosen.length) return
    const many = !multiple && chosen.length > 1
    setRefused(({ round }) => ({ round: round + 1, why: many ? [t.oneFile] : chosen.flatMap((f) => wrong(f) ?? []) }))
    setLeaving(undefined)
    const fine = many ? [] : chosen.filter((f) => !wrong(f))
    if (!fine.length) return
    setActed(true)
    onAdd(fine)
  }
  const drag = (e: DragEvent) => {
    if (!e.dataTransfer.types.includes('Files')) return
    e.preventDefault()
    e.dataTransfer.dropEffect = 'copy'
    setOver(true)
  }
  const said = (f: FieldFile) => (
    f.state === 'failed' ? `${t.fileFailed}: ${f.name}. ${f.error}` : `${f.state === 'sending' ? t.fileSending : f.state === 'sent' ? t.fileSent : t.fileChosen}: ${f.name}`
  )
  return (
    <div className="croft-field croft-file" role="group" aria-labelledby={labelId} ref={ref}>
      <span className="croft-label" id={labelId}>{label}{optional && <span className="croft-optional"> ({t.optional})</span>}</span>
      {files.length > 0 && (
        <ul>
          {files.map((f) => (
            <li key={f.id}>
              {f.state === 'sending' && f.percent !== undefined
                ? <Meter label={f.name} value={f.percent} max={100} text={`${Math.floor(f.percent)} %`} limits={false} />
                : (
                  <>
                    <span className="croft-file-name">{f.name}</span>
                    <span className="croft-file-about">
                      {size(f.size)}
                      {f.state === 'sending' && <Status tone="busy">{t.fileSending}</Status>}
                      {f.state === 'sent' && <Status tone="ok">{t.fileSent}</Status>}
                    </span>
                  </>
                )}
              <Tipped text={f.state === 'sending' ? t.stop : t.remove}>
                <button type="button" className="croft-icon" aria-label={`${f.state === 'sending' ? t.stop : t.remove}: ${f.name}`} onClick={() => { setLeaving(f); f.onRemove() }}><X size={16} aria-hidden /></button>
              </Tipped>
              {f.state === 'failed' && (
                <div className="croft-file-failed">
                  <span className="croft-status" data-tone="bad" data-form="sentence"><Glyph tone="bad" />{f.error}</span>
                  <button type="button" className="croft-button" aria-label={`${t.retry}: ${f.name}`} onClick={(e) => {
                    // This button leaves while the file is on its way, and the one beside the file stays.
                    e.currentTarget.closest('li')!.querySelector<HTMLElement>('.croft-icon')!.focus()
                    setActed(true)
                    f.onRetry()
                  }}><RotateCcw size={16} aria-hidden />{t.retry}</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {/* These three are there before they have anything to say, so that a screen reader hears what comes into them. */}
      <div role="status">{gone && <p className="croft-hint">{t.removed(gone)}</p>}</div>
      <div aria-live="polite" className="croft-only">{acted && files.map((f) => <p key={f.id}>{said(f)}</p>)}</div>
      <div role="alert" id={refusedId}>
        {refused.why.map((why, i) => <p key={`${refused.round}-${i}`} className="croft-status" data-tone="bad" data-form="sentence"><Glyph tone="bad" />{why}</p>)}
      </div>
      <input
        ref={input} id={id} className="croft-only" type="file" accept={endings.join(',')} multiple={multiple}
        aria-labelledby={`${labelId} ${placeId}`} aria-describedby={`${limitsId}${error || hint ? ` ${noteId}` : ''}${refused.why.length ? ` ${refusedId}` : ''}`} aria-invalid={!!error || undefined}
        // Emptied, so that the same file can be chosen again.
        onChange={(e) => { take([...e.target.files!]); e.target.value = '' }}
      />
      <label
        className="croft-drop" htmlFor={id} data-over={over || undefined} onDragEnter={drag} onDragOver={drag}
        onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false) }}
        onDrop={(e) => { if (!e.dataTransfer.types.includes('Files')) return; e.preventDefault(); setOver(false); take([...e.dataTransfer.files]) }}
      >
        <Upload size={24} aria-hidden />
        {/* A finger drags no file, so a touch screen only says to choose. */}
        <span id={placeId}>
          <span className="croft-drop-mouse">{multiple ? t.dropMany : t.dropOne} <u>{t.dropChoose}</u></span>
          <span className="croft-drop-touch"><u>{multiple ? t.chooseMany : t.chooseOne}</u></span>
        </span>
        <small id={limitsId}>{t.fileLimits(names, size(most), !!multiple)}</small>
      </label>
      {(error || hint) && <div id={noteId} className={error ? 'croft-error' : 'croft-hint'}>{error ?? hint}</div>}
    </div>
  )
}
