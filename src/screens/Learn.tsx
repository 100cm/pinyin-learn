import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Activity } from '../components/Activity'
import { Icon, Pic } from '../components/art'
import { FourLine } from '../components/FourLine'
import { Btn, Speaker, useSpeaker } from '../components/ui'
import { GROUP_NAMES, LETTER_MAP, letterGroup, type Letter } from '../data/letters'
import { stationOf } from '../data/stations'
import { speak, stopSpeech } from '../lib/audio'
import { TONES, toneItem, type ToneItem } from '../lib/items'
import { exampleSyllables } from '../lib/learn'
import { TONE_NAMES } from '../lib/pinyin'
import { canRecord, useRecorder } from '../lib/recorder'
import { go } from '../lib/router'
import { sfx } from '../lib/sfx'
import { letterWordSay, markupText } from '../lib/text'
import { act, useProfile } from '../store/game'
import { markLearned, noteRecording } from '../store/logic'
import { quizUnlocked, station, stationUnlocked } from '../store/selectors'
import { lettersDoneSay } from '../voice/lines'

function SayChip({ say, className = '', children }: { say: string; className?: string; children: ReactNode }) {
  const { playing, play } = useSpeaker()
  return (
    <button type="button" className={`say-chip ${playing ? 'playing' : ''} ${className}`} data-sfx="none" onClick={() => void play(say)}>
      {children}
    </button>
  )
}

function Recorder({ model }: { model: string }) {
  const { state, start, play } = useRecorder(3000, () => act((p) => noteRecording(p)))
  if (!canRecord()) return null
  return (
    <div className="learn-rec" data-tour="learn-record">
      <span className="label">
        <Pic e="🎤" />
        我来读
      </span>
      <Btn size="sm" color={state === 'recording' ? '#e4002b' : '#7c5cff'} sound={null} className={state === 'recording' ? 'rec-on' : ''} onClick={() => void start()}>
        <Icon name={state === 'recording' ? 'record-fill' : 'microphone-fill'} />
        {state === 'recording' ? '录音中…点我停' : state === 'ready' ? '再录一次' : '录下我的声音'}
      </Btn>
      {state === 'ready' && (
        <>
          <Btn size="sm" color="#2fb85a" sound={null} onClick={play}>
            <Icon name="play-fill" />
            听我读的
          </Btn>
          <SayChip say={model}>
            <Icon name="speaker-high-fill" />
            听老师读的
          </SayChip>
        </>
      )}
      {state === 'denied' && <span className="small muted">需要家长允许使用麦克风</span>}
    </div>
  )
}

function LetterCard({
  l,
  n,
  first,
  last,
  learned,
  enter,
  onPrev,
  onLearned,
}: {
  l: Letter
  n: number
  first: boolean
  last: boolean
  learned: boolean
  enter: 'slide' | 'flip'
  onPrev: () => void
  onLearned: () => void
}) {
  const [replay, setReplay] = useState(0)
  const tones = useMemo(() => (l.toneBase ? TONES.map((t) => toneItem(l.id, t)).filter((x): x is ToneItem => !!x) : []), [l])
  const examples = useMemo(() => exampleSyllables(l, n), [l, n])
  const confuse = l.confuse.filter((c) => LETTER_MAP[c] && LETTER_MAP[c].station <= n)
  const wordSay = letterWordSay(l)

  useEffect(() => {
    const t = setTimeout(() => void speak(`[${l.id}] ${l.rhyme}`), 450)
    return () => {
      clearTimeout(t)
      stopSpeech()
    }
  }, [l])

  return (
    <div className={`learn-card ${enter}`}>
      <section className="learn-main card" data-tour="learn-card">
        <span className="chip">{GROUP_NAMES[letterGroup(l)]}</span>
        <FourLine text={l.id} animate replay={replay} height={200} label={`字母 ${l.id} 的写法`} />
        <div className="row center">
          <span className="tour-wrap" data-tour="learn-listen">
            <Speaker say={`[${l.id}]`} size="lg" label={`听 ${l.id} 的读音`} />
          </span>
          <Btn size="sm" className="ghost" data-tour="learn-trace" onClick={() => setReplay((r) => r + 1)}>
            <Icon name="pencil-simple-line-fill" />
            再写一遍
          </Btn>
        </div>
        <Recorder model={`[${l.id}]`} />
      </section>

      <section className="learn-side">
        <div className="card learn-word">
          <Pic e={l.emoji} className="word-pic" />
          <div className="grow">
            <div className="py">{l.wordPy}</div>
            <div className="hanzi">{l.word}</div>
          </div>
          <Speaker say={wordSay} label="听词语" />
        </div>

        <div className="card learn-rhyme">
          <span className="label">
            <Pic e="📣" />
            儿歌
          </span>
          <p>{markupText(l.rhyme)}</p>
          <Speaker say={l.rhyme} label="听儿歌" />
        </div>

        {tones.length > 0 && (
          <div className="card learn-row">
            <span className="label">
              <Pic e="🎢" />
              四个声调
            </span>
            <div className="row wrap">
              {tones.map((t) => (
                <SayChip key={t.tone} say={`{${t.audio}}`} className={`tone-chip t${t.tone}`}>
                  <span className="py">{t.text}</span>
                  <span className="small">{TONE_NAMES[t.tone]}</span>
                </SayChip>
              ))}
            </div>
          </div>
        )}

        {examples.length > 0 && (
          <div className="card learn-row">
            <span className="label">
              <Pic e="🧩" />
              拼一拼
            </span>
            <div className="row wrap">
              {examples.map((e) => (
                <SayChip key={e.id} say={e.say} className="ex-chip">
                  <span className="py parts">{e.parts.join(' - ')}</span>
                  <span className="arrow">
                    <Icon name="arrow-right-bold" />
                  </span>
                  <span className="py syl">{markupText(`{${e.id}}`)}</span>
                </SayChip>
              ))}
            </div>
          </div>
        )}

        {confuse.length > 0 && (
          <div className="card learn-row">
            <span className="label">
              <Pic e="👀" />
              别搞混
            </span>
            <div className="row wrap">
              {confuse.map((c) => (
                <SayChip key={c} say={`[${c}]`} className="confuse-chip">
                  <span className="py">{c}</span>
                  <Pic e={LETTER_MAP[c].emoji} className="chip-pic" />
                </SayChip>
              ))}
            </div>
          </div>
        )}

        {l.note && (
          <p className="learn-note">
            <Pic e="💡" className="note-pic" />
            {l.note}
          </p>
        )}
      </section>

      <footer className="learn-foot">
        <Btn className="ghost" sound="back" disabled={first} onClick={onPrev}>
          <Icon name="arrow-left-bold" />
          上一个
        </Btn>
        <Btn color="#2fb85a" size="lg" sound={null} data-tour="learn-next" onClick={onLearned}>
          {learned ? (
            <>
              {last ? '完成' : '下一个'}
              <Icon name="arrow-right-bold" />
            </>
          ) : (
            <>
              <Icon name="check-fat-fill" />
              我学会了！
            </>
          )}
        </Btn>
      </footer>
    </div>
  )
}

