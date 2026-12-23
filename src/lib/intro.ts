/**
 * The intro's progress, kept on <html data-intro> so that CSS can hold the
 * hero text back before React has loaded. No attribute means no intro.
 */
export type IntroStage =
  | 'waiting' // for the scene to load
  | 'playing'
  | 'name' // the name arrives; labels and hint still to come

export function getIntroStage(): string | undefined {
  return document.documentElement.dataset.intro
}

export function setIntroStage(stage: IntroStage | null) {
  const { dataset } = document.documentElement

  if (stage) dataset.intro = stage
  else delete dataset.intro
}

/**
 * Runs before first paint. Plays once per session, on the dark theme, and
 * never over a deep link or reduced motion. If the visitor acts first, or the
 * scene has not started after 3 seconds, the page stops waiting for it.
 */
export const INTRO_SCRIPT = `(() => {
  try {
    const { dataset } = document.documentElement
    if (
      location.hash ||
      sessionStorage.getItem('intro') ||
      localStorage.getItem('theme') === 'light' ||
      matchMedia('(prefers-reduced-motion: reduce)').matches
    ) return
    sessionStorage.setItem('intro', 'played')
    dataset.intro = 'waiting'
    const stopWaiting = () => {
      if (dataset.intro === 'waiting') delete dataset.intro
    }
    addEventListener('keydown', stopWaiting, { once: true, capture: true })
    addEventListener('pointerdown', stopWaiting, { once: true, capture: true })
    setTimeout(stopWaiting, 3000)
  } catch {}
})()`
