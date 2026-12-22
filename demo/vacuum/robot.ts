import { useEffect, useRef, useState } from 'react'
import { HOME, length, ROOMS, route, upTo, wayHome } from './home'
import type { Point } from '../../src'

export type Link = 'good' | 'slow' | 'lost'
export type Mode = 'docked' | 'cleaning' | 'paused' | 'returning'
export type Command = 'start' | 'pause' | 'resume' | 'return'
/** sent: on its way. waiting: over a second without an effect. failed: gave up; nothing is sent again by itself. */
export type Pending = { command: Command; phase: 'sent' | 'waiting' | 'failed' }
/** One cleaning that ended. `share` is below 1 when a person sent the robot home earlier. */
export type Finished = { rooms: readonly string[]; share: number }
const DELAY: Record<Link, number> = { good: 600, slow: 5000, lost: Infinity }
const GIVE_UP = 10_000
const SPEED = 420

/** A pretend robot. Its mode changes only when the command takes effect, never when a button is pressed. */
export function useRobot(link: Link) {
  const [mode, setMode] = useState<Mode>('docked')
  const [pending, setPending] = useState<Pending>()
  const [path, setPath] = useState<Point[]>([HOME])
  const [trail, setTrail] = useState<Point[]>([])
  const [distance, setDistance] = useState(0)
  const [rooms, setRooms] = useState<readonly string[]>([])
  const [finished, setFinished] = useState<readonly Finished[]>([])
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const clear = () => { timers.current.forEach(clearTimeout); timers.current = [] }
  useEffect(() => clear, [])

  const total = length(path)
  const now = upTo(path, distance)
  const at = now.done[now.done.length - 1]
  const share = Math.min(1, distance / total)
  const latest = useRef({ now, share, rooms })
  useEffect(() => { latest.current = { now, share, rooms } })

  const moving = mode === 'cleaning' || mode === 'returning'
  useEffect(() => {
    if (!moving) return
    let last = performance.now()
    const timer = setInterval(() => { const t = performance.now(); const step = ((t - last) / 1000) * SPEED; last = t; setDistance((d) => d + step) }, 50)
    return () => clearInterval(timer)
  }, [moving])

  const goHome = () => {
    const { now: { done }, share, rooms } = latest.current
    setFinished((all) => [...all, { rooms, share }])
    setTrail((t) => (t.length ? t : done))
    setPath(wayHome(done[done.length - 1]))
    setDistance(0)
    setMode('returning')
  }
  if (moving && distance >= total) {
    if (mode === 'cleaning') { setFinished([...finished, { rooms, share: 1 }]); setTrail(now.done); setPath(wayHome(at)); setDistance(0); setMode('returning') }
    else { setPath([HOME]); setDistance(0); setMode('docked') }
  }

  const send = (command: Command, picked: readonly string[] = []) => {
    clear()
    setPending({ command, phase: 'sent' })
    timers.current.push(setTimeout(() => setPending((p) => p && { ...p, phase: 'waiting' }), 1000))
    if (DELAY[link] === Infinity) { timers.current.push(setTimeout(() => setPending((p) => p && { ...p, phase: 'failed' }), GIVE_UP)); return }
    timers.current.push(setTimeout(() => {
      clear()
      setPending(undefined)
      if (command === 'start') { setRooms(picked); setTrail([]); setPath(route(picked.map((id) => ROOMS.find((r) => r.id === id)!))); setDistance(0); setMode('cleaning') }
      if (command === 'pause') setMode('paused')
      if (command === 'resume') setMode('cleaning')
      if (command === 'return') goHome()
    }, DELAY[link]))
  }
  return {
    mode, pending, send, finished, dismiss: () => setPending(undefined), at, heading: mode === 'docked' ? 180 : now.heading,
    trail: mode === 'cleaning' || mode === 'paused' ? now.done : trail, progress: mode === 'cleaning' || mode === 'paused' ? share : 0,
  }
}
