import { expect, test, type Page } from '@playwright/test'

// Mirrors src/store/game.ts, src/data/stations.ts, DRILLS in src/lib/questions.ts and src/data/intro.ts.
const STORAGE_KEY = 'pinyin-metro-v1'
const STATION_COUNT = 18
const DRILLS = ['tones', 'bdpq', 'n-l', 'u-rule', 'flat-curled', 'r-l', 'tone-mark', 'front-back']
const INTRO_LESSONS = ['what', 'parts', 'tones', 'grid', 'blend', 'quiz']

test.beforeEach(async ({ page }) => {
  // Short waits and no guided tours (see src/global.d.ts); a test can opt back in to tours.
  await page.addInitScript(() => Object.assign(window, { __E2E__: true }))
})

/** Emoji drawn as text: the UI uses pictures and icons instead. */
async function emojiText(page: Page): Promise<string[]> {
  const text = await page.locator('body').innerText()
  return text.match(/\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F/gu) ?? []
}

/** Narration that had no pre-recorded clip (src/lib/audio.ts collects them under __E2E__). */
const voiceMissing = (page: Page) => page.evaluate(() => (window as { __voiceMissing?: string[] }).__voiceMissing ?? [])

/** Uncaught exceptions and console errors seen by the page. */
function watchErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`)
  })
  return errors
}

async function createChild(page: Page, name = '乐乐') {
  await page.goto('./')
  expect(await emojiText(page)).toEqual([])
  await page.getByRole('button', { name: /开始旅程/ }).click()
  await page.getByLabel('名字', { exact: true }).fill(name)
  await page.getByRole('button', { name: /下一步/ }).click()
  await page.getByRole('button', { name: /下一步/ }).click()
  expect(await emojiText(page)).toEqual([])
  await page.locator('.species-opt').first().click()
  await page.getByRole('button', { name: /下一步/ }).click()
  await page.getByRole('button', { name: /出发/ }).click()
  await expect(page).toHaveURL(/#\/map$/)
}

/** Turns on the parent setting that opens every station, so all content can be visited. */
async function unlockAll(page: Page) {
  await page.evaluate((key) => {
    const saved = JSON.parse(localStorage.getItem(key) ?? '{}')
    const data = saved.state.data
    data.profiles[data.currentId].settings.unlockAll = true
    localStorage.setItem(key, JSON.stringify(saved))
  }, STORAGE_KEY)
  await page.reload()
}

const hash = (page: Page) => page.evaluate(() => decodeURI(location.hash))

/** Opens a route and checks the screen rendered something without redirecting away. */
async function visit(page: Page, route: string, ready = '.app > *') {
  await page.evaluate((r) => {
    location.hash = r
  }, route)
  await expect(page.locator(ready).first()).toBeVisible()
  await expect.poll(() => hash(page)).toBe(`#${route}`)
  expect(await emojiText(page), route).toEqual([])
}

test('a new child signs up, learns station 1 and starts the quiz', async ({ page }) => {
  const errors = watchErrors(page)
  await createChild(page)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('乐乐')

  await page.getByRole('button', { name: '第 1 站 人民广场' }).click()
  await expect(page.getByRole('heading', { name: '人民广场', level: 1 })).toBeVisible()
  await expect(page.getByText('先学会上面的字母卡片')).toBeVisible()

  await page.getByRole('button', { name: /开始学习/ }).click()
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: /我学会了/ }).click()
  await expect(page.getByText('人民广场站的字母都认识啦！')).toBeVisible()

  await page.getByRole('button', { name: /去闯关/ }).click()
  await page.getByRole('button', { name: /开始闯关/ }).click()
  await expect(page.locator('.qv')).toBeVisible()
  expect(await page.locator('.qv-opts button').count()).toBeGreaterThan(1)

  // Progress survives a reload (saved in localStorage).
  await page.reload()
  await visit(page, '/station/1', '.hub')
  await expect(page.locator('.letter-chip.done')).toHaveCount(3)
  await expect(page.getByRole('button', { name: /开始闯关/ })).toBeVisible()
  expect(await voiceMissing(page)).toEqual([])
  expect(errors).toEqual([])
})

test('the parent centre opens after the gate and shows every tab', async ({ page }) => {
  const errors = watchErrors(page)
  await createChild(page)
  await visit(page, '/parent', '.gate')
  const q = await page.locator('.gate .q').innerText()
  const [a, b] = q.match(/\d+/g)!.map(Number)
  for (const d of String(a * b)) await page.getByRole('button', { name: d, exact: true }).click()
  await page.getByRole('button', { name: '确定' }).click()

  for (const tab of ['学习报告', '设置', '孩子', '备份', '学习方法']) {
    await page.getByRole('tab', { name: new RegExp(tab) }).click()
    await expect(page.getByRole('tab', { name: new RegExp(tab) })).toHaveAttribute('aria-selected', 'true')
  }
  expect(errors).toEqual([])
})

