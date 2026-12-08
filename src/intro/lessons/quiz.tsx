import { Pic, Tile } from '../../components/art'
import { INTRO_META, type IntroId } from '../../data/intro'
import { BlendCheck, GridCheck, PartPick, ToneCheck, WhichPinyin } from '../common'
import { QUIZ } from '../content'
import type { StepApi } from '../types'

type P = { api: StepApi }

/** Which lesson each question comes from. */
const FROM: IntroId[] = ['what', 'parts', 'tones', 'grid', 'blend', 'parts']

export function Start({ api }: P) {
  const lit = api.now?.tag === 'intro' && api.now.seg === 1
  return (
    <div className="ix-qstart">
      <span className="ix-qstart-pic" aria-hidden="true">
        <Pic e="📝" />
      </span>
      <div className={lit ? 'ix-qdots lit' : 'ix-qdots'} aria-hidden="true">
        {FROM.map((id, k) => {
          const m = INTRO_META.find((x) => x.id === id)!
          return (
            <span key={k} className="ix-qdot" style={{ animationDelay: `${k * 0.12}s` }}>
              <Tile tone={m.tone}>
                <Pic e={m.emoji} />
              </Tile>
              <b>{k + 1}</b>
            </span>
          )
        })}
      </div>
    </div>
  )
}

export function Q1({ api }: P) {
  const q = QUIZ.q1
  return <WhichPinyin api={api} word={q.word} sayRight={q.sayRight} sayWrong={() => q.sayWrong} />
}

export function Q2({ api }: P) {
  const q = QUIZ.q2
  return <PartPick api={api} id={q.id} part={q.part} options={q.options} sayRight={q.sayRight} sayWrong={q.sayWrong} />
}

export function Q3({ api }: P) {
  const q = QUIZ.q3
  return <ToneCheck api={api} word={q.word} tone={q.tone} sayRight={q.sayRight} sayWrong={q.sayWrong} />
}

export function Q4({ api }: P) {
  const q = QUIZ.q4
  return <GridCheck api={api} letter={q.letter} answer={q.answer} sayRight={q.sayRight} sayWrong={q.sayWrong} />
}

export function Q5({ api }: P) {
  const q = QUIZ.q5
  return <BlendCheck api={api} ini={q.ini} fin={q.fin} answer={q.answer} options={q.options} sayRight={q.sayRight} sayWrong={q.sayWrong} />
}

export function Q6({ api }: P) {
  const q = QUIZ.q6
  return <PartPick api={api} id={q.id} part={q.part} options={q.options} sayRight={q.sayRight} sayWrong={q.sayWrong} />
}
