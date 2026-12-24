// Run against one or more local preview ports, e.g. node scripts/board-trace.mjs 4173 4174
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('playwright-core')
const b = await chromium.launch({ channel: 'chrome' })
try {
  for (const port of process.argv.length > 2 ? process.argv.slice(2) : [4173])
    for (const mobile of [false, true]) {
      const p = await b.newPage({
        viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
        isMobile: mobile,
        hasTouch: mobile,
        deviceScaleFactor: mobile ? 2 : 1,
      })
      const c = await p.context().newCDPSession(p)
      await c.send('Performance.enable')
      await p.goto('http://127.0.0.1:' + Number(port))
      await p.getByText('Французская защита', { exact: true }).last().click()
      await p.locator('.board').waitFor()
      if (mobile) await c.send('Emulation.setCPUThrottlingRate', { rate: 4 })
      await p.waitForTimeout(450)
      const metrics = async () =>
        Object.fromEntries((await c.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]))
      const events = []
      c.on('Tracing.dataCollected', ({ value }) => events.push(...value))
      await c.send('HeapProfiler.collectGarbage')
      const start = await metrics()
      await c.send('Tracing.start', {
        categories: 'devtools.timeline,disabled-by-default-devtools.timeline.frame',
        transferMode: 'ReportEvents',
      })
      const res = await p.evaluate(async () => {
        const nav = document.querySelectorAll('.panel .nav button'),
          fig = document.querySelector('.figures')
        const intervals = [],
          latency = [],
          long = []
        let prev,
          run = true,
          removes = 0
        new MutationObserver((list) => {
          for (const r of list) removes += r.removedNodes.length
        }).observe(fig, { childList: true })
        new PerformanceObserver((l) => long.push(...l.getEntries())).observe({ type: 'longtask' })
        function tick(t) {
          if (prev) intervals.push(t - prev)
          prev = t
          if (run) requestAnimationFrame(tick)
        }
        requestAnimationFrame(tick)
        for (let i = 0; i < 38; i++) {
          const t = performance.now()
          nav[i < 19 ? 2 : 1].click()
          await new Promise((r) =>
            requestAnimationFrame(() => {
              latency.push(performance.now() - t)
              r()
            }),
          )
          await new Promise((r) => setTimeout(r, 68))
        }
        await new Promise((r) => setTimeout(r, 240))
        run = false
        const pct = (a) => +a.sort((x, y) => x - y)[Math.floor(a.length * 0.95)].toFixed(1)
        return {
          raf95: pct(intervals),
          next95: pct(latency),
          long: long.length,
          removes,
          active: document.getAnimations().length,
        }
      })
      const end = await metrics()
      const done = new Promise((r) => c.once('Tracing.tracingComplete', r))
      await c.send('Tracing.end')
      await done
      await c.send('HeapProfiler.collectGarbage')
      const after = await metrics()
      const ms = (k) => Math.round((end[k] - start[k]) * 1000)
      const paint = events.filter((e) => e.name === 'Paint' && e.ph === 'X')
      console.log(
        JSON.stringify({
          port,
          mobile,
          ...res,
          task: ms('TaskDuration'),
          layout: ms('LayoutDuration'),
          style: ms('RecalcStyleDuration'),
          paint: Math.round(paint.reduce((x, e) => x + e.dur, 0) / 1000),
          paints: paint.length,
          drops: events.filter((e) => e.name === 'DroppedFrame').length,
          heapMB: +(after.JSHeapUsedSize / 1048576).toFixed(2),
          growthKB: Math.round((after.JSHeapUsedSize - start.JSHeapUsedSize) / 1024),
        }),
      )
      await p.close()
    }
} finally {
  await b.close()
}
