// Optional diagnostic, run against a production preview with Playwright available.
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('playwright-core')
const b = await chromium.launch({ channel: 'chrome' })
try {
  for (const width of [1440, 390]) {
    const p = await b.newPage({
      viewport: { width, height: width === 390 ? 844 : 900 },
      isMobile: width === 390,
      hasTouch: width === 390,
      deviceScaleFactor: width === 390 ? 2 : 1,
    })
    const c = await p.context().newCDPSession(p)
    await c.send('Performance.enable')
    await p.goto(process.argv[2] || 'http://127.0.0.1:4173/')
    await p.locator('.entry').first().click()
    await p.locator('.board').waitFor()
    if (width === 390) await c.send('Emulation.setCPUThrottlingRate', { rate: 4 })
    await p.waitForTimeout(500)
    const metrics = async () =>
      Object.fromEntries((await c.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]))
    const a = await metrics()
    const res = await p.evaluate(async () => {
      const nav = document.querySelectorAll('.panel .nav button'),
        board = document.querySelector('.board')
      const frames = [],
        times = []
      let t = performance.now(),
        run = true
      function frame() {
        const now = performance.now()
        frames.push(now - t)
        t = now
        if (run) requestAnimationFrame(frame)
      }
      requestAnimationFrame(frame)
      for (let i = 0; i < 36; i++) {
        const start = performance.now()
        nav[i % 6 < 3 ? 2 : 1].click()
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        times.push(performance.now() - start)
        await new Promise((resolve) => setTimeout(resolve, 65))
      }
      run = false
      const pct = (ar, q) => Math.round(ar.sort((a, b) => a - b)[Math.floor(ar.length * q)] * 10) / 10
      return {
        nodes: board.querySelectorAll('*').length,
        p95frame: pct(frames, 0.95),
        p95twoRAF: pct(times, 0.95),
        slow: frames.filter((x) => x > 50).length,
      }
    })
    const z = await metrics()
    console.log({
      width,
      ...res,
      ...Object.fromEntries(
        ['TaskDuration', 'LayoutDuration', 'RecalcStyleDuration'].map((k) => [
          k,
          Math.round((z[k] - a[k]) * 1000),
        ]),
      ),
    })
    await p.close()
  }
} finally {
  await b.close()
}
