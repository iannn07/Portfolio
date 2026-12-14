import type { Ref } from 'react'
import type { Planet } from '@/constants/solarSystem'

interface Props {
  ref: Ref<HTMLButtonElement>
  planet: Planet
  previewed: boolean
  byKeyboard: () => boolean // how the visitor last acted
  onOpen: () => void
  onPreview: (on: boolean) => void
}

/** A planet's label over the scene. Hover or keyboard focus shows its teaser. */
export default function PlanetButton(props: Props) {
  const { ref, planet, previewed, byKeyboard, onOpen, onPreview } = props
  return (
    <button
      ref={ref}
      type="button"
      className="planet-label"
      aria-label={`Open ${planet.section}: ${planet.teaser}`}
      onClick={onOpen}
      onPointerEnter={(e) => onPreview(e.pointerType !== 'touch')}
      onPointerLeave={() => onPreview(false)}
      // Focus that returns after a mouse close must not open the preview, and
      // browsers call that focus :focus-visible too.
      onFocus={() => onPreview(byKeyboard())}
      onBlur={() => onPreview(false)}
    >
      {planet.section}
      {previewed && <span>{planet.teaser}</span>}
    </button>
  )
}
