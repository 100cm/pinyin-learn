import { useEffect } from 'react'
import { Activity } from '../components/Activity'
import { Icon, Pic } from '../components/art'
import { Bar, Btn } from '../components/ui'
import { LETTERS } from '../data/letters'
import { STATION_COUNT } from '../data/stations'
import { speak } from '../lib/audio'
import { go } from '../lib/router'
import { sfx } from '../lib/sfx'
import { dateText } from '../lib/text'
import { PetArt } from '../pet/PetArt'
import { useProfile } from '../store/game'
import { cardStats, passedCount, petFeeling, petInfo, petNow } from '../store/selectors'
import { VOICE } from '../voice/lines'

const count = (kind: string) => LETTERS.filter((l) => l.kind === kind).length

export function Certificate() {
  const p = useProfile()
  const graduated = p.graduated

  useEffect(() => {
    if (!graduated) return
    sfx('win')
    void speak(VOICE.certificate)
  }, [graduated])

  const back = () => go('/map')

  if (!graduated) {
    const passed = passedCount(p)
    return (
      <Activity title="拼音小博士证书" emoji="🎓" onExit={back} confirmExit={false} busy={false}>
        <section className="card center-text cert-locked">
          <Pic e="🎓" className="m-huge-pic" />
          <h2>通过终点站考试，就能拿到证书！</h2>
          <p>
            已经通过 {passed} / {STATION_COUNT} 站，加油！
          </p>
          <Bar value={passed} max={STATION_COUNT} color="#ffb300" label="站点进度" />
          <Btn color="#0094d8" sound="back" onClick={back}>
            <Pic e="🚇" className="m-pic-lg" /> 回到线路图
          </Btn>
        </section>
      </Activity>
    )
  }

  const pet = petNow(p.pet)
  const info = petInfo(pet)
  const acc = p.stats.answers ? Math.round((p.stats.correct / p.stats.answers) * 100) : 0
  const cards = cardStats(p)

  return (
    <Activity title="拼音小博士证书" emoji="🎓" onExit={back} confirmExit={false} busy={false} className="cert-page">
      <article className="certificate" aria-label="拼音小博士证书">
        <div className="cert-inner">
          <div className="cert-top" aria-hidden="true">
            <Pic e="⭐" className="cert-star cert-star-l" />
            <Pic e="🎓" className="cert-cap" />
            <Pic e="⭐" className="cert-star cert-star-r" />
          </div>
          <h1 className="cert-title">拼音小博士</h1>
          <div className="cert-sub">荣 誉 证 书</div>
          <p className="cert-name">
            <span>{p.name}</span> 小朋友：
          </p>
          <p className="cert-text">
            你乘坐拼音地铁，走完了全部 {STATION_COUNT} 站，学会了 {count('initial')} 个声母、{count('final')} 个韵母和 {count('whole')}{' '}
            个整体认读音节，成为了「拼音小博士」！特发此证，以资鼓励。
          </p>
          <div className="cert-stats">
            <span>
              <Pic e="✏️" /> 答题 {p.stats.answers} 道
            </span>
            <span>
              <Pic e="🎯" /> 正确率 {acc}%
            </span>
            <span>
              <Pic e="📅" /> 学习 {p.stats.daysActive} 天
            </span>
            <span>
              <Pic e="🃏" /> 卡片 {cards.collected} 张
            </span>
          </div>
          <div className="cert-foot">
            <div className="cert-pet">
              <PetArt species={pet.species} stage={info.stage} progress={0} wear={pet.wear} feeling={petFeeling(pet)} action={null} className="mini" />
              <span className="small">好伙伴：{pet.name}</span>
            </div>
            <div className="cert-sign">
              <span>拼音地铁</span>
              <span>{dateText(graduated)}</span>
            </div>
            <Pic e="🏅" className="cert-seal" />
          </div>
        </div>
      </article>
      <div className="row center wrap no-print">
        <Btn color="#ff9d2e" onClick={() => window.print()}>
          <Icon name="printer-fill" /> 打印证书
        </Btn>
        <Btn color="#0094d8" sound="back" onClick={back}>
          <Pic e="🚇" className="m-pic-lg" /> 回到线路图
        </Btn>
      </div>
    </Activity>
  )
}
