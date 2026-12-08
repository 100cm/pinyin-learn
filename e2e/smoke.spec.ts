import { expect, test, type Page } from '@playwright/test'

// Mirrors src/store/game.ts, src/data/stations.ts and DRILLS in src/lib/questions.ts.
const STORAGE_KEY = 'pinyin-metro-v1'
const STATION_COUNT = 18
const DRILLS = ['tones', 'bdpq', 'n-l', 'u-rule', 'flat-curled', 'r-l', 'tone-mark', 'front-back']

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
  await page.getByRole('button', { name: /开始旅程/ }).click()
  await page.getByLabel('名字', { exact: true }).fill(name)
  await page.getByRole('button', { name: /下一步/ }).click()
  await page.getByRole('button', { name: /下一步/ }).click()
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
}

test('a new child signs up, learns station 1 and starts the quiz', async ({ page }) => {
  const errors = watchErrors(page)
  await createChild(page)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('乐乐')

  await page.getByRole('button', { name: '第 1 站 人民广场' }).click()
  await expect(page.getByRole('heading', { name: '人民广场', level: 1 })).toBeVisible()
  await expect(page.getByText('🔒 先学会上面的字母卡片')).toBeVisible()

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

test('collection, pet and practice screens render', async ({ page }) => {
  const errors = watchErrors(page)
  await createChild(page)
  await unlockAll(page)
  for (const route of ['/map', '/pet', '/shop', '/cards', '/achievements', '/review', '/camp', '/about', '/certificate', '/profiles']) {
    await visit(page, route)
  }
  await visit(page, '/review/go', '.activity')
  for (const id of DRILLS) {
    await visit(page, `/camp/${id}`, '.activity')
    await page.getByRole('button', { name: /开始特训/ }).click()
    await expect(page.locator('.qv')).toBeVisible()
  }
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
    }

    await visit(page, `/station/${n}/quiz`, '.activity')
    await page.getByRole('button', { name: /开始闯关/ }).click()
    await expect(page.locator('.qv')).toBeVisible()
    expect(errors).toEqual([])
  })
}
