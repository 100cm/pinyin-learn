import { useState } from 'react'
import { GridCheck } from '../common'
import { GRID } from '../content'
import { Choice, House, Tap } from '../kit'
import type { StepApi } from '../types'
import { FLOORS, shuffle } from '../util'

type P = { api: StepApi }

const introSeg = (api: StepApi) => (api.now?.tag === 'intro' ? api.now.seg : -1)

export function HouseStep({ api }: P) {
  const { floors } = GRID.house
  const [seen, setSeen] = useState<number[]>([])
  const seg = introSeg(api)
  const tag = api.now?.tag ?? ''
  const cur = tag.startsWith('floor') ? +tag.slice(5) : null
  return (
    <div className="ix-housestep">
      <House
        className={seg === 1 ? 'lines' : ''}
        zones={cur !== null ? [cur] : seg === 1 ? [0, 1, 2] : []}
        floors={{
          state: (z) => (cur === z ? 'lit' : seen.includes(z) ? 'seen' : !seen.length && z === 0 && (api.reached >= 2 || api.nudge > 0) ? 'hint' : undefined),
          onPick: (z) => {
            const now = seen.includes(z) ? seen : [...seen, z]
            setSeen(now)
            if (now.length >= floors.length) api.done()
            void api.say(floors[z].say, `floor${z}`)
          },
        }}
      />
    </div>
  )
}

function Letters({ api, letters, sayTap, zones }: { api: StepApi; letters: string[]; sayTap: string; zones: number[] }) {
  const [replay, setReplay] = useState(0)
  return (
    <Tap
      className="ix-housetap"
      label={letters.join(' ')}
      onTap={() => {
        setReplay((r) => r + 1)
        void api.say(sayTap, 'letters')
      }}
    >
      <House letters={letters} zones={api.reached >= 0 ? zones : []} draw replay={replay} />
    </Tap>
  )
}

export function Middle({ api }: P) {
  const m = GRID.middle
  return <Letters api={api} letters={m.letters} sayTap={m.sayTap} zones={[1]} />
}

export function Tall({ api }: P) {
  const m = GRID.tall
  return <Letters api={api} letters={m.letters} sayTap={m.sayTap} zones={[0, 1]} />
}

export function Tail({ api }: P) {
  const m = GRID.tail
  return <Letters api={api} letters={m.letters} sayTap={m.sayTap} zones={[1, 2]} />
}

export function Check1({ api }: P) {
  const c = GRID.check1
  return <GridCheck api={api} letter={c.letter} answer={c.answer} sayRight={c.sayRight} sayWrong={c.sayWrong} />
}

export function Check2({ api }: P) {
  const c = GRID.check2
  return <GridCheck api={api} letter={c.letter} answer={c.answer} sayRight={c.sayRight} sayWrong={c.sayWrong} />
}

/** Three little houses: which [a] lives in the right floor? */
export function Check3({ api }: P) {
  const c = GRID.check3
  const [keys] = useState(() => shuffle(['-1', '0', '1']))
  return (
    <Choice
      api={api}
      keys={keys}
      right="0"
      sayRight={c.sayRight}
      sayWrong={c.sayWrong}
      className="ix-houseopts"
      label={(k) => `${c.letter} 在${FLOORS[+k + 1]}`}
      render={(k, st) => <House letters={[c.letter]} dy={+k} roof={false} labels={false} zones={st === 'right' ? [1] : undefined} />}
    />
  )
}

export function Bye({ api }: P) {
  const { letters } = GRID.bye
  const seg = introSeg(api)
  return (
    <div className="ix-housestep">
      <House letters={letters} draw zones={seg === 0 ? [0, 2] : seg === 1 ? [1] : []} />
    </div>
  )
}
