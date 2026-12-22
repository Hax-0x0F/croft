import { useEffect, useRef, useState } from 'react'
import { HOME, length, ROOMS, route, upTo, wayHome } from './home'
import type { Point } from '../../src'

export type Link = 'good' | 'slow' | 'lost'
export type Mode = 'docked' | 'cleaning' | 'paused' | 'returning'
export type Command = 'start' | 'pause' | 'resume' | 'return'
/** sent: on its way. waiting: over a second without an effect. failed: gave up; nothing is sent again by itself. */
export type Pending = { command: Command; phase: 'sent' | 'waiting' | 'failed' }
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
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const clear = () => { timers.current.forEach(clearTimeout); timers.current = [] }
  useEffect(() => clear, [])

  const total = length(path)
  const now = upTo(path, distance)
  const at = now.done[now.done.length - 1]
  const latest = useRef(now)
  useEffect(() => { latest.current = now })

  const moving = mode === 'cleaning' || mode === 'returning'
  useEffect(() => {
    if (!moving) return
    let last = performance.now()
    const timer = setInterval(() => { const t = performance.now(); const step = ((t - last) / 1000) * SPEED; last = t; setDistance((d) => d + step) }, 50)
    return () => clearInterval(timer)
  }, [moving])

  const goHome = () => {
    const { done } = latest.current
    setTrail((t) => (t.length ? t : done))
    setPath(wayHome(done[done.length - 1]))
    setDistance(0)
    setMode('returning')
  }
  if (moving && distance >= total) {
    if (mode === 'cleaning') { setTrail(now.done); setPath(wayHome(at)); setDistance(0); setMode('returning') }
    else { setPath([HOME]); setDistance(0); setMode('docked') }
  }

  const send = (command: Command, rooms: readonly string[] = []) => {
    clear()
    setPending({ command, phase: 'sent' })
    timers.current.push(setTimeout(() => setPending((p) => p && { ...p, phase: 'waiting' }), 1000))
    if (DELAY[link] === Infinity) { timers.current.push(setTimeout(() => setPending((p) => p && { ...p, phase: 'failed' }), GIVE_UP)); return }
    timers.current.push(setTimeout(() => {
      clear()
      setPending(undefined)
      if (command === 'start') { setTrail([]); setPath(route(rooms.map((id) => ROOMS.find((r) => r.id === id)!))); setDistance(0); setMode('cleaning') }
      if (command === 'pause') setMode('paused')
      if (command === 'resume') setMode('cleaning')
      if (command === 'return') goHome()
    }, DELAY[link]))
  }
  return {
    mode, pending, send, dismiss: () => setPending(undefined), at, heading: mode === 'docked' ? 180 : now.heading,
    trail: mode === 'cleaning' || mode === 'paused' ? now.done : trail, progress: mode === 'cleaning' || mode === 'paused' ? distance / total : 0,
  }
}
