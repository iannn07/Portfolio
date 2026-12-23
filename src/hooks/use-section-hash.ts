import { useSyncExternalStore } from 'react'

import { PLANETS, type SectionId } from '@/constants/solarSystem'

const CHANGED = 'sectionchange' // pushState and replaceState fire no event

const subscribe = (onChange: () => void) => {
  const events = ['popstate', 'hashchange', CHANGED]

  events.forEach(e => window.addEventListener(e, onChange))

  return () => events.forEach(e => window.removeEventListener(e, onChange))
}

const read = (): SectionId | null => {
  const hash = window.location.hash.slice(1)

  return PLANETS.find(p => p.id === hash)?.id ?? null
}

const changed = () => window.dispatchEvent(new Event(CHANGED))

let closing = false // back() is asynchronous; a second one would leave the site

function openSection(id: SectionId) {
  if (closing) {
    // Let the last section finish closing, or its back() would undo this one.
    window.addEventListener('popstate', () => openSection(id), { once: true })

    return
  }

  const current = read()

  if (current === id) return

  // Switching sections replaces the entry, so one Back always closes the panel.
  if (current) {
    // Not the whole state: Next ignores updates that carry its own keys.
    const { openedHere } = window.history.state ?? {}

    window.history.replaceState({ openedHere }, '', `#${id}`)
  } else window.history.pushState({ openedHere: true }, '', `#${id}`)
  changed()
}

function closeSection() {
  if (closing || !read()) return

  if (window.history.state?.openedHere) {
    closing = true
    window.addEventListener('popstate', () => (closing = false), { once: true })
    window.history.back()

    return
  }

  // Arrived on a deep link: going back would leave the site.
  const { pathname, search } = window.location

  window.history.replaceState(null, '', pathname + search)
  changed()
}

/** The open section lives in the address, so links and Back just work. */
export function useSectionHash() {
  const section = useSyncExternalStore(subscribe, read, () => null)

  return { section, openSection, closeSection }
}
