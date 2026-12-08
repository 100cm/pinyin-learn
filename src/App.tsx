import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { BottomNav, TopBar } from './components/Shell'
import { Celebration, EyeBreak, TimeBanner, TimeUp, Toasts } from './components/Overlays'
import { GameRouter } from './games/GameRouter'
import { Intro } from './intro/Intro'
import { setVoicePrefs } from './lib/audio'
import { setMusicPrefs, setMusicWanted } from './lib/music'
import { go, segments, useRoute } from './lib/router'
import { setSfxPrefs } from './lib/sfx'
import { About } from './screens/About'
import { Achievements } from './screens/Achievements'
import { Camp, Drill } from './screens/Camp'
import { Cards } from './screens/Cards'
import { Certificate } from './screens/Certificate'
import { Learn } from './screens/Learn'
import { MapScreen } from './screens/Map'
import { NewProfile } from './screens/NewProfile'
import { Parent } from './screens/Parent'
import { PetScreen } from './screens/Pet'
import { Profiles } from './screens/Profiles'
import { Quiz } from './screens/Quiz'
import { Review, ReviewRun } from './screens/Review'
import { Shop } from './screens/Shop'
import { StationHub } from './screens/StationHub'
import { Welcome } from './screens/Welcome'
import { TourLayer } from './tour/Tour'
import { STATION_COUNT } from './data/stations'
import { act, useGame, useMaybeProfile } from './store/game'
import { addTime } from './store/logic'
import { minutesLeft } from './store/selectors'
import { useUi } from './store/ui'

type Shell = 'nav' | 'bare' | 'full'

interface Resolved {
  shell: Shell
  screen: ReactNode
  /** Background music allowed here. */
  music?: boolean
  /** Redirect target when the route isn't allowed. */
  redirect?: string
}

const OPEN_WITHOUT_PROFILES = new Set(['', 'new', 'parent', 'about'])
const OPEN_WITHOUT_CHILD = new Set(['', 'profiles', 'new', 'parent', 'about'])

function resolve(route: string, hasProfiles: boolean, hasChild: boolean): Resolved {
  const [a = '', b, c, d] = segments(route)
  if (!hasProfiles && !OPEN_WITHOUT_PROFILES.has(a)) return { shell: 'bare', screen: null, redirect: '/' }
  if (!hasChild && !OPEN_WITHOUT_CHILD.has(a)) return { shell: 'bare', screen: null, redirect: '/profiles' }
  const nav: Shell = hasChild ? 'nav' : 'bare'
  switch (a) {
    case '':
      if (!hasProfiles) return { shell: 'bare', screen: <Welcome /> }
      return { shell: 'bare', screen: null, redirect: hasChild ? '/map' : '/profiles' }
    case 'profiles':
      return { shell: 'bare', screen: <Profiles />, music: true }
    case 'new':
      return { shell: 'bare', screen: <NewProfile /> }
    case 'parent':
      return { shell: nav, screen: <Parent /> }
    case 'about':
      return { shell: nav, screen: <About /> }
    case 'map':
      return { shell: 'nav', screen: <MapScreen />, music: true }
    case 'station': {
      const n = Number(b)
      if (!Number.isInteger(n) || n < 1 || n > STATION_COUNT) return { shell: 'nav', screen: null, redirect: '/map' }
      if (c === 'learn') return { shell: 'full', screen: <Learn key={route} n={n} /> }
      if (c === 'quiz') return { shell: 'full', screen: <Quiz key={route} n={n} /> }
      if (c === 'game' && d) return { shell: 'full', screen: <GameRouter key={route} n={n} id={d} /> }
      return { shell: 'nav', screen: <StationHub key={n} n={n} />, music: true }
    }
    case 'intro':
      if (b) return { shell: 'full', screen: <Intro key={route} lesson={b} /> }
      return { shell: 'nav', screen: <Intro />, music: true }
    case 'pet':
      return { shell: 'nav', screen: <PetScreen />, music: true }
    case 'shop':
      return { shell: 'nav', screen: <Shop />, music: true }
    case 'cards':
      return { shell: 'nav', screen: <Cards />, music: true }
    case 'achievements':
      return { shell: 'nav', screen: <Achievements />, music: true }
    case 'review':
      if (b === 'go') return { shell: 'full', screen: <ReviewRun /> }
      return { shell: 'nav', screen: <Review /> }
    case 'camp':
      if (b) return { shell: 'full', screen: <Drill key={b} id={b} /> }
      return { shell: 'nav', screen: <Camp /> }
    case 'certificate':
      return { shell: 'full', screen: <Certificate /> }
    default:
      return { shell: 'bare', screen: null, redirect: hasChild ? '/map' : '/' }
  }
}

