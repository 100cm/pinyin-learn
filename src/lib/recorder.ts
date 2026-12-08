import { useEffect, useRef, useState } from 'react'
import { stopSpeech } from './audio'

export type RecState = 'idle' | 'recording' | 'ready' | 'denied'

export const canRecord = () =>
  typeof window !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof window.MediaRecorder !== 'undefined'

/** Record a few seconds from the microphone and play it back (跟读). */
export function useRecorder(maxMs = 3000, onRecorded?: () => void) {
  const [state, setState] = useState<RecState>('idle')
  const url = useRef<string | null>(null)
  const rec = useRef<MediaRecorder | null>(null)
  const stream = useRef<MediaStream | null>(null)
  const timer = useRef(0)
  const player = useRef<HTMLAudioElement | null>(null)
  const cb = useRef(onRecorded)
  useEffect(() => {
    cb.current = onRecorded
  })

  const release = () => {
    clearTimeout(timer.current)
    stream.current?.getTracks().forEach((t) => t.stop())
    stream.current = null
  }

  useEffect(
    () => () => {
      release()
      if (rec.current?.state === 'recording') rec.current.stop()
      player.current?.pause()
      if (url.current) URL.revokeObjectURL(url.current)
    },
    [],
  )

  const play = () => {
    if (!url.current) return
    stopSpeech()
    player.current?.pause()
    player.current = new Audio(url.current)
    void player.current.play().catch(() => {})
  }

  const stop = () => {
    if (rec.current?.state === 'recording') rec.current.stop()
  }

  const start = async () => {
    if (state === 'recording') return stop()
    stopSpeech()
    player.current?.pause()
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
    } catch {
      setState('denied')
      return
    }
    const chunks: Blob[] = []
    const r = new MediaRecorder(stream.current)
    rec.current = r
    r.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data)
    }
    r.onstop = () => {
      release()
      if (!chunks.length) return setState('idle')
      if (url.current) URL.revokeObjectURL(url.current)
      url.current = URL.createObjectURL(new Blob(chunks, { type: r.mimeType || 'audio/webm' }))
      setState('ready')
      cb.current?.()
      play()
    }
    r.start()
    setState('recording')
    timer.current = window.setTimeout(stop, maxMs)
  }

  return { state, start, stop, play }
}