export function Learn({ n }: { n: number }) {
  const p = useProfile()
  const s = stationOf(n)
  const open = stationUnlocked(p, n)
  const letters = s.letters.map((id) => LETTER_MAP[id]).filter(Boolean)
  const learned = station(p, n).learned
  const [i, setI] = useState(() => Math.max(0, letters.findIndex((l) => !learned.includes(l.id))))
  const [done, setDone] = useState(false)
  const [gain, setGain] = useState(0)
  const [enter, setEnter] = useState<'slide' | 'flip'>('slide')

  useEffect(() => {
    if (!open || !letters.length) go(`/station/${n}`, true)
  }, [open, letters.length, n])

  useEffect(() => {
    if (done) void speak(lettersDoneSay(s))
  }, [done, s])

  if (!open || !letters.length) return null
  const l = letters[i]

  const next = () => {
    const isNew = act((pp, fx) => markLearned(pp, fx, n, l.id))
    if (isNew) {
      sfx('coin')
      setGain((g) => g + 1)
    } else sfx('tap')
    setEnter(isNew ? 'flip' : 'slide')
    if (i + 1 < letters.length) setI(i + 1)
    else setDone(true)
  }

  return (
    <Activity title={`${s.name} · 认一认`} emoji="📖" value={done ? letters.length : i} max={letters.length} confirmExit={false} onExit={() => go(`/station/${n}`)} className="learn">
      {gain > 0 && (
        <span key={gain} className="float-gain" aria-hidden="true">
          +2
          <Pic e="🪙" />
        </span>
      )}
      {done ? (
        <div className="learn-done card">
          <Pic e="🎉" className="done-pic" />
          <h2>{s.name}站的字母都认识啦！</h2>
          <div className="letter-row">
            {letters.map((x) => (
              <SayChip key={x.id} say={`[${x.id}]`} className="letter-chip py done">
                {x.id}
                <Pic e={x.emoji} className="chip-pic" />
                <span className="chip-check" aria-hidden="true">
                  <Icon name="check-bold" />
                </span>
              </SayChip>
            ))}
          </div>
          <p className="muted">点一点字母，再听一遍。接下来去玩游戏练一练吧！</p>
          <div className="row center wrap">
            <Btn
              className="ghost"
              onClick={() => {
                setEnter('slide')
                setDone(false)
                setI(0)
              }}
            >
              <Icon name="arrow-counter-clockwise-bold" />
              从头再看
            </Btn>
            <Btn color="#ff9d2e" sound="nav" onClick={() => go(`/station/${n}`)}>
              <Icon name="game-controller-fill" />
              去玩游戏
            </Btn>
            {quizUnlocked(p, n) && (
              <Btn color="#e4002b" sound="whoosh" onClick={() => go(`/station/${n}/quiz`)}>
                <Icon name="flag-checkered-fill" />
                去闯关
              </Btn>
            )}
          </div>
        </div>
      ) : (
        <LetterCard
          key={l.id}
          l={l}
          n={n}
          first={i === 0}
          last={i === letters.length - 1}
          learned={learned.includes(l.id)}
          enter={enter}
          onPrev={() => {
            setEnter('slide')
            setI(i - 1)
          }}
          onLearned={next}
        />
      )}
      <div className="learn-dots" aria-hidden="true">
        {letters.map((x, k) => (
          <span key={x.id} className={`dot ${learned.includes(x.id) ? 'on' : ''} ${k === i && !done ? 'cur' : ''}`} />
        ))}
      </div>
    </Activity>
  )
}
