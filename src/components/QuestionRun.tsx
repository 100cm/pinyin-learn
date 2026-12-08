import type { Question } from '../lib/questions'
import { useSession, type SessionMode, type SessionResult } from '../lib/session'
import { Activity } from './Activity'
import { QuestionView, type Variant } from './QuestionView'

/** A full-screen run through a fixed list of questions. Remount (new key) to restart. */
export function QuestionRun({
  questions,
  mode,
  variant = 'plain',
  title,
  emoji,
  bg,
  onExit,
  onDone,
}: {
  questions: Question[]
  mode: SessionMode
  variant?: Variant
  title: string
  emoji?: string
  bg?: string
  onExit: () => void
  onDone: (r: SessionResult) => void
}) {
  const s = useSession(questions, mode, onDone)
  return (
    <Activity title={title} emoji={emoji} value={s.value} max={s.max} combo={mode === 'game' ? s.combo : 0} bg={bg} onExit={onExit} className={`run run-${variant}`}>
      {s.q && <QuestionView s={s} variant={variant} />}
    </Activity>
  )
}
