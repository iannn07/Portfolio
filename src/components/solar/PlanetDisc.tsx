import type { Planet } from '@/constants/solarSystem'

/** A planet as a small picture beside its name. */
export default function PlanetDisc({ planet }: { planet: Planet }) {
  return (
    <span className='planet-disc' data-ring={planet.ring ? '' : undefined} aria-hidden='true'>
      <i style={{ background: planet.gradient }} />
    </span>
  )
}
