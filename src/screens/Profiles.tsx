import { Btn } from '../components/ui'
import { PetArt } from '../pet/PetArt'
import { speak } from '../lib/audio'
import { go } from '../lib/router'
import { MAX_PROFILES, useGame } from '../store/game'
import { passedCount, petFeeling, petInfo, petNow, totalStars } from '../store/selectors'

export function Profiles() {
  const data = useGame((s) => s.data)
  const select = useGame((s) => s.selectProfile)
  const list = data.order.map((id) => data.profiles[id]).filter(Boolean)
  return (
    <div className="profiles">
      <h1>
        <span className="emoji">🚉</span> 谁来坐拼音地铁？
      </h1>
      <div className="profile-grid">
        {list.map((p) => {
          const pet = petNow(p.pet)
          const info = petInfo(pet)
          return (
            <button
              key={p.id}
              type="button"
              className="profile-card card"
              onClick={() => {
                select(p.id)
                void speak(`${p.name}，欢迎回来！`)
                go('/map', true)
              }}
            >
              <span className="avatar emoji">{p.avatar}</span>
              <span className="name">{p.name}</span>
              <PetArt species={pet.species} stage={info.stage} progress={info.stage === 'egg' ? info.into / info.need : 0} wear={pet.wear} feeling={petFeeling(pet)} className="mini" />
              <span className="small muted">
                🚉 {passedCount(p)} 站 · ⭐ {totalStars(p)}
              </span>
            </button>
          )
        })}
        {list.length < MAX_PROFILES && (
          <button type="button" className="profile-card card add" onClick={() => go('/new')}>
            <span className="avatar emoji">➕</span>
            <span className="name">添加小朋友</span>
          </button>
        )}
      </div>
      <div className="row center">
        <Btn className="ghost" size="sm" onClick={() => go('/parent')}>
          ⚙️ 家长中心
        </Btn>
      </div>
    </div>
  )
}
