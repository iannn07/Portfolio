'use client'

import { useEffect } from 'react'
import dynamic from 'next/dynamic'
import Clock from '@/components/solar/Clock'
import ContactLinks from '@/components/solar/ContactLinks'
import OrbitalNav from '@/components/solar/OrbitalNav'
import SectionPanel from '@/components/solar/SectionPanel'
import ThemeToggle from '@/components/solar/ThemeToggle'
import { HERO } from '@/contents/portfolio'
import { useClientValue, useMediaQuery } from '@/hooks/use-client-value'
import { useSectionHash } from '@/hooks/use-section-hash'
import type { SocialLinks } from '@/lib/contact-links'
import { hasWebGL } from '@/lib/webgl'

const SolarScene = dynamic(() => import('@/components/three/SolarScene'), {
  ssr: false,
})

export default function HomepageClient({ links }: { links: SocialLinks }) {
  const { section, openSection, closeSection } = useSectionHash()
  const phone = useMediaQuery('(max-width: 959px)')
  const webgl = useClientValue(hasWebGL)
  const ready = phone !== undefined // false while rendering on the server
  const flat = phone || !webgl

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Reading further down the page, the panel is out of sight: leave it be.
      if (e.key === 'Escape' && window.scrollY < window.innerHeight)
        closeSection()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [closeSection])

  return (
    <div className="hero" data-open={section ? '' : undefined}>
      {ready && flat && <OrbitalNav onOpen={openSection} />}
      {ready && !flat && <SolarScene section={section} onOpen={openSection} />}
      <div className="topbar">
        <Clock />
        <ContactLinks links={links} />
        <ThemeToggle />
      </div>
      <div className="hero-text">
        <h1>
          {HERO.name[0]} <br />
          {HERO.name[1]}
        </h1>
        <p>{HERO.role}</p>
      </div>
      {section && ready && (
        <SectionPanel id={section} phone={phone} onClose={closeSection} />
      )}
    </div>
  )
}
