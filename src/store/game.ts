import { create } from 'zustand'
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware'
import type { Species } from '../data/pets'
import { evaluateAchievements, ensureQuests, makeFx, newProfile, normalizeRoot, type Fx } from './logic'
import type { Profile, RootData } from './types'
import { useUi } from './ui'

export const STORAGE_KEY = 'pinyin-metro-v1'
export const MAX_PROFILES = 6

export interface GameStore {
  data: RootData
  /** Run a change on the current child's profile, then check achievements. */
  act<T>(fn: (p: Profile, fx: Fx) => T): T
  addProfile(input: { name: string; avatar: string; species: Species; petName: string }): string
  selectProfile(id: string | null): void
  removeProfile(id: string): void
  /** Edit any profile (parent centre). Achievements are not re-checked. */
  editProfile(id: string, fn: (p: Profile) => void): void
  replaceData(data: RootData): void
}

const empty = (): RootData => ({ version: 1, profiles: {}, order: [], currentId: null })

// Private browsing or a full disk must never crash the game.
const safeStorage: StateStorage = {
  getItem: (k) => {
    try {
      return localStorage.getItem(k)
    } catch {
      return null
    }
  },
  setItem: (k, v) => {
    try {
      localStorage.setItem(k, v)
    } catch {
      // ignore
    }
  },
  removeItem: (k) => {
    try {
      localStorage.removeItem(k)
    } catch {
      // ignore
    }
  },
}

export const useGame = create<GameStore>()(
  persist(
    (set, get) => ({
      data: empty(),

      act<T>(fn: (p: Profile, fx: Fx) => T): T {
        const { data } = get()
        const id = data.currentId
        const current = id ? data.profiles[id] : undefined
        if (!id || !current) throw new Error('no child selected')
        const draft = structuredClone(current)
        const fx = makeFx()
        ensureQuests(draft, fx)
        const result = fn(draft, fx)
        evaluateAchievements(draft, fx)
        set({ data: { ...data, profiles: { ...data.profiles, [id]: draft } } })
        if (fx.out.length) useUi.getState().celebrate(fx.out)
        return result
      },

      addProfile(input) {
        const p = newProfile(input)
        const { data } = get()
        set({ data: { ...data, profiles: { ...data.profiles, [p.id]: p }, order: [...data.order, p.id], currentId: p.id } })
        void navigator.storage?.persist?.().catch(() => {})
        return p.id
      },

      selectProfile(id) {
        const { data } = get()
        if (id && !data.profiles[id]) return
        set({ data: { ...data, currentId: id } })
      },

      removeProfile(id) {
        const { data } = get()
        const profiles = { ...data.profiles }
        delete profiles[id]
        set({
          data: {
            ...data,
            profiles,
            order: data.order.filter((x) => x !== id),
            currentId: data.currentId === id ? null : data.currentId,
          },
        })
      },

      editProfile(id, fn) {
        const { data } = get()
        const current = data.profiles[id]
        if (!current) return
        const draft = structuredClone(current)
        fn(draft)
        set({ data: { ...data, profiles: { ...data.profiles, [id]: draft } } })
      },

      replaceData(next) {
        set({ data: normalizeRoot(next) })
      },
    }),
    {
      name: STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => safeStorage),
      partialize: (s) => ({ data: s.data }),
      merge: (persisted, current) => ({
        ...current,
        data: normalizeRoot((persisted as { data?: unknown } | undefined)?.data),
      }),
    },
  ),
)

const pickProfile = (s: GameStore) => (s.data.currentId ? s.data.profiles[s.data.currentId] : undefined)

/** The current child's profile, or undefined on the profile picker. */
export const useMaybeProfile = () => useGame(pickProfile)

/** The current child's profile (only inside screens that require one). */
export function useProfile(): Profile {
  const p = useGame(pickProfile)
  if (!p) throw new Error('no child selected')
  return p
}

export const act = <T>(fn: (p: Profile, fx: Fx) => T): T => useGame.getState().act(fn)
