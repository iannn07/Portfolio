'use client'

import { Fragment, useCallback, useEffect, useRef, useState } from 'react'

import Link from 'next/link'

import Clock from '@/components/solar/Clock'
import ContactLinks from '@/components/solar/ContactLinks'
import Guide from '@/components/solar/Guide'
import PlanetButton from '@/components/solar/PlanetButton'
import PlanetDisc from '@/components/solar/PlanetDisc'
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
import { SUN } from '@/lib/solar-system/view'
import { hasWebGL, isCapablePhone } from '@/lib/webgl'

const STEPS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 }

const GUIDE_SEEN = 'guide-seen'

const isGuideSeen = () => {
  try {
    return localStorage.getItem(GUIDE_SEEN) !== null
  } catch {
    return false // private windows may refuse storage
  }
}

const indexOf = (id: SectionId | null) => PLANETS.findIndex(p => p.id === id)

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

  // The game behind the Sun. The Sun and key 0 press this link, so there is one
  // way in, and it is there for keyboards and screen readers too.
  const playRef = useRef<HTMLAnchorElement>(null)
  const sunLabel = useRef<HTMLSpanElement>(null)
  const space = useRef<HTMLDivElement>(null)
  const play = useCallback(() => playRef.current?.click(), [])

  const byKeyboard = useLastInput()
  const buttons = useRef<(HTMLButtonElement | null)[]>([])
  const lastOpen = useRef<SectionId | null>(null)
  const [visited, setVisited] = useState(false) // opened a section on this visit

  // Explains the planets on the first visit; afterwards only when asked.
  const guideSeen = useClientValue(isGuideSeen)
  const [guideAsked, setGuideAsked] = useState<boolean | null>(null)
  const guide = !section && (guideAsked ?? guideSeen === false)

  const guideButton = useRef<HTMLButtonElement>(null)

  const closeGuide = useCallback(() => {
    setGuideAsked(false)

    // Its rows go without a leave or a blur: let go of what they pointed out,
    // and do not leave the keyboard nowhere.
    setFocused(null)
    if (document.activeElement?.closest('.guide')) guideButton.current?.focus({ preventScroll: true })

    try {
      localStorage.setItem(GUIDE_SEEN, 'yes')
    } catch {
      // It will introduce itself again, then.
    }
  }, [])

  const open = useCallback(
    (id: SectionId) => {
      setVisited(true)
      closeGuide()
      setFocused(null)
      openSection(id)
    },
    [openSection, closeGuide]
  )

  useEffect(() => {
    const left = lastOpen.current

    lastOpen.current = section

    // The panel takes the focus with it: return it to the planet's button.
    const active = document.activeElement
    const adrift = active === document.body || active?.closest('.panel')

    if (!section && left && adrift) buttons.current[indexOf(left)]?.focus({ preventScroll: true })
  }, [section])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const numbered = PLANETS[Number(e.key) - 1]

      if (numbered) open(numbered.id)
      if (e.key === '0' && !section) play()
      if (e.key === 'Escape' && guide) closeGuide()
      if (!section) return
      if (e.key === 'Escape') closeSection()
      if (e.key in STEPS) open(PLANETS.at((indexOf(section) + STEPS[e.key]) % PLANETS.length)!.id)
    }

    window.addEventListener('keydown', onKey)

    return () => window.removeEventListener('keydown', onKey)
  }, [section, open, closeSection, play, guide, closeGuide])

  const system = (
    <SolarSystem
      key={phone ? 'phone' : 'desktop'}
      scene={!!webgl && (!phone || !!capablePhone)}
      labels={phone ? undefined : buttons}
      section={section}
      preview={preview}
      onOpen={open}
      onHover={hover}
      onPlay={play}
      sunLabel={phone ? undefined : sunLabel}
      space={phone ? space : undefined}
    />
  )

  // On phones it stays, behind the sheet: its leaving would resize the planets'
  // space, and cut short the flight to the one that opens.
  const invitation = (phone || !section) && (
    <Link
      ref={playRef}
      href='/play'
      className='sun-hint'
      onFocus={() => byKeyboard() && focus(SUN)}
      onBlur={() => focus(null)}
      onPointerEnter={() => focus(SUN)}
      onPointerLeave={() => focus(null)}
    >
      Something hides behind the Sun.{' '}
      {phone ? (
        <b>Take a look</b>
      ) : (
        <span>
          Press <kbd>0</kbd>
        </span>
      )}
    </Link>
  )

  const guidePopover = ready && guide && (
    <Guide phone={phone} onOpen={open} onPlay={play} onPoint={focus} onClose={closeGuide} />
  )

  // The drawer stays a moment to leave; a modal sheet must go at once.
  const lingering = useLingering(section, 250)
  const shown = phone ? section : lingering

  // Labels wait for the camera: on its way home, most planets are out of frame.
  const flyingHome = useLingering(section, 900) !== null && !section

  return (
    <div
      className='hero'
      data-open={section ? '' : undefined}
      data-flying-home={flyingHome ? '' : undefined}
      data-guide={guide ? '' : undefined}
    >
      <div className='topbar'>
        <Clock />
        {!phone && <ContactLinks links={links} />}
        {ready && (
          <button
            ref={guideButton}
            type='button'
            className='btn'
            aria-expanded={guide}
            onClick={() => (guide ? closeGuide() : setGuideAsked(true))}
          >
            Guide
          </button>
        )}
        <ThemeToggle />
      </div>
      <div className='hero-text'>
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

      {!phone && guidePopover}

      {ready && phone && (
        <>
          {system}
          <div ref={space} className='system-space' />
          <div className='dock'>
            {guidePopover}
            <div className='planet-grid'>
              {PLANETS.map((planet, i) => (
                <button
                  key={planet.id}
                  ref={el => {
                    buttons.current[i] = el
                  }}
                  type='button'
                  aria-label={`Open ${planet.section}: ${planet.teaser}`}
                  onClick={() => open(planet.id)}
                >
                  <PlanetDisc planet={planet} />
                  {planet.section}
                </button>
              ))}
            </div>
          </div>
          {invitation}
          <div className='phone-links'>
            <ContactLinks links={links} />
          </div>
        </>
      )}

      {ready && !phone && (
        <>
          <div className='planet-labels'>
            {PLANETS.map((planet, i) => (
              <PlanetButton
                key={planet.id}
                ref={el => {
                  buttons.current[i] = el
                }}
                planet={planet}
                previewed={preview === i}
                byKeyboard={byKeyboard}
                onOpen={() => open(planet.id)}
                onPreview={on => focus(on ? i : null)}
              />
            ))}
          </div>
          {system}
          <PlanetName section={section} />
          <span ref={sunLabel} className='sun-label' data-on={preview === SUN ? '' : undefined} aria-hidden='true'>
            Play Out of Orbit
          </span>
          <div className='hints'>
            {!section && !visited && (
              <p className='hint'>
                Pick a planet, or press <kbd>1</kbd>–<kbd>6</kbd>
              </p>
            )}
            {invitation}
          </div>
        </>
      )}

      <p className='credit'>
        Planet textures:{' '}
        <a href='https://www.solarsystemscope.com/textures/' rel='noopener'>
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