/** The guided-tour bubble once it is placed and ready for taps (src/tour/Tour.tsx). */
const tourBubble = (page: Page) => page.locator('.tour .tour-pos.on')
const tourStep = (page: Page) => tourBubble(page).locator('.tour-dots')

test('guided tours can be skipped or finished, and a game explains itself once', async ({ page }) => {
  const errors = watchErrors(page)
  await page.addInitScript(() => Object.assign(window, { __E2E_TOURS__: true }))
  await createChild(page)

  // The map tour starts by itself; 跳过 ends it for good.
  await expect(tourBubble(page).getByText('熊猫站长', { exact: true })).toBeVisible({ timeout: 15_000 })
  expect(await emojiText(page)).toEqual([])
  await tourBubble(page).getByRole('button', { name: /下一步/ }).click()
  await expect(tourStep(page)).toHaveAttribute('aria-label', /^第 2 步/, { timeout: 15_000 })
  await tourBubble(page).getByRole('button', { name: '跳过' }).click()
  await expect(page.locator('.tour')).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('乐乐')
  await page.waitForTimeout(2500)
  await expect(page.locator('.tour')).toHaveCount(0)

  // The station tour, step by step to 知道啦.
  await page.getByRole('button', { name: '第 1 站 人民广场' }).click()
  await expect(tourStep(page)).toHaveAttribute('aria-label', /^第 1 步/, { timeout: 15_000 })
  const total = Number((await tourStep(page).getAttribute('aria-label'))!.match(/共 (\d+) 步/)![1])
  expect(total).toBeGreaterThan(1)
  for (let k = 2; k <= total; k++) {
    await tourBubble(page).getByRole('button', { name: /下一步/ }).click()
    await expect(tourStep(page)).toHaveAttribute('aria-label', new RegExp(`^第 ${k} 步`), { timeout: 15_000 })
  }
  await tourBubble(page).getByRole('button', { name: /知道啦/ }).click()
  await expect(page.locator('.tour')).toHaveCount(0)

  // First play of a game: the how-to card, then the game. The second time it starts straight away.
  await page.locator('.game-card').first().click()
  await expect(page.locator('.howto')).toBeVisible()
  expect(await emojiText(page)).toEqual([])
  await page.getByRole('button', { name: /开始玩/ }).click()
  await expect(page.locator('.activity .act-body > *').first()).toBeVisible()
  await visit(page, '/station/1', '.hub')
  await page.locator('.game-card').first().click()
  await expect(page.locator('.activity .act-body > *').first()).toBeVisible()
  await expect(page.locator('.howto')).toHaveCount(0)

  expect(await voiceMissing(page)).toEqual([])
  expect(errors).toEqual([])
})

/** Closes achievement / level-up pop-ups until none is left. */
async function clearCelebrations(page: Page) {
  const pop = page.locator('.celebrate-back')
  for (let i = 0; i < 8 && (await pop.count()); i++) {
    await pop.getByRole('button', { name: /太好了/ }).click()
    await page.waitForTimeout(150)
  }
}

