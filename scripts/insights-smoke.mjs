import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
import { pairs, scenario } from '../src/comparisons.js'
import { act, begin, makeDeck, currentCard } from '../src/daily.js'
const { chromium } = createRequire(import.meta.url)('playwright-core')
const browser = await chromium.launch({ channel: 'chrome' })
try {
  for (const width of [390, 1440]) {
    const p = await browser.newPage({
      viewport: { width, height: width === 390 ? 844 : 920 },
      isMobile: width === 390,
      hasTouch: width === 390,
    })
    p.setDefaultTimeout(5000)
    const errors = []
    p.on('pageerror', (e) => {
      errors.push(e.message)
      console.log(e.message)
    })
    const btn = (name) => p.getByRole('button', { name, exact: true }).click()
    const check = async () =>
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    const sq = ([r, c]) => 'abcdefgh'[c] + (8 - r)
    const move = async (next) => {
      await p.locator('.board.active').waitFor()
      for (const cell of [next.mf, next.mt]) await p.locator('[aria-label^="' + sq(cell) + '"]').click()
    }
    const now = Date.now()
    const book = { 'repertoire_scotch/classical': true, dark: width > 400 }
    const deck = makeDeck(['scotch/classical'])
    const initial = begin(book, 3, now, () => 0)
    const next = currentCard(deck, initial.run).options[0].next
    const hint = act(initial, deck, { type: 'hint' }, now)
    const daily = act(hint, deck, { type: 'move', from: next.mf, to: next.mt }, now)
    await p.goto(process.argv[2] || 'http://127.0.0.1:4173/')
    await p.evaluate((data) => localStorage.setItem('chess_book_v2', JSON.stringify(data)), {
      ...book,
      daily,
    })
    await p.reload()
    await btn('Мой прогресс')
    await p.locator('.insights').waitFor()
    await check()
    await btn('Чёрные')
    assert.equal(await p.locator('.ratio strong').innerText(), '—')
    await btn('Белые')
    assert.equal(await p.locator('.ratio strong').innerText(), '0%')
    if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + 'progress' + width + '.png' })
    await p.locator('.position-link').first().click()
    await move(next)
    await btn('К статистике')
    await p.getByText('Исправленные позиции').waitFor()
    assert.deepEqual(await p.evaluate(() => JSON.parse(localStorage.getItem('chess_book_v2')).daily), daily)
    await btn('Сравнить похожие позиции')
    const rapid = width === 390
    if (!rapid) await btn('Блиц')
    for (const pair of pairs) {
      await p.locator('.insights section').filter({ hasText: pair.title }).getByRole('button').first().click()
      for (const i of [0, 1]) {
        const { item, lines } = scenario(pair, i)
        if (rapid) {
          await p
            .locator('.panel')
            .getByRole('button', { name: item.ideas[1 - item.correct], exact: true })
            .click()
          await p.getByText(item.feedback, { exact: true }).waitFor()
          await p
            .locator('.panel')
            .getByRole('button', { name: item.ideas[item.correct], exact: true })
            .click()
        }
        await p.locator('.board.active').waitFor()
        assert.equal(await p.locator('.overlay').count(), 0)
        await move(lines[0][1])
        await p.locator('.panel .tabs button').last().click()
        await btn('Следующий ход')
        await check()
        if (i === 0) await btn('Сравнить со второй позицией')
        else {
          await p.getByText(pair.lesson, { exact: true }).waitFor()
          await btn('К списку')
        }
      }
    }
    await p.reload()
    await p.locator('.insights').waitFor()
    await p.goto(process.argv[2] || 'http://127.0.0.1:4173/')
    await btn('Сравнение позиций')
    if (!rapid) await btn('Блиц')
    await p.locator('.insights section').first().waitFor()
    assert.equal(await p.locator('.insights section button').filter({ hasText: '✓' }).count(), 10)
    assert.deepEqual(errors, [])
    console.log(width, 'passed')
    await p.close()
  }
} finally {
  await browser.close()
}
