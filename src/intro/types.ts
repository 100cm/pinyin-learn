import type { ComponentType } from 'react'
import type { Line } from './content'

/** What the guide is saying: the tag names the line ('intro' = the step's own line), seg the part. */
export interface Saying {
  tag: string
  seg: number
}

export interface StepApi {
  /** Speak a line and show it in the guide's bubble. Resolves false when interrupted. */
  say: (line: Line, tag?: string) => Promise<boolean>
  /** The step's task is done: 继续 lights up. */
  done: () => void
  /** A check was answered; only the first answer of a step counts (quiz score). */
  answer: (right: boolean) => void
  now: Saying | null
  /** How far the step's own line got: the part playing, or the part count once it finished. -1 before it starts. */
  reached: number
  isDone: boolean
  /** Bumped when 继续 is tapped too early, so the step can show its hint again. */
  nudge: number
}

export interface StepDef {
  id: string
  say: Line
  /** read: 继续 after the line; do: after the task (or a while); check: only after the right answer. */
  kind?: 'read' | 'do' | 'check'
  /** Don't show syllables in the bubble until answered (listening checks). */
  secret?: boolean
  View: ComponentType<{ api: StepApi }>
}
