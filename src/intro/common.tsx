import { useState } from 'react'
import { Icon, Pic } from '../components/art'
import { zonesOf } from '../data/strokes'
import { sylText } from '../lib/items'
import type { Line, Parted, Sound } from './content'
import { Block, Choice, House, Syl, Tap, ToneMark } from './kit'
import type { StepApi } from './types'
import { partsOf, shuffle, TONE_NAME, tokenText, useChoice } from './util'

/** 哪个是拼音？ The pinyin, the 汉字 or the picture. */
export function WhichPinyin({ api, word, sayRight, sayWrong }: { api: StepApi; word: Sound; sayRight: Line; sayWrong: (k: string) => Line }) {
  const [keys] = useState(() => shuffle(['py', 'hz', 'pic']))
  return (
    <Choice
      api={api}
      keys={keys}
      right="py"
      sayRight={sayRight}
      sayWrong={sayWrong}
      className="ix-which"
      label={(k) => (k === 'py' ? sylText(word.id) : k === 'hz' ? (word.hz ?? '') : '图画')}
      render={(k) =>
        k === 'py' ? (
          <Syl id={word.id} className="ix-opt-py" />
        ) : k === 'hz' ? (
          <span className="ix-hz ix-opt-hz">{word.hz}</span>
        ) : (
          <Pic e={word.pic ?? ''} className="ix-opt-pic" />
        )
      }
    />
  )
}

/** {ba4}，哪一块是声母？ The two blocks stay in their real order and get their colours once answered. */
export function BlockCheck({ api, word, want, sayRight, sayWrong }: { api: StepApi; word: Parted; want: 'ini' | 'fin'; sayRight: Line; sayWrong: Line }) {
  const { ini, fin } = partsOf(word)
  const shown = api.isDone
  return (
    <div className="ix-blockcheck">
      <Tap className={api.now?.tag === 'whole' ? 'ix-qsyl on' : 'ix-qsyl'} label={sylText(word.id)} onTap={() => void api.say(`{${word.id}}`, 'whole')}>
        <Syl id={word.id} color={shown} />
        <Icon name="speaker-high-fill" />
      </Tap>
      <Choice
        api={api}
        keys={['ini', 'fin']}
        right={want}
        sayRight={sayRight}
        sayWrong={sayWrong}
        className="ix-blockopts"
        label={(k) => (k === 'ini' ? ini : fin)}
        render={(k) => (
          <Block kind={shown ? (k as 'ini' | 'fin') : 'plain'} label={shown ? (k === 'ini' ? '声母' : '韵母') : undefined}>
            {k === 'ini' ? <span className="py">{ini}</span> : <Syl text={fin} ini={false} />}
          </Block>
        )}
      />
    </div>
  )
}

/** {ma1}，声母是哪个？ Written options; the first one in the data is right. */
export function PartPick({ api, id, part, options, sayRight, sayWrong }: { api: StepApi; id: string; part: 'ini' | 'fin'; options: readonly string[]; sayRight: Line; sayWrong: Line }) {
  const [keys] = useState(() => shuffle(options))
  const shown = api.isDone
  return (
    <div className="ix-partpick">
      <Tap className={api.now?.tag === 'whole' ? 'ix-qsyl on' : 'ix-qsyl'} label={sylText(id)} onTap={() => void api.say(`{${id}}`, 'whole')}>
        <Syl id={id} color={shown} />
        <Icon name="speaker-high-fill" />
      </Tap>
      <Choice
        api={api}
        keys={keys}
        right={options[0]}
        sayRight={sayRight}
        sayWrong={sayWrong}
        className="ix-blockopts"
        label={(k) => k}
        render={(k, st) => (
          <Block kind={st === 'right' ? part : 'plain'} label={st === 'right' ? (part === 'ini' ? '声母' : '韵母') : undefined}>
            <Syl text={k} ini={false} />
          </Block>
        )}
      />
    </div>
  )
}

/** 听一听，这是几声？ */
export function ToneCheck({ api, word, tone, sayRight, sayWrong }: { api: StepApi; word: Sound; tone: number; sayRight: Line; sayWrong: Line }) {
  const playing = api.now?.tag === 'listen' || (api.now?.tag === 'intro' && api.now.seg === 1)
  return (
    <div className="ix-tonecheck">
      <Tap className={playing ? 'ix-listen playing' : 'ix-listen'} label="再听一遍" onTap={() => void api.say(word.say, 'listen')}>
        {api.isDone ? <Syl id={word.id} /> : <Icon name="ear-fill" />}
        <span className="ix-listen-wave" aria-hidden="true" />
      </Tap>
      <Choice
        api={api}
        keys={['1', '2', '3', '4']}
        right={String(tone)}
        sayRight={sayRight}
        sayWrong={sayWrong}
        className="ix-toneopts"
        label={(k) => TONE_NAME[+k]}
        render={(k) => (
          <>
            <ToneMark tone={+k as 1 | 2 | 3 | 4} className="ix-opt-mark" />
            <span className="ix-opt-name">{TONE_NAME[+k]}</span>
          </>
        )}
      />
    </div>
  )
}

/** Which floor of 四线三格 does the letter reach? */
export function GridCheck({ api, letter, answer, sayRight, sayWrong }: { api: StepApi; letter: string; answer: number; sayRight: Line; sayWrong: Line }) {
  const c = useChoice(api, { right: (k) => k === String(answer), sayRight, sayWrong })
  return (
    <div className="ix-gridcheck">
      <House
        letters={[letter]}
        draw
        zones={c.got !== null ? zonesOf(letter) : undefined}
        floors={{ state: (z) => c.state(String(z)), onPick: (z) => c.pick(String(z)), ok: answer }}
      />
    </div>
  )
}

/** [m]，{a3}，拼一拼，是哪个？ */
export function BlendCheck({
  api,
  ini,
  fin,
  answer,
  options,
  sayRight,
  sayWrong,
}: {
  api: StepApi
  ini: string
  fin: string
  answer: string
  options: readonly string[]
  sayRight: Line
  sayWrong: Line
}) {
  const [keys] = useState(() => shuffle(options))
  const seg = api.now?.tag === 'intro' || api.now?.tag === 'pair' ? api.now.seg : -1
  const pairSay = api.now?.tag === 'pair'
  return (
    <div className="ix-blendcheck">
      <Tap className="ix-pair" label="听一听" onTap={() => void api.say([`[${ini}]`, `{${fin}}`], 'pair')}>
        <Block kind="ini" className={(pairSay ? seg === 0 : api.now?.tag === 'intro' && seg === 0) ? 'lit' : ''}>
          <span className="py">{ini}</span>
        </Block>
        <span className="ix-plus" aria-hidden="true">
          +
        </span>
        <Block kind="fin" className={pairSay && seg === 1 ? 'lit' : ''}>
          <Syl text={tokenText(undefined, fin)} ini={false} />
        </Block>
        <span className="ix-pair-ear" aria-hidden="true">
          <Icon name="speaker-high-fill" />
        </span>
      </Tap>
      <Choice
        api={api}
        keys={keys}
        right={answer}
        sayRight={sayRight}
        sayWrong={sayWrong}
        className="ix-sylopts"
        label={(k) => sylText(k)}
        render={(k) => <Syl id={k} />}
      />
    </div>
  )
}
