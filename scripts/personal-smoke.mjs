import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('playwright-core')
import assert from 'node:assert/strict'
import { library, linePositions } from '../src/repertoireIndex.js'
const b = await chromium.launch({ channel: 'chrome' })
try {
  for (const width of [390, 1440]) {
    const p = await b.newPage({
      viewport: { width, height: width === 390 ? 844 : 920 },
      isMobile: width === 390,
      hasTouch: width === 390,
    })
    p.setDefaultTimeout(4500)
    const errors = []
    p.on('pageerror', (e) => {
      errors.push(e.message)
      console.log(e.message)
    })
    const btn = (name) => p.getByRole('button', { name, exact: true }).click()
    const check = async () =>
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    const get = () => p.evaluate(() => JSON.parse(localStorage.getItem('chess_book_v2')))
    const sq = ([r, c]) => 'abcdefgh'[c] + (8 - r)
    const move = async (pos) => {
      await p.locator('.board.active').waitFor()
      for (const cell of [pos.mf, pos.mt]) await p.locator('[aria-label^="' + sq(cell) + '"]').click()
    }
    const choose = async (str) => p.locator('.personal label').filter({ hasText: str }).first().click()
    await p.goto(process.argv[2] || 'http://127.0.0.1:4173/')
    await p.locator('.personal-link').click()
    await check()
    await choose('Чигорина')
    await choose('Классический · 4…Bc5')
    await btn('Готово')
    await check()

    await btn('Сделать основным')
    assert.equal((await get()).primary_white, 'scotch/classical')
    await btn('Сделать основным')
    await p.reload()
    await p.locator('.personal').waitFor()
    await p.goBack()
    await p.locator('.personal-link').click()
    await btn('Тренировать репертуар')
    await check()
    const seq = (id) => linePositions(library.find((row) => row.id === id).v)
    await move(seq('london/classical')[1])
    await p.getByText(/нет в выбранных/).waitFor()
    await btn('Подсказка')
    await p.locator('.overlay').waitFor()
    await move(seq('spanish/closed')[1])
    await btn('Сначала')
    await p.waitForTimeout(720)
    assert.equal(await p.locator('.sq.last').count(), 0)
    const white = seq('scotch/classical')
    for (let i = 1; i < white.length; i += 2) await move(white[i])
    await p.getByText('Вариант пройден', { exact: true }).waitFor()
    assert.equal((await get()).lines['scotch/classical'].p, true)
    assert.equal((await get()).lines['spanish/closed'], undefined)
    await btn('Следующий вариант →')
    await p.getByText('Испанская партия', { exact: true }).waitFor()
    await btn('Назад к репертуару')
    await btn('Изменить')
    await choose('Классический · 4…Bc5')
    await btn('Готово')
    assert.equal((await get()).lines['scotch/classical'].p, true)
    await btn('За чёрных · 0')
    await choose('Тарраш')
    await choose('Найдорф')
    await btn('Готово')
    await btn('Тренировать репертуар')
    const black = seq('sicilian/najdorf')
    for (let i = 2; i < black.length; i += 2) await move(black[i])
    await p.getByText('Вариант пройден', { exact: true }).waitFor()
    assert.equal((await get()).lines['sicilian/najdorf'].p, true)
    await btn('Назад к репертуару')
    await p.locator('.personal-line').first().getByText('Изучить').click()
    await check()
    await btn('Убрать из репертуара')
    await btn('Добавить в репертуар')
    await btn('Назад к репертуару')
    assert.equal((await get()).primary_black, 'sicilian/najdorf')
    assert.deepEqual(errors, [])
    console.log(width, 'ok')
    await p.close()
  }
} finally {
  await b.close()
}
