import { Icon, Pic } from '../components/art'
import { Btn } from '../components/ui'
import { PetArt } from '../pet/PetArt'
import { speak } from '../lib/audio'
import { go } from '../lib/router'
import { MAX_PROFILES, useGame } from '../store/game'
import { passedCount, petFeeling, petInfo, petNow, totalStars } from '../store/selectors'
import { VOICE } from '../voice/lines'

export function Profiles() {
  const data = useGame((s) => s.data)
  const select = useGame((s) => s.selectProfile)
  const list = data.order.map((id) => data.profiles[id]).filter(Boolean)
  return (
    <div className="profiles">
      <h1>
        <Pic e="🚉" className="profiles-pic" />
        谁来坐拼音地铁？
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
              data-sfx="select"
              onClick={() => {
                select(p.id)
                void speak(VOICE.welcomeBack)
                go('/map', true)
              }}
            >
              <span className="avatar">
                <Pic e={p.avatar} />
              </span>
              <span className="name">{p.name}</span>
              <PetArt species={pet.species} stage={info.stage} progress={info.stage === 'egg' ? info.into / info.need : 0} wear={pet.wear} feeling={petFeeling(pet)} className="mini" />
              <span className="profile-stats small muted">
                <span>
                  <Pic e="🚉" /> {passedCount(p)} 站
                </span>
                <span>
                  <Icon name="star-fill" className="gold" /> {totalStars(p)}
                </span>
              </span>
            </button>
          )
        })}
        {list.length < MAX_PROFILES && (
          <button type="button" className="profile-card card add" data-sfx="nav" onClick={() => go('/new')}>
            <span className="avatar">
              <Icon name="plus-bold" />
            </span>
            <span className="name">添加小朋友</span>
          </button>
        )}
      </div>
      <div className="row center">
        <Btn className="ghost" size="sm" sound="nav" onClick={() => go('/parent')}>
          <Icon name="gear-six" />
          家长中心
        </Btn>
      </div>
    </div>
  )
}
