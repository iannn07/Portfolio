import '@testing-library/jest-dom/vitest'
import { beforeEach, vi } from 'vitest'

// jsdom has no matchMedia. Queries match nothing unless a test says otherwise.
beforeEach(() => {
  window.matchMedia = vi.fn((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn()
  }))

  // jsdom logs "not implemented" here; null is what a browser without WebGL returns.
  HTMLCanvasElement.prototype.getContext = vi.fn(() => null) as never
})

// jsdom has neither observers nor modal dialogs.
class NoopObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return []
  }
}
vi.stubGlobal('ResizeObserver', NoopObserver)
vi.stubGlobal('IntersectionObserver', NoopObserver)

HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
  this.open = true
}
