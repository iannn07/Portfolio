'use client'

import { useEffect, useRef, useState, type RefObject } from 'react'

import type { SectionId } from '@/constants/solarSystem'
import { createFlatSystem } from '@/lib/solar-system/flat'
import { setIntroStage } from '@/lib/intro'
import type { SolarSystemOptions, SolarSystemView } from '@/lib/solar-system/view'

interface Props {
  scene: boolean // three.js, or the CSS system
  labels?: RefObject<(HTMLButtonElement | null)[]>
  section: SectionId | null
  preview: number | null
  onOpen: (id: SectionId) => void
  onHover: (index: number | null) => void
  onPlay: () => void
  sunLabel?: RefObject<HTMLElement | null>
  space?: RefObject<HTMLElement | null> // what is left free of other things
}

const MAX_REBUILDS = 3 // of a scene that lost WebGL, before settling for less
const MAX_RETRIES = 3 // of the scene, from the CSS system
const STABLE = 30_000 // ms a scene must last for earlier losses to be forgiven

const DESCRIPTION =
  'Solar system: six planets, Mercury to Saturn, orbit the Sun; each planet opens a section of the portfolio'

export default function SolarSystem(props: Props) {
  const { scene, labels, section, preview, onOpen, onHover, onPlay, sunLabel, space } = props
  const mountRef = useRef<HTMLDivElement>(null)
  const captionRef = useRef<HTMLParagraphElement>(null)
  const [view, setView] = useState<SolarSystemView | null>(null)
  const [lost, setLost] = useState(false)
  const [attempt, setAttempt] = useState(0) // a new one draws the scene again
  const rebuilds = useRef(0)
  const retries = useRef(0)
  const flat = !scene || lost

  // Read through a ref, so that new handlers never rebuild the system. They can
  // be new on every render: production builds inline functions into components.
  const handlers = useRef({ onOpen, onHover, onPlay })

  useEffect(() => {
    handlers.current = { onOpen, onHover, onPlay }
  }, [onOpen, onHover, onPlay])

  useEffect(() => {
    let created: SolarSystemView | undefined
    let cancelled = false
    let stable: ReturnType<typeof setTimeout> | undefined

    const options: SolarSystemOptions = {
      mount: mountRef.current!,
      labels: labels?.current.filter(label => label !== null) ?? [],
      onOpen: id => handlers.current.onOpen(id),
      onHover: index => handlers.current.onHover(index),
      onPlay: () => handlers.current.onPlay(),
      sunLabel: sunLabel?.current,
      space: space?.current
    }

    const start = async () => {
      if (!flat) {
        const { createSolarScene } = await import('@/lib/solar-system/scene')

        if (cancelled) return
        created = createSolarScene({
          ...options,
          caption: captionRef.current!,

          // Usually WebGL is back at once: draw the scene again, and fall back
          // to the plain planets when it cannot start or keeps failing.
          onLost: () => {
            if (rebuilds.current++ < MAX_REBUILDS) setAttempt(n => n + 1)
            else setLost(true)
          }
        })
        stable = setTimeout(() => {
          rebuilds.current = retries.current = 0
        }, STABLE)
      } else {
        setIntroStage(null) // only the scene can play it
        created = createFlatSystem(options)
      }

      setView(created)
    }

    start().catch(() => {
      if (!cancelled) setLost(true)
    })

    return () => {
      cancelled = true
      clearTimeout(stable)
      created?.dispose()
      setView(null)
      options.onHover(null)
    }
  }, [flat, labels, sunLabel, space, attempt])

  // Losing WebGL is often temporary, so the fallback is not for good.
  useEffect(() => {
    if (!lost || retries.current >= MAX_RETRIES) return

    const timer = setTimeout(() => {
      retries.current++
      setLost(false)
    }, 2000)

    return () => clearTimeout(timer)
  }, [lost])

  useEffect(() => view?.fly(section), [view, section])
  useEffect(() => view?.highlight(preview), [view, preview])

  return (
    <>
      <div ref={mountRef} className='system' role='img' aria-label={DESCRIPTION} />
      <p ref={captionRef} className='era' aria-hidden='true' />
    </>
  )
}
