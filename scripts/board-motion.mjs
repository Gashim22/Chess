// Run separately from the benchmark. Reading geometry on every move affects profiling.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('playwright-core')
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
    reducedMotion: 'no-preference',
  })
  await page.goto(process.argv[2] || 'http://127.0.0.1:4173/')
  await page.getByText('Французская защита', { exact: true }).last().click()
  await page.locator('.board').waitFor()
  const result = await page.evaluate(async () => {
    const buttons = document.querySelectorAll('.panel .nav button')
    const board = document.querySelector('.board')
    const pieces = () => [...board.querySelectorAll('.piece')]
    const frame = () => new Promise((resolve) => requestAnimationFrame(resolve))
    const failures = []
    let count = 0
    await frame()
    await Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {})))
    for (let i = 0; i < 38; i++) {
      const before = new Map(pieces().map((e) => [e, e.dataset.at]))
      const button = buttons[i < 19 ? 2 : 1]
      if (button.disabled) throw new Error('Вариант изменился. Проверьте тестовую линию.')
      button.click()
      await frame()
      const moved = pieces().filter((e) => before.has(e) && before.get(e) !== e.dataset.at)
      if (moved.length !== (i === 18 || i === 19 ? 2 : 1)) failures.push([i, 'lost piece identity'])
      const transitions = []
      for (const piece of moved) {
        count++
        const motion = piece.getAnimations().find((a) => a.transitionProperty === 'transform')
        if (!motion) {
          failures.push([i, before.get(piece), piece.dataset.at, 'no transition'])
          continue
        }
        // Seek to a known intermediate time. This test must work on a busy CI runner too.
        motion.pause()
        motion.currentTime = motion.effect.getTiming().duration * 0.35
        const rect = (at) => board.querySelector('[data-square="' + at + '"]').getBoundingClientRect()
        const from = rect(before.get(piece)),
          to = rect(piece.dataset.at),
          mid = piece.getBoundingClientRect()
        const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
        if (
          distance(mid, from) < 1 ||
          distance(mid, to) < 1 ||
          distance(mid, from) + distance(mid, to) > distance(from, to) + 1
        )
          failures.push([i, 'invalid trajectory'])
        transitions.push(motion)
      }
      transitions.forEach((a) => a.finish())
      await frame()
    }
    await Promise.all(board.getAnimations({ subtree: true }).map((a) => a.finished.catch(() => {})))
    return { count, failures, remaining: pieces().length }
  })
  console.log(result)
  assert.deepEqual(result, { count: 40, failures: [], remaining: 32 })
} finally {
  await browser.close()
}