const TICK_MS = 10_000
const IDLE_MS = 90_000
const BREAK_EVERY_MS = 15 * 60_000

export default function App() {
  const route = useRoute()
  const hasProfiles = useGame((s) => s.data.order.length > 0)
  const profile = useMaybeProfile()
  const busy = useUi((s) => s.busy)
  const r = resolve(route, hasProfiles, !!profile)
  const settings = profile?.settings

  useEffect(() => {
    if (r.redirect) go(r.redirect, true)
  }, [r.redirect])

  useEffect(() => {
    window.scrollTo(0, 0)
    // a smooth scroll still running from the last screen (map, tour) can land one step after the jump
    const raf = requestAnimationFrame(() => window.scrollTo(0, 0))
    return () => cancelAnimationFrame(raf)
  }, [route])

  useEffect(() => {
    if (!settings) return
    setVoicePrefs({ tts: settings.tts, rate: settings.rate })
    setSfxPrefs({ enabled: settings.sfx })
    setMusicPrefs({ enabled: settings.music })
  }, [settings])

  useEffect(() => {
    setMusicWanted(!!r.music && !!settings?.music)
  }, [r.music, settings?.music])

  // Learning time is counted in 10 s steps while the page is visible and the child is active.
  const lastInput = useRef(0)
  const activeMs = useRef(0)
  const [eyes, setEyes] = useState(false)
  const [breakDue, setBreakDue] = useState(false)
  const endEyes = useCallback(() => setEyes(false), [])
  const childId = profile?.id
  useEffect(() => {
    const mark = () => {
      lastInput.current = Date.now()
    }
    mark()
    window.addEventListener('pointerdown', mark)
    window.addEventListener('keydown', mark)
    return () => {
      window.removeEventListener('pointerdown', mark)
      window.removeEventListener('keydown', mark)
    }
  }, [])
  useEffect(() => {
    if (!childId) return
    activeMs.current = 0
    const t = setInterval(() => {
      if (document.visibilityState !== 'visible' || Date.now() - lastInput.current > IDLE_MS) return
      act((p, fx) => addTime(p, fx, TICK_MS))
      activeMs.current += TICK_MS
      if (activeMs.current >= BREAK_EVERY_MS) {
        activeMs.current = 0
        setBreakDue(true)
      }
    }, TICK_MS)
    return () => clearInterval(t)
  }, [childId])
  useEffect(() => {
    if (!breakDue || busy) return
    setBreakDue(false)
    if (settings?.eyeBreak) setEyes(true)
  }, [breakDue, busy, settings?.eyeBreak])

  const left = profile ? minutesLeft(profile) : Infinity
  const timeUp = r.shell === 'nav' && !!profile && left <= 0 && !route.startsWith('/parent')
  const banner = r.shell === 'nav' && left > 0 && left <= 3

  const overlays = (
    <>
      {timeUp && <TimeUp />}
      {eyes && <EyeBreak onDone={endEyes} />}
      <Celebration />
      {profile && !timeUp && <TourLayer route={route} />}
      <Toasts />
    </>
  )

  if (!r.screen) return <div className="app bare">{overlays}</div>
  if (r.shell === 'nav') {
    return (
      <div className="app nav">
        <TopBar />
        {banner && <TimeBanner minutes={left} />}
        <main className="main" key={route}>
          {r.screen}
        </main>
        <BottomNav route={route} />
        {overlays}
      </div>
    )
  }
  return (
    <div className={`app ${r.shell}`}>
      {r.screen}
      {overlays}
    </div>
  )
}
