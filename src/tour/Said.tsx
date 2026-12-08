const SENTENCE = /[^。！？!?]+[。！？!?]*/g
const CLAUSE = /[^，、；：,;:]+[，、；：,;:]*/g

/**
 * Text split into sentences and clauses that each stay on one line when they can,
 * so a narrow bubble breaks after a full stop or a comma instead of leaving one character alone.
 */
export function Said({ text }: { text: string }) {
  const sentences = text.match(SENTENCE) ?? [text]
  return (
    <>
      {sentences.map((s, k) => (
        <span key={k} className="t-s">
          {(s.match(CLAUSE) ?? [s]).map((c, j) => (
            <span key={j} className="t-c">
              {c}
            </span>
          ))}
        </span>
      ))}
    </>
  )
}
