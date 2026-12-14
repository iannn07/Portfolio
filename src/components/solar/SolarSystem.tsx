'use client'

import { useEffect, useRef, useState, type RefObject } from 'react'
import type { SectionId } from '@/constants/solarSystem'
import { createFlatSystem } from '@/lib/solar-system/flat'
import { setIntroStage } from '@/lib/intro'
import type {
  SolarSystemOptions,
  SolarSystemView,
} from '@/lib/solar-system/view'

interface Props {
  scene: boolean // three.js, or the CSS system
  labels?: RefObject<(HTMLButtonElement | null)[]>
  section: SectionId | null
  preview: number | null
  onOpen: (id: SectionId) => void
  onHover: (index: number | null) => void
}

const DESCRIPTION =
  'Solar system: six planets, Mercury to Saturn, orbit the Sun; each planet opens a section of the portfolio'

export default function SolarSystem(props: Props) {
  const { scene, labels, section, preview, onOpen, onHover } = props
  const mountRef = useRef<HTMLDivElement>(null)
  const captionRef = useRef<HTMLParagraphElement>(null)
  const [view, setView] = useState<SolarSystemView | null>(null)
  const [lost, setLost] = useState(false)
  const flat = !scene || lost

  useEffect(() => {
    let created: SolarSystemView | undefined
    let cancelled = false
    const options: SolarSystemOptions = {
      mount: mountRef.current!,
      labels: labels?.current.filter((label) => label !== null) ?? [],
      onOpen,
      onHover,
    }
    const start = async () => {
      if (!flat) {
        const { createSolarScene } = await import('@/lib/solar-system/scene')
        if (cancelled) return
        created = createSolarScene({
          ...options,
          caption: captionRef.current!,
          onLost: () => setLost(true),
        })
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
      created?.dispose()
      setView(null)
      onHover(null)
    }
  }, [flat, labels, onOpen, onHover])

  useEffect(() => view?.fly(section), [view, section])
  useEffect(() => view?.highlight(preview), [view, preview])

  return (
    <>
      <div
        ref={mountRef}
        className="system"
        role="img"
        aria-label={DESCRIPTION}
      />
      <p ref={captionRef} className="era" aria-hidden="true" />
    </>
  )
}
