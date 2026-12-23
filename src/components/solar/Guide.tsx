import { PLANETS, type SectionId } from '@/constants/solarSystem'
import { SUN } from '@/lib/solar-system/view'

import PlanetDisc from './PlanetDisc'

interface Props {
  phone: boolean
  onOpen: (id: SectionId) => void
  onPlay: () => void

  /** Lights up a planet, or the SUN, while its row is under the pointer. */
  onPoint: (index: number | null) => void
  onClose: () => void
}

/** Says what the planets are for. Not modal: the system behind it stays alive. */
export default function Guide({ phone, onOpen, onPlay, onPoint, onClose }: Props) {
  const pointing = (index: number) => ({
    onPointerEnter: () => onPoint(index),
    onPointerLeave: () => onPoint(null),
    onFocus: () => onPoint(index),
    onBlur: () => onPoint(null)
  })

  return (
    <div className='guide' role='dialog' aria-labelledby='guide-title'>
      <p id='guide-title'>This solar system is my portfolio</p>
      <p>{phone ? 'Tap a planet to open a part of it.' : 'Pick a planet to open a part of it.'}</p>
      {/* On phones, the dock below shows the same planets. */}
      <ul hidden={phone}>
        {PLANETS.map((planet, i) => (
          <li key={planet.id}>
            <button type='button' onClick={() => onOpen(planet.id)} {...pointing(i)}>
              <PlanetDisc planet={planet} />
              <span>{planet.planet}</span> <b>{planet.section}</b> <kbd>{i + 1}</kbd>
            </button>
          </li>
        ))}
        <li>
          <button type='button' onClick={onPlay} {...pointing(SUN)}>
            <span className='planet-disc' aria-hidden='true'>
              <i className='sun-disc' />
            </span>
            <span>The Sun</span> <b>A small game</b> <kbd>0</kbd>
          </button>
        </li>
      </ul>
      <button type='button' className='btn' onClick={onClose}>
        Got it
      </button>
    </div>
  )
}
