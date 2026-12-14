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
