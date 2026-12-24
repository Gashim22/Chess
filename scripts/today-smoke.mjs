import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
import { makeDeck, currentCard } from '../src/daily.js'
import { getLegalMoves } from '../src/chess.js'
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
    const read = () => p.evaluate(() => JSON.parse(localStorage.getItem('chess_book_v2')).daily.run)
    const sq = ([r, c]) => 'abcdefgh'[c] + (8 - r)
    const move = async (from, to) => {
      await p.locator('.board.active').waitFor()
      for (const cell of [from, to]) await p.locator('[aria-label^="' + sq(cell) + '"]').click()
    }
    await p.goto(process.argv[2] || 'http://127.0.0.1:4173/')
    await btn('3 мин')
    await p.locator('.board.active').waitFor()
    await check()
    let run = await read()
    const deck = makeDeck(run.ids)
    const initial = currentCard(deck, run)
    const source = initial.options[0].next.mf
    let wrong
    for (let i = 0; i < 64 && !wrong; i++) {
      const from = [i >> 3, i % 8]
      for (const to of getLegalMoves(initial.position, ...from, initial.position.fen.split(' ')[1])) {
        if (
          !initial.options.some(
            ({ next }) => String(next.mf) === String(from) && String(next.mt) === String(to),
          )
        ) {
          wrong = [from, to]
          break
        }
      }
    }
    await move(...wrong)
    await btn('Подсказка')
    await p.locator('.overlay').waitFor()
    await btn('На паузу')
    await p.reload()
    await btn('Продолжить занятие')
    await p.locator('.overlay').waitFor()
    assert.deepEqual((await read()).current.first, wrong)
    await move(source, initial.options[0].next.mt)
    await p.getByText(/^Верно/).waitFor()
    await p.reload()
    await btn('Продолжить занятие')
    await p.getByText(/^Верно/).waitFor()
    assert.equal((await read()).answers.length, 1)
    if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + 'answer' + width + '.png' })
    for (let i = 0; i < 20; i++) {
      run = await read()
      if (run.ended) break
      if (run.current.solved) {
        await p.locator('.daily .primary').click()
      } else {
        const { next } = currentCard(deck, run).options[0]
        await move(next.mf, next.mt)
        await p.getByText(/^Верно/).waitFor()
      }
    }
    run = await read()
    if (!run.ended) await p.locator('.daily .primary').click()
    await p.getByText('Занятие завершено').waitFor()
    run = await read()
    assert.ok(run.answers.some((a) => a.retry && a.id === run.answers[0].id))
    await check()
    await btn('На главную')
    await btn('10 мин')
    await btn('К учебнику')
    await btn('Продолжить занятие')
    assert.equal((await read()).minutes, 10)
    await btn('Завершить')
    await btn('На главную')
    await btn('5 мин')
    await p.locator('.board.active').waitFor()
    assert.equal((await read()).minutes, 5)
    await check()
    assert.deepEqual(errors, [])
    console.log(width, 'passed')
    await p.close()
  }
} finally {
  await browser.close()
}
