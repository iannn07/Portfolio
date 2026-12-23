import { useEffect, useRef, useState } from 'react'
import { PLANETS, type SectionId } from '@/constants/solarSystem'
import SectionBody from './SectionBody'

interface Props {
  id: SectionId
  phone: boolean
  leaving: boolean
  focusOnOpen: boolean
  onClose: () => void
  onOpen: (id: SectionId) => void
}

/** A side drawer beside the scene, or a modal sheet on phones. */
export default function SectionPanel(props: Props) {
  const { id, phone, leaving, focusOnOpen, onClose, onOpen } = props
  const dialogRef = useRef<HTMLDialogElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const takesFocus = useRef(focusOnOpen) // a deep link leaves it alone

  useEffect(() => {
    if (leaving) return
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
    if (takesFocus.current) closeRef.current?.focus({ preventScroll: true })
    takesFocus.current = true // also when reopened while still leaving
  }, [leaving])

  // The first section arrives with the camera; after that, text swaps at once.
  const [firstId] = useState(id)
  const [walked, setWalked] = useState(false)
  if (!walked && (leaving || id !== firstId)) setWalked(true)

  // Closed before it slid in, the drawer has nothing to leave: it would flash.
  const [arrived, setArrived] = useState(false)
  if (!phone && leaving && !arrived) return null

  const index = PLANETS.findIndex((p) => p.id === id)
  const { planet, section } = PLANETS[index]
  const previous = PLANETS.at(index - 1)!
  const next = PLANETS[(index + 1) % PLANETS.length]

  const content = (
    <>
      <div className="panel-bar">
        <span>
          {planet}, {index + 1} of {PLANETS.length}
        </span>
        <button ref={closeRef} type="button" className="btn" onClick={onClose}>
          Close {!phone && <kbd>Esc</kbd>}
        </button>
      </div>
      {/* Remounting per section starts each one at the top. */}
      <div className="panel-body" key={id}>
        <h2 id="panel-title">{section}</h2>
        <SectionBody id={id} />
      </div>
      <div className="panel-foot">
        <button
          type="button"
          className="btn"
          aria-label={`Previous section: ${previous.section}`}
          onClick={() => onOpen(previous.id)}
        >
          <Chevron d="M10 3 5 8l5 5" />
          {previous.section}
        </button>
        <button
          type="button"
          className="btn"
          aria-label={`Next section: ${next.section}`}
          onClick={() => onOpen(next.id)}
        >
          {next.section}
          <Chevron d="m6 3 5 5-5 5" />
        </button>
      </div>
    </>
  )

  if (!phone)
    return (
      <aside
        className="panel drawer"
        aria-labelledby="panel-title"
        data-walked={walked ? '' : undefined}
        data-leaving={leaving ? '' : undefined}
        inert={leaving}
        onAnimationStart={(e) => {
          if (e.target === e.currentTarget) setArrived(true)
        }}
      >
        {content}
      </aside>
    )

  return (
    <dialog
      ref={dialogRef}
      className="sheet"
      aria-labelledby="panel-title"
      onCancel={(e) => {
        e.preventDefault() // the address decides what is open
        onClose()
      }}
      // A phone's Back gesture can close it without asking first.
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose() // the backdrop
      }}
    >
      <div className="panel">{content}</div>
    </dialog>
  )
}

function Chevron({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}
