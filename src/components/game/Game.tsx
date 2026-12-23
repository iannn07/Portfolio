'use client'

import { useEffect, useRef, useState } from 'react'

import { LIVES } from '@/lib/game/engine'
import type { Session, Snapshot } from '@/lib/game/session'

import Card from './Card'
import Hud from './Hud'

export default function Game() {
  const stageRef = useRef<HTMLDivElement>(null)
  const popupsRef = useRef<HTMLDivElement>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null)
  const [broken, setBroken] = useState(false)

  useEffect(() => {
    let created: Session | undefined
    let cancelled = false

    const load = async () => {
      const { createSession } = await import('@/lib/game/session')

      if (cancelled) return
      created = createSession({
        stage: stageRef.current!,
        popups: popupsRef.current!,
        onChange: setSnapshot
      })
      setSession(created)
    }

    load().catch(() => {
      if (!cancelled) setBroken(true)
    })

    return () => {
      cancelled = true
      created?.dispose()
    }
  }, [])

  const screen = snapshot?.screen ?? 'ready'

  return (
    <>
      <div
        ref={stageRef}
        className='game-stage'
        data-playing={screen === 'playing' ? '' : undefined}
        role='img'
        aria-label='A small starfighter among meteors and aliens, with the Milky Way behind them'
      />
      <div ref={popupsRef} className='game-popups' aria-hidden='true' />

      {session && snapshot && screen !== 'ready' && (
        <Hud snapshot={snapshot} onPause={session.pause} onToggleSound={session.toggleSound} />
      )}

      {/* Read out as it changes. The same news is on screen for everyone else. */}
      <p className='sr-only' role='status'>
        {snapshot?.banner && `${snapshot.banner.title}. ${snapshot.banner.text}. `}
        {snapshot && screen === 'playing' && snapshot.lives < LIVES && `Lives left: ${snapshot.lives}.`}
      </p>

      {screen !== 'playing' && (
        <Card key={screen} session={session} snapshot={snapshot} broken={broken || !!snapshot?.broken} />
      )}
    </>
  )
}
