'use client'

import { useSyncExternalStore } from 'react'

const subscribe = (onTick: () => void) => {
  const timer = setInterval(onTick, 1000)
  return () => clearInterval(timer)
}
const time = () =>
  new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(11, 16)

export default function Clock() {
  const now = useSyncExternalStore(subscribe, time, () => null)
  return (
    <time
      className="clock"
      dateTime={now ? `${now}+07:00` : undefined}
      title="Local time"
    >
      {now && `${now} UTC+07:00`}
    </time>
  )
}
