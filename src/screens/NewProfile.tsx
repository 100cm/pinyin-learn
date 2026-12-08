import { useState } from 'react'
import { Btn } from '../components/ui'
import { SPECIES, type Species } from '../data/pets'
import { speak } from '../lib/audio'
import { go } from '../lib/router'
import { sfx } from '../lib/sfx'
import { PetArt } from '../pet/PetArt'
import { MAX_PROFILES, useGame } from '../store/game'

const AVATARS = ['🐯', '🦁', '🐼', '🐨', '🐸', '🐵', '🦊', '🐻', '🐰', '🐱', '🐶', '🐷', '🦄', '🐙', '🦖', '🐳', '🚀', '⚽', '🌸', '🌈']

type Step = 'name' | 'avatar' | 'pet' | 'petName'
const STEPS: Step[] = ['name', 'avatar', 'pet', 'petName']

export function NewProfile() {
  const add = useGame((s) => s.addProfile)
  const count = useGame((s) => s.data.order.length)
  const [step, setStep] = useState<Step>('name')
  const [name, setName] = useState('')
  const [avatar, setAvatar] = useState(AVATARS[0])
  const [species, setSpecies] = useState<Species | null>(null)
  const [petName, setPetName] = useState('')

  if (count >= MAX_PROFILES) {
    return (
      <div className="newp">
        <h1>最多可以有 {MAX_PROFILES} 位小朋友哦</h1>
        <Btn onClick={() => go('/profiles')}>返回</Btn>
      </div>
    )
  }

  const idx = STEPS.indexOf(step)
  const back = () => (idx === 0 ? go(count ? '/profiles' : '/') : setStep(STEPS[idx - 1]))
  const cleanName = name.trim().slice(0, 8)
  const cleanPet = petName.trim().slice(0, 6)

  const finish = () => {
    if (!species || !cleanName || !cleanPet) return
    add({ name: cleanName, avatar, species, petName: cleanPet })
    sfx('unlock')
    void speak(`${cleanName}，拼音地铁出发啦！你的宠物蛋${cleanPet}，学得越多，它就长得越快哦！`)
    go('/map', true)
  }

  return (
    <div className="newp">
      <div className="newp-head">
        <button type="button" className="link" onClick={back}>
          ← 返回
        </button>
        <div className="dots" aria-label={`第 ${idx + 1} 步，共 ${STEPS.length} 步`}>
          {STEPS.map((s, i) => (
            <span key={s} className={i <= idx ? 'dot on' : 'dot'} />
          ))}
        </div>
      </div>

      {step === 'name' && (
        <form
          className="newp-step"
          onSubmit={(e) => {
            e.preventDefault()
            if (cleanName) setStep('avatar')
          }}
        >
          <div className="big emoji">👋</div>
          <h1>你好！你叫什么名字？</h1>
          <p className="muted small">可以请爸爸妈妈帮忙输入小名</p>
          <input className="text-input" value={name} maxLength={8} autoFocus placeholder="比如：乐乐" onChange={(e) => setName(e.target.value)} aria-label="名字" />
          <Btn type="submit" color="#2fb85a" size="lg" disabled={!cleanName}>
            下一步 ➜
          </Btn>
        </form>
      )}

      {step === 'avatar' && (
        <div className="newp-step">
          <h1>选一个你喜欢的头像</h1>
          <div className="avatar-grid">
            {AVATARS.map((a) => (
              <button
                key={a}
                type="button"
                className={a === avatar ? 'avatar-opt on' : 'avatar-opt'}
                onClick={() => {
                  sfx('pop')
                  setAvatar(a)
                }}
                aria-pressed={a === avatar}
              >
                <span className="emoji">{a}</span>
              </button>
            ))}
          </div>
          <Btn color="#2fb85a" size="lg" onClick={() => setStep('pet')}>
            下一步 ➜
          </Btn>
        </div>
      )}

      {step === 'pet' && (
        <div className="newp-step">
          <h1>选一个宠物伙伴</h1>
          <p className="muted small">它会先是一颗蛋，你答对题目，它就会长大！</p>
          <div className="species-grid">
            {SPECIES.map((s) => (
              <button
                key={s.id}
                type="button"
                className={species === s.id ? 'species-opt card on' : 'species-opt card'}
                style={{ borderColor: species === s.id ? s.color : undefined }}
                onClick={() => {
                  sfx('pop')
                  setSpecies(s.id)
                  setPetName(s.name)
                  void speak(`${s.name}，${s.desc}`)
                }}
                aria-pressed={species === s.id}
              >
                <PetArt species={s.id} stage="baby" feeling="happy" action={species === s.id ? 'happy' : null} />
                <strong>{s.name}</strong>
                <span className="small muted">{s.desc}</span>
              </button>
            ))}
          </div>
          <Btn color="#2fb85a" size="lg" disabled={!species} onClick={() => setStep('petName')}>
            下一步 ➜
          </Btn>
        </div>
      )}

      {step === 'petName' && species && (
        <form
          className="newp-step"
          onSubmit={(e) => {
            e.preventDefault()
            finish()
          }}
        >
          <PetArt species={species} stage="egg" progress={0.2} />
          <h1>给你的宠物蛋起个名字</h1>
          <input className="text-input" value={petName} maxLength={6} onChange={(e) => setPetName(e.target.value)} aria-label="宠物名字" />
          <div className="row center wrap">
            <span className="avatar-preview emoji">{avatar}</span>
            <strong>{cleanName}</strong>
            <span className="muted">和</span>
            <strong>{cleanPet || '？'}</strong>
          </div>
          <Btn type="submit" color="#e4002b" size="lg" sound={null} disabled={!cleanPet}>
            🚇 出发！
          </Btn>
        </form>
      )}
    </div>
  )
}
