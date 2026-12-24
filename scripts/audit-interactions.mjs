import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('playwright-core')
import assert from 'node:assert/strict'
const b = await chromium.launch({ channel: 'chrome' })
try {
  const p = await b.newPage({ viewport: { width: 360, height: 760 }, reducedMotion: 'reduce' })
  const base = process.argv[2] || 'http://127.0.0.1:5195/'
  p.setDefaultTimeout(3500)
  const errs = []
  p.on('pageerror', (e) => errs.push(e.message))
  await p.goto(base + '#opening/scotch/classical/learn')
  await p.locator('.moves').waitFor()
  await p.keyboard.press('ArrowRight')
  await p.locator('.sq.last').first().waitFor()
  await p.getByText('Контроль полей', { exact: false }).first().click()
  assert.equal(await p.locator('.controlled').count(), 2)
  assert.equal(await p.locator('.attack').count(), 2)
  const sq = (n) => p.locator('[data-square="' + n + '"]')
  const a = await sq(0).boundingBox()
  await p.getByLabel('Перевернуть доску').click()
  const z = await sq(0).boundingBox()
  assert(z.x > a.x && z.y > a.y)
  await p.goto(base + '#opening/scotch/classical/repeat')
  await p.locator('.board.active').waitFor()
  await sq(52).press('Enter')
  assert.equal(await sq(52).getAttribute('aria-pressed'), 'true')
  await sq(36).press('Space')
  await p.locator('[data-at="36"]').waitFor()
  await p.evaluate(() => (localStorage.chess_book_v2 = '{"lesson":{"step":4,"message":{}}}'))
  await p.goto(base + '#lesson')
  await p.reload()
  await p.locator('[role=alert]').waitFor()
  await p.locator('.primary').first().click()
  assert.equal(await p.evaluate(() => localStorage.chess_book_v2), '{"lesson":{"step":4,"message":{}}}')
  await p.evaluate(
    () =>
      (localStorage.chess_book_v2 = JSON.stringify({
        practice_v3_scotch: { step: 30, done: true, completed: true, solved: true, due: 123 },
      })),
  )
  await p.goto(base + '#practice/scotch')
  await p.reload()
  await p.getByText(/Состав задания изменился/).waitFor()
  await p.getByText('Попробовать', { exact: true }).click()
  await p.locator('.board.active').waitFor()
  assert.deepEqual(errs, [])
  console.log('keyboard, flip, controls, damaged and stale saves passed')
} finally {
  await b.close()
}
