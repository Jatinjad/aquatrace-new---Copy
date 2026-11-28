import { useEffect, useState } from 'react'

export type LivePoint = {
  time: string
  flow: number
  pressure: number
}

const POINTS = 12

const rand = (min: number, max: number) => Math.random() * (max - min) + min
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const round1 = (value: number) => Math.round(value * 10) / 10

function timeLabel(date: Date) {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

export function useLiveData(intervalMs = 4000) {
  const [history, setHistory] = useState<LivePoint[]>(() => {
    const now = Date.now()
    return Array.from({ length: POINTS }, (_, i) => ({
      time: timeLabel(new Date(now - (POINTS - i) * intervalMs)),
      flow: Math.round(rand(400, 560)),
      pressure: round1(rand(4.2, 4.9)),
    }))
  })

  useEffect(() => {
    const id = setInterval(() => {
      setHistory((prev) => {
        const last = prev[prev.length - 1]
        const next: LivePoint = {
          time: timeLabel(new Date()),
          flow: Math.round(clamp(last.flow + rand(-25, 25), 300, 700)),
          pressure: round1(clamp(last.pressure + rand(-0.2, 0.2), 1.5, 6)),
        }
        return [...prev.slice(1), next]
      })
    }, intervalMs)

    return () => clearInterval(id)
  }, [intervalMs])

  return history
}