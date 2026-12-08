import { useSyncExternalStore } from 'react'

/** Tiny hash router: works from any static host and from file paths. */

function subscribe(cb: () => void) {
  window.addEventListener('hashchange', cb)
  return () => window.removeEventListener('hashchange', cb)
}

const snapshot = () => decodeURI(location.hash.replace(/^#/, '')) || '/'

export function useRoute(): string {
  return useSyncExternalStore(subscribe, snapshot, () => '/')
}

export function go(path: string, replace = false) {
  if (snapshot() === path) return
  if (replace) {
    history.replaceState(null, '', `#${path}`)
    window.dispatchEvent(new HashChangeEvent('hashchange'))
  } else {
    location.hash = path
  }
}

export const segments = (path: string) => path.split(/[/?]/).filter(Boolean)
