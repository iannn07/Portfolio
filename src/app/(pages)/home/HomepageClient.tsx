'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Clock from '@/components/solar/Clock'
import ContactLinks from '@/components/solar/ContactLinks'
import PlanetButton from '@/components/solar/PlanetButton'
import SectionPanel from '@/components/solar/SectionPanel'
import SolarSystem from '@/components/solar/SolarSystem'
import ThemeToggle from '@/components/solar/ThemeToggle'
import { PLANETS, type SectionId } from '@/constants/solarSystem'
import { HERO } from '@/contents/portfolio'
import { useClientValue, useMediaQuery } from '@/hooks/use-client-value'
import { useLastInput } from '@/hooks/use-last-input'
import { useSectionHash } from '@/hooks/use-section-hash'
import type { SocialLinks } from '@/lib/contact-links'
import { hasWebGL, isCapablePhone } from '@/lib/webgl'

const STEPS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 }

const indexOf = (id: SectionId | null) => PLANETS.findIndex((p) => p.id === id)

export default function HomepageClient({ links }: { links: SocialLinks }) {
  const { section, openSection, closeSection } = useSectionHash()
  const phone = useMediaQuery('(max-width: 959px)')
  const webgl = useClientValue(hasWebGL)
  const capablePhone = useClientValue(isCapablePhone)
  const ready = phone !== undefined // false while rendering on the server

  // The scene and the labels each report a hover; a label wins.
  const [scenePreview, setScenePreview] = useState<number | null>(null)
  const [labelPreview, setLabelPreview] = useState<number | null>(null)
  const preview = section ? null : (labelPreview ?? scenePreview)

  const byKeyboard = useLastInput()
  const buttons = useRef<(HTMLButtonElement | null)[]>([])
  const lastOpen = useRef<SectionId | null>(null)
  const [visited, setVisited] = useState(false) // opened a section on this visit

  const open = useCallback(
    (id: SectionId) => {
      setVisited(true)
      setLabelPreview(null)
      openSection(id)
    },
    [openSection],
  )

  useEffect(() => {
    const left = lastOpen.current
    lastOpen.current = section
    // The panel took the focus with it: return it to the planet's button.
    if (!section && left && document.activeElement === document.body)
      buttons.current[indexOf(left)]?.focus({ preventScroll: true })
  }, [section])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      // Reading further down the page, the scene is out of sight: leave it be.
      if (window.scrollY >= window.innerHeight) return

      const numbered = PLANETS[Number(e.key) - 1]
      if (numbered) open(numbered.id)
      if (!section) return
      if (e.key === 'Escape') closeSection()
      if (e.key in STEPS)
        open(PLANETS.at((indexOf(section) + STEPS[e.key]) % PLANETS.length)!.id)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [section, open, closeSection])

  const system = (
    <SolarSystem
      key={phone ? 'phone' : 'desktop'}
      scene={!!webgl && (!phone || !!capablePhone)}
      labels={phone ? undefined : buttons}
      section={section}
      preview={preview}
      onOpen={open}
      onHover={setScenePreview}
    />
  )
  const current = PLANETS[indexOf(section)]

  return (
    <div className="hero" data-open={section ? '' : undefined}>
      <div className="topbar">
        <Clock />
        {!phone && <ContactLinks links={links} />}
        <ThemeToggle />
      </div>
      <div className="hero-text">
        <h1>
          {HERO.name[0]} <br />
          {HERO.name[1]}
        </h1>
        <p>{HERO.role}</p>
      </div>

      {ready && phone && (
        <>
          {system}
          <div className="planet-grid">
            {PLANETS.map((planet, i) => (
              <button
                key={planet.id}
                ref={(el) => {
                  buttons.current[i] = el
                }}
                type="button"
                className="btn"
                aria-label={`Open ${planet.section}: ${planet.teaser}`}
                onClick={() => open(planet.id)}
              >
                <i style={{ background: planet.accent }} aria-hidden="true" />
                {planet.section}
              </button>
            ))}
          </div>
          <div className="phone-links">
            <ContactLinks links={links} />
          </div>
        </>
      )}

      {ready && !phone && (
        <>
          <div className="planet-labels">
            {PLANETS.map((planet, i) => (
              <PlanetButton
                key={planet.id}
                ref={(el) => {
                  buttons.current[i] = el
                }}
                planet={planet}
                previewed={preview === i}
                byKeyboard={byKeyboard}
                onOpen={() => open(planet.id)}
                onPreview={(on) => setLabelPreview(on ? i : null)}
              />
            ))}
          </div>
          {system}
          {current && (
            <p className="planet-name" key={current.id} aria-hidden="true">
              <span>
                <b>{current.planet}</b>
              </span>
              {current.section}
            </p>
          )}
          {!section && !visited && (
            <p className="hint">
              Pick a planet, or press <kbd>1</kbd>–<kbd>6</kbd>
            </p>
          )}
        </>
      )}

      {section && ready && (
        <SectionPanel
          key={phone ? 'sheet' : 'drawer'}
          id={section}
          phone={phone}
          focusOnOpen={visited}
          onClose={closeSection}
          onOpen={open}
        />
      )}
    </div>
  )
}
