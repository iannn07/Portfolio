import { useState } from 'react'

import { PLANETS, type SectionId } from '@/constants/solarSystem'

/** The open planet's own name: it rises on arrival, and leaves upward. */
export default function PlanetName({ section }: { section: SectionId | null }) {
  const [names, setNames] = useState({ now: section, before: section })
  const [arrived, setArrived] = useState(false)

  if (names.now !== section) {
    // A name skipped before it rose has nothing to leave: it would flash.
    setNames({ now: section, before: arrived ? names.now : null })
    setArrived(false)
  }

  return [names.before, names.now].map((id, i) => {
    const leaving = i === 0
    const planet = PLANETS.find(p => p.id === id)

    if (!planet || (leaving && id === names.now)) return null

    return (
      <p
        key={`${leaving ? 'leaving' : 'here'}-${id}`}
        className='planet-name'
        data-leaving={leaving ? '' : undefined}
        aria-hidden='true'
        onAnimationStart={leaving ? undefined : () => setArrived(true)}
      >
        <span>
          <b>{planet.planet}</b>
        </span>
        {planet.section}
      </p>
    )
  })
}
