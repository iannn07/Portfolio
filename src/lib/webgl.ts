let supported: boolean | undefined

/** Checked once: every probe costs the browser a WebGL context. */
export function hasWebGL(): boolean {
  if (supported === undefined) {
    try {
      const gl = document.createElement('canvas').getContext('webgl2')

      supported = !!gl
      gl?.getExtension('WEBGL_lose_context')?.loseContext()
    } catch {
      supported = false
    }
  }

  return supported
}

/** Enough of a phone for the light scene: 4+ cores and no Save-Data. */
export function isCapablePhone(): boolean {
  const { hardwareConcurrency, connection } = navigator as Navigator & {
    connection?: { saveData?: boolean }
  }

  return hardwareConcurrency >= 4 && !connection?.saveData
}
