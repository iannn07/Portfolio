import { PLANETS, type SectionId } from '@/constants/solarSystem'
import SectionBody from './SectionBody'

interface Props {
  id: SectionId
  phone: boolean
  onClose: () => void
}

/** A side drawer beside the scene, or a bottom sheet on phones. */
export default function SectionPanel({ id, phone, onClose }: Props) {
  const index = PLANETS.findIndex((p) => p.id === id)
  const { planet, section } = PLANETS[index]

  const content = (
    <>
      <div className="panel-bar">
        <span>
          {planet}, {index + 1} of {PLANETS.length}
        </span>
        <button type="button" className="btn" onClick={onClose}>
          Close {!phone && <kbd>Esc</kbd>}
        </button>
      </div>
      {/* Remounting per section starts each one at the top. */}
      <div className="panel-body" key={id}>
        <h2 id="panel-title">{section}</h2>
        <SectionBody id={id} />
      </div>
    </>
  )

  if (!phone)
    return (
      <aside className="panel drawer" aria-labelledby="panel-title">
        {content}
      </aside>
    )

  return (
    <>
      <div className="scrim" onClick={onClose} />
      <div className="panel sheet" role="dialog" aria-labelledby="panel-title">
        {content}
      </div>
    </>
  )
}
