import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
import { library, linePositions } from '../src/repertoireIndex.js'
import { units, prepare, positions, key } from '../src/practice.js'
import { examples } from '../src/examples.js'
import { errors } from '../src/errors.js'
import { forks } from '../src/forks.js'
import { decisions as plans } from '../src/decisions.js'
import { steps } from '../src/intro.js'
const { chromium } = createRequire(import.meta.url)('playwright-core')
const base = process.argv[2] || 'http://127.0.0.1:5195/'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  for (const width of [390, 1440, 320, 768]) {
    const mobile = width < 800,
      dark = width === 390 || width === 768
    const p = await browser.newPage({
      viewport: { width, height: mobile ? 844 : 920 },
      hasTouch: mobile,
      isMobile: mobile,
    })
    p.setDefaultTimeout(4500)
    if (process.env.FAST_CLOCK) await p.clock.install()
    const issues = []
    p.on('pageerror', (e) => issues.push(e.message))
    p.on('console', (e) => {
      if (e.type() === 'error') issues.push(e.text())
    })
    p.on('response', (r) => {
      if (r.status() >= 400) issues.push(r.url())
    })
    const check = async () =>
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), p.url())
    const shot = async (id) => {
      if (process.env.SHOTS)
        await p.screenshot({ path: process.env.SHOTS + '/' + id + width + '.png', fullPage: true })
    }
    const click = async (s) =>
      p
        .locator(s)
        .first()
        .evaluate((el) => el.click())
    const cell = ([r, c]) => '[data-square="' + (8 * r + c) + '"]'
    const move = async (next) => {
      await click(cell(next.mf))
      await click(cell(next.mt))
    }
    let seen = 0
    async function verify(pos) {
      const result = await p.evaluate(() =>
        [...document.querySelectorAll('[data-at]')]
          .map((el) => el.dataset.at + el.querySelector('use').getAttribute('href').slice(-2))
          .sort(),
      )
      assert.deepEqual(
        result,
        pos.board
          .flat()
          .flatMap((v, i) => (v ? [i + v] : []))
          .sort(),
        p.url() + ' ' + pos.san,
      )
      seen++
    }
    await p.goto(base)
    await p.evaluate(
      (dark) => localStorage.setItem('chess_book_v2', JSON.stringify({ audio: false, dark, animate: false })),
      dark,
    )
    await p.reload()
    await p.locator('.entry').first().waitFor()
    await check()
    await shot('home')
    await p.getByRole('searchbox').fill('B92')
    assert.equal(await p.locator('.entry').count(), 1)
    await p.getByText('За белых', { exact: true }).first().click()
    assert.equal(await p.locator('.entry').count(), 0)
    await p.getByText('За чёрных', { exact: true }).first().click()
    await p.locator('.entry').first().click()
    await p.getByLabel('Вариант', { exact: true }).selectOption('1')
    await p.reload()
    assert.equal(await p.getByLabel('Вариант', { exact: true }).inputValue(), '1')
    await p.goBack()
    await p.locator('.entry').first().waitFor()
    await p.goForward()
    await p.locator('.moves').waitFor()
    await p.goto(base + '#lesson')
    await p.locator('.workspace .primary').waitFor()
    for (const [i, [pos]] of steps.entries()) {
      await verify(pos)
      if (i === 6) {
        await click('.panel button')
        await move(steps[7][0])
      } else if (i === 11) await p.getByText('Нет', { exact: true }).click()
      else if (i < 12) await click('.panel .primary')
    }
    await check()
    const full = width === 390 || width === 1440
    for (const u of full ? units : units.slice(0, 2)) {
      const { decisions } = prepare(u)
      await p.goto(base + '#practice/' + u.id)
      await p.getByText('Попробовать', { exact: true }).waitFor()
      await check()
      for (const { position, target } of decisions) {
        await click('.practice .primary')
        await verify(position)
        await move(target)
        await verify(target)
      }
      await check()
      if (u === units[0]) {
        await p.reload()
        await p.locator('.practice strong').first().waitFor()
        await shot('practice')
      }
      assert.equal(
        await p.evaluate((k) => JSON.parse(localStorage.chess_book_v2)[k].done, key(u.id)),
        true,
        u.id,
      )
    }
    const opened = new Set()
    for (const { id, o, v } of full ? library : library.slice(0, 2)) {
      const url = base + '#opening/' + id + '/'
      async function playback(mode, seq) {
        await p.goto(url + mode)
        await p.waitForFunction(
          (n) => document.querySelectorAll('.moves button').length === n,
          seq.length - 1,
        )
        await verify(seq[0])
        for (let i = 1; i < seq.length; i++) {
          await click('.moves button:nth-child(' + i + ')')
          await verify(seq[i])
          if (mode === 'learn')
            assert.ok(
              (await p.locator('.panel').innerText()).includes(v.moves[i - 1].note.replace(/^⭐\s*/, '')),
              id + i,
            )
        }
        await check()
      }
      await playback('learn', linePositions(v))
      if (id === library[0].id) await shot('opening')
      await p.goto(url + 'plan')
      await p.getByText(plans[id][1], { exact: true }).click()
      await p.locator('.strategy').waitFor()
      await verify(linePositions(v).at(-1))
      await check()
      await p.goto(url + 'deep')
      await p.getByText('Разыграть развилку', { exact: true }).click()
      const branches = new Set(),
        f = forks[id]
      for (let b = 0; b < f.branches.length; b++) {
        await p.getByText('Показать разбор', { exact: true }).waitFor()
        const title = await p.locator('.panel h2').innerText()
        const branch = f.branches.find((x) => title.endsWith(' ' + x.move + '?'))
        assert(branch, title)
        branches.add(branch.move)
        const root = positions(f.start + ' ' + branch.move).at(-1)
        await verify(root)
        const next = positions(branch.answers[0], root.fen)[1]
        await move(next)
        await p.getByText('Попробовать ещё раз', { exact: true }).waitFor()
        await verify(next)
        await check()
        await click('.panel .primary')
      }
      assert.equal(branches.size, f.branches.length)
      if (width === 1440 || !full) {
        await p.goto(url + 'repeat')
        for (const pos of linePositions(v).slice(1)) {
          if (pos.previousFen.split(' ')[1] !== o.playAs[0]) {
            if (process.env.FAST_CLOCK) {
              await p.locator('.board:not(.active)').waitFor()
              await p.clock.fastForward(650)
            }
            continue
          }
          await p.locator('.board.active').waitFor()
          await move(pos)
        }
        await p.getByText('Вариант пройден', { exact: true }).waitFor()
        await verify(linePositions(v).at(-1))
      }
      if (opened.has(o.id)) continue
      opened.add(o.id)
      await playback('model', positions(examples[o.id].moves))
      for (const [mode, g] of [
        ['trap', errors[o.id]],
        ['error', examples[o.id]],
      ]) {
        await p.goto(url + mode)
        await p.getByText('Показать разбор', { exact: true }).waitFor()
        const seq = positions(g.moves),
          root = seq[g.ply]
        await verify(root)
        await move(positions(g.best, root.fen)[1])
        await p.getByText('Как избежать ошибки', { exact: true }).click()
        await verify(positions(g.avoid, seq[g.ply - 1].fen)[1])
        await click('[aria-label="В начало"]')
        await verify(seq[g.ply - 1])
        await check()
      }
    }
    assert.deepEqual(issues, [])
    console.log(width, seen, 'boards checked')
    await p.close()
  }
} finally {
  await browser.close()
}
