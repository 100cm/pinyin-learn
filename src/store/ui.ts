import { create } from 'zustand'
import type { Celebration } from './types'

export interface Toast {
  id: number
  text: string
  emoji?: string
}

export interface UiStore {
  /** Celebrations waiting to be shown one by one. */
  queue: Celebration[]
  toasts: Toast[]
  /** Parent gate passed until this time. */
  parentUntil: number
  /** An activity is running: celebrations and breaks wait until it ends. */
  busy: boolean
  setBusy(v: boolean): void
  celebrate(list: Celebration[]): void
  nextCelebration(): void
  toast(text: string, emoji?: string): void
  dropToast(id: number): void
  unlockParent(minutes?: number): void
  lockParent(): void
}

let toastSeq = 1

export const useUi = create<UiStore>()((set) => ({
  queue: [],
  toasts: [],
  parentUntil: 0,
  busy: false,
  setBusy: (busy) => set({ busy }),
  celebrate: (list) => set((s) => ({ queue: [...s.queue, ...list] })),
  nextCelebration: () => set((s) => ({ queue: s.queue.slice(1) })),
  toast: (text, emoji) => set((s) => ({ toasts: [...s.toasts.slice(-2), { id: toastSeq++, text, emoji }] })),
  dropToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
  unlockParent: (minutes = 10) => set({ parentUntil: Date.now() + minutes * 60000 }),
  lockParent: () => set({ parentUntil: 0 }),
}))

export const toast = (text: string, emoji?: string) => useUi.getState().toast(text, emoji)
