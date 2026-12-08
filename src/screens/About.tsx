import { Icon, Pic } from '../components/art'
import { Btn, Page } from '../components/ui'
import { go } from '../lib/router'
import { useMaybeProfile } from '../store/game'

export function About() {
  const child = useMaybeProfile()
  return (
    <Page
      title="关于拼音地铁"
      emoji="ℹ️"
      actions={
        <Btn size="sm" color="#888" sound="back" onClick={() => (history.length > 1 ? history.back() : go(child ? '/map' : '/'))}>
          <Icon name="arrow-left-bold" /> 返回
        </Btn>
      }
    >
      <section className="card about">
        <h3>
          <Pic e="🚇" /> 拼音地铁
        </h3>
        <p>
          为上海一年级小朋友设计的拼音学习游戏。跟着统编版语文一年级上册的顺序，坐着地铁一站一站学会全部声母、韵母和整体认读音节。有真人发音、儿歌口诀、小游戏、成就徽章和可以养大的宠物，还有针对上海小朋友的平翘舌、前后鼻音、n/l 特训。
        </p>
      </section>
      <section className="card about">
        <h3>
          <Pic e="🔒" /> 隐私
        </h3>
        <ul>
          <li>不需要注册，不收集任何个人信息。</li>
          <li>学习记录只保存在这台设备的浏览器里，不会上传。</li>
          <li>跟读录音只在本机播放，不会保存或上传。</li>
          <li>没有广告，没有内购，没有追踪统计。</li>
        </ul>
      </section>
      <section className="card about">
        <h3>
          <Pic e="🙏" /> 致谢
        </h3>
        <ul>
          <li>
            拼音和词语录音来自{' '}
            <a href="https://github.com/hugolpz/audio-cmn" target="_blank" rel="noreferrer">
              audio-cmn
            </a>{' '}
            项目（音节：Chen Wang；词语：Yue Tan / Shtooka；整理：Hugo Lopez），使用{' '}
            <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">
              CC BY-SA 4.0
            </a>{' '}
            协议。
          </li>
          <li>拼音字体 Andika 来自 SIL，使用 SIL Open Font License。</li>
          <li>
            图片：
            <a href="https://github.com/microsoft/fluentui-emoji" target="_blank" rel="noreferrer">
              Fluent Emoji 3D
            </a>
            （Microsoft，MIT 许可）。
          </li>
          <li>
            图标：
            <a href="https://phosphoricons.com" target="_blank" rel="noreferrer">
              Phosphor Icons
            </a>
            （MIT 许可）。
          </li>
          <li>配音：MiniMax 语音合成（提示语和词语）；拼音读音为真人录音。</li>
        </ul>
      </section>
      <section className="card about">
        <h3>
          <Pic e="👨‍👩‍👧" /> 给家长
        </h3>
        <p>学习报告、时间设置和备份都在「家长中心」。建议每天学 15–20 分钟，并配合课本一起使用。</p>
        <Btn color="#4f8cff" sound="nav" onClick={() => go('/parent')}>
          进入家长中心 <Icon name="arrow-right-bold" />
        </Btn>
      </section>
    </Page>
  )
}
