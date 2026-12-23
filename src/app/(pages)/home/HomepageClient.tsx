'use client'

import { Fragment, useCallback, useEffect, useRef, useState } from 'react'
import Clock from '@/components/solar/Clock'
import ContactLinks from '@/components/solar/ContactLinks'
import PlanetButton from '@/components/solar/PlanetButton'
import PlanetName from '@/components/solar/PlanetName'
import SectionPanel from '@/components/solar/SectionPanel'
import SolarSystem from '@/components/solar/SolarSystem'
import ThemeToggle from '@/components/solar/ThemeToggle'
import { PLANETS, type SectionId } from '@/constants/solarSystem'
import { HERO } from '@/contents/portfolio'
import { useLingering } from '@/hooks/use-lingering'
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

  const [hovered, setHovered] = useState<number | null>(null)
  const [focused, setFocused] = useState<number | null>(null)
  const preview = section ? null : (hovered ?? focused)

  // The latest input wins, and the other one's preview does not come back.
  const hover = useCallback((index: number | null) => {
    setHovered(index)
    if (index !== null) setFocused(null)
  }, [])
  const focus = (index: number | null) => {
    setFocused(index)
    if (index !== null) setHovered(null)
  }

  const byKeyboard = useLastInput()
  const buttons = useRef<(HTMLButtonElement | null)[]>([])
  const lastOpen = useRef<SectionId | null>(null)
  const [visited, setVisited] = useState(false) // opened a section on this visit

  const open = useCallback(
    (id: SectionId) => {
      setVisited(true)
      setFocused(null)
      openSection(id)
    },
    [openSection],
  )

  useEffect(() => {
    const left = lastOpen.current
    lastOpen.current = section
    // The panel takes the focus with it: return it to the planet's button.
    const active = document.activeElement
    const adrift = active === document.body || active?.closest('.panel')
    if (!section && left && adrift)
      buttons.current[indexOf(left)]?.focus({ preventScroll: true })
  }, [section])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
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
      onHover={hover}
    />
  )
  // The drawer stays a moment to leave; a modal sheet must go at once.
  const lingering = useLingering(section, 250)
  const shown = phone ? section : lingering
  // Labels wait for the camera: on its way home, most planets are out of frame.
  const flyingHome = useLingering(section, 900) !== null && !section

  return (
    <div
      className="hero"
      data-open={section ? '' : undefined}
      data-flying-home={flyingHome ? '' : undefined}
    >
      <div className="topbar">
        <Clock />
        {!phone && <ContactLinks links={links} />}
        <ThemeToggle />
      </div>
      <div className="hero-text">
        <h1>
          {HERO.name.map((line, i) => (
            <Fragment key={line}>
              {i > 0 && ' '}
              <span>
                <span>{line}</span>
              </span>
            </Fragment>
          ))}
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
                onPreview={(on) => focus(on ? i : null)}
              />
            ))}
          </div>
          {system}
          <PlanetName section={section} />
          {!section && !visited && (
            <p className="hint">
              Pick a planet, or press <kbd>1</kbd>–<kbd>6</kbd>
            </p>
          )}
        </>
      )}

      <p className="credit">
        Planet textures:{' '}
        <a href="https://www.solarsystemscope.com/textures/" rel="noopener">
          Solar System Scope
        </a>
        , CC BY 4.0
      </p>

      {shown && ready && (
        <SectionPanel
          key={phone ? 'sheet' : 'drawer'}
          id={shown}
          phone={phone}
          leaving={!section}
          focusOnOpen={visited}
          onClose={closeSection}
          onOpen={open}
        />
      )}
    </div>
  )
}