test('the starter course opens from the map, keeps later lessons locked and plays lesson 1 to the end', async ({ page }) => {
  const errors = watchErrors(page)
  await createChild(page)
  await page.locator('[data-tour="intro-entry"]').click()
  await expect(page).toHaveURL(/#\/intro$/)
  await expect(page.locator('.ix-lesson')).toHaveCount(6)
  await expect(page.locator('.ix-lesson.locked')).toHaveCount(5)
  expect(await emojiText(page)).toEqual([])

  await page.getByRole('button', { name: /^第2课 声母和韵母/ }).click()
  await expect(page.getByText('先学完前面的课')).toBeVisible()
  await expect(page).toHaveURL(/#\/intro$/)

  await page.getByRole('button', { name: /^第1课 拼音是什么/ }).click()
  await expect(page).toHaveURL(/#\/intro\/what$/)
  const step = page.locator('.ix-step')
  const finish = page.locator('.ix-finish')
  for (let n = 0; n < 12; n++) {
    await expect(step.or(finish)).toBeVisible()
    if (await finish.count()) break
    const at = await step.getAttribute('class')
    expect(await emojiText(page), at!).toEqual([])
    const right = page.locator('.ix-stage [data-ok="1"]')
    if (await right.count()) {
      await right.first().click()
    } else if (at!.includes('ix-k-do')) {
      // Tapping counts as listening, so the step opens without waiting for the whole line.
      const taps = page.locator('.ix-stage button:not([disabled])')
      const c = Math.min(await taps.count(), 6)
      for (let k = 0; k < c; k++) await taps.nth(k).click({ timeout: 2000 }).catch(() => {})
    }
    await expect(page.locator('.ix-next.ready'), at!).toBeVisible({ timeout: 20_000 })
    await page.locator('.ix-next').click()
    await expect.poll(async () => (await finish.count()) > 0 || (await step.getAttribute('class')) !== at).toBe(true)
  }
  await expect(finish.getByRole('heading', { name: '第1课 学完啦！' })).toBeVisible()
  await clearCelebrations(page)
  expect(await emojiText(page)).toEqual([])

  // The next lesson is open now; the list shows lesson 1 as done.
  await finish.getByRole('button', { name: /完成/ }).click()
  await expect(page).toHaveURL(/#\/intro$/)
  await clearCelebrations(page)
  await expect(page.getByRole('button', { name: '第1课 拼音是什么，已学完' })).toBeVisible()
  await expect(page.locator('.ix-lesson.next')).toHaveAttribute('aria-label', /^第2课/)
  await expect(page.locator('.ix-lesson.locked')).toHaveCount(4)
  const intro = await page.evaluate((key) => {
    const data = JSON.parse(localStorage.getItem(key) ?? '{}').state.data
    return data.profiles[data.currentId].intro as string[]
  }, STORAGE_KEY)
  expect(intro).toEqual(['what'])
  expect(await voiceMissing(page)).toEqual([])
  expect(errors).toEqual([])
})

test('collection, pet and practice screens render', async ({ page }) => {
  const errors = watchErrors(page)
  await createChild(page)
  await unlockAll(page)
  for (const route of ['/map', '/intro', '/pet', '/shop', '/cards', '/achievements', '/review', '/camp', '/about', '/certificate', '/profiles']) {
    await visit(page, route)
  }
  for (const id of INTRO_LESSONS) await visit(page, `/intro/${id}`, '.ix-step')
  await visit(page, '/review/go', '.activity')
  for (const id of DRILLS) {
    await visit(page, `/camp/${id}`, '.activity')
    await page.getByRole('button', { name: /开始特训/ }).click()
    await expect(page.locator('.qv')).toBeVisible()
  }
  expect(await voiceMissing(page)).toEqual([])
  expect(errors).toEqual([])
})

test('a 我会读 word heard before answering earns no coin; one read alone does', async ({ page }) => {
  const errors = watchErrors(page)
  await createChild(page)
  await unlockAll(page)
  await visit(page, '/station/3/game/read', '.qv.kind-word-pic')
  const coins = () =>
    page.evaluate((key) => {
      const d = JSON.parse(localStorage.getItem(key) ?? '{}').state.data
      return d.profiles[d.currentId].coins as number
    }, STORAGE_KEY)
  const before = await coins()
  const stim = page.locator('.qv-stim')
  await expect(stim).toContainText('不会再点喇叭')
  await stim.getByRole('button', { name: '听一听' }).click()
  await expect(stim).toContainText('听一听提示再找找')
  await page.locator('.qv-opts button[data-ok="1"]').click()
  await expect(page.locator('.qv-opts button.right')).toBeVisible()
  expect(await coins()).toBe(before)
  await expect(page.locator('.qv-opts button.right')).toHaveCount(0)
  await page.locator('.qv-opts button[data-ok="1"]').click()
  await expect.poll(coins).toBeGreaterThan(before)
  expect(errors).toEqual([])
})

for (let n = 1; n <= STATION_COUNT; n++) {
  test(`station ${n}: hub, letters, every game and the quiz render`, async ({ page }) => {
    const errors = watchErrors(page)
    await createChild(page)
    await unlockAll(page)

    await visit(page, `/station/${n}`, '.hub')
    const games = await page.locator('.game-card').count()
    // The terminus is only the final exam; every other station has games.
    if (n === STATION_COUNT) expect(games).toBe(0)
    else expect(games).toBeGreaterThan(0)
    if ((await page.locator('.letter-chip').count()) > 0) {
      await visit(page, `/station/${n}/learn`, '.learn-card')
    }

    for (let i = 0; i < games; i++) {
      await visit(page, `/station/${n}`, '.hub')
      await page.locator('.game-card').nth(i).click()
      await expect(page.locator('.activity .act-body > *').first()).toBeVisible()
      expect(await hash(page)).toContain(`/station/${n}/game/`)
      expect(await emojiText(page)).toEqual([])
    }

    await visit(page, `/station/${n}/quiz`, '.activity')
    await page.getByRole('button', { name: /开始闯关/ }).click()
    await expect(page.locator('.qv')).toBeVisible()
    expect(await emojiText(page)).toEqual([])
    expect(await voiceMissing(page)).toEqual([])
    expect(errors).toEqual([])
  })
}
