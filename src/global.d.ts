declare global {
  interface Window {
    /** Set by the end-to-end tests: marks correct options with data-ok. */
    __E2E__?: boolean
    /** E2E only: let guided tours and how-to cards show (they're skipped under __E2E__). */
    __E2E_TOURS__?: boolean
    /** Narration sentences that had no generated clip (dev and e2e only). */
    __voiceMissing?: string[]
  }
}

export {}
