declare global {
  interface Window {
    /** Set by the end-to-end tests: marks correct options with data-ok. */
    __E2E__?: boolean
  }
}

export {}
