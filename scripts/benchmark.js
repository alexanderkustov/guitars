// Measure the same production navigation sequence, including on older builds.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { instruments } from '../src/collection.js'

function installProbe() {
  window.__THREE_DEVTOOLS__ = new EventTarget()
  window.__THREE_DEVTOOLS__.addEventListener('observe', ({ detail }) => {
    if (!detail.isWebGLRenderer) return
    window.renderer = detail
    detail.info.autoReset = false
  })
  const raf = requestAnimationFrame
  window.framesDrawn = []
  window.requestAnimationFrame = callback => raf(time => {
    const info = window.renderer?.info
    info?.reset()
    callback(time)
    if (info?.render.calls) {
      window.lastDraw = performance.now()
      window.framesDrawn.push({ time, calls: info.render.calls })
    }
  })
}

function summarize(runs) {
  const times = runs.flatMap(run => run.slice(1).map((f, i) => f.time - run[i].time)).sort((a, b) => a - b)
  const percentile = p => +times[Math.floor((times.length - 1) * p)].toFixed(1)
  const frames = runs.flat()
  return {
    frames: frames.length, medianMs: percentile(.5), p95Ms: percentile(.95), worstMs: percentile(1),
    meanCalls: Math.round(frames.reduce((sum, f) => sum + f.calls, 0) / frames.length)
  }
}

async function measure(browser, url, width, height, deviceScaleFactor, mobile) {
  const page = await browser.newPage({
    viewport: { width, height }, deviceScaleFactor, isMobile: mobile, hasTouch: mobile,
    reducedMotion: 'no-preference'
  })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  await page.addInitScript(installProbe)
  await page.goto(url + '?stats', { waitUntil: 'networkidle' })
  await page.waitForFunction(() => performance.now() - window.lastDraw > 500)
  console.log(width, height, await page.evaluate(() => {
    const gl = window.renderer.getContext()
    const debug = gl.getExtension('WEBGL_debug_renderer_info')
    return [debug && gl.getParameter(debug.UNMASKED_RENDERER_WEBGL), window.renderer.info.memory]
  }))
  let index = 0
  async function step(direction) {
    const result = await page.evaluate(async direction => {
      window.framesDrawn = []
      document.querySelector(direction > 0 ? '#next' : '#prev').click()
      const start = performance.now()
      do {
        await new Promise(resolve => setTimeout(resolve, 50))
        if (performance.now() - start > 20000) throw Error('Viewer did not settle')
      } while (!window.framesDrawn.length || performance.now() - window.lastDraw < 300)
      const heading = document.querySelector('#instrument')
      return {
        frames: window.framesDrawn, name: heading.getAttribute('aria-label') ?? heading.textContent,
        id: new URL(location).searchParams.get('guitar'), memory: window.renderer.info.memory,
        stats: window.guitarStats?.()
      }
    }, direction)
    index = (index + direction + instruments.length) % instruments.length
    assert.equal(result.name, instruments[index].name)
    assert.equal(result.id, instruments[index].id)
    if (result.stats) {
      assert.ok(result.stats.cached >= 3 && result.stats.cached <= (mobile ? 4 : 6))
      assert.ok(result.stats.geometryBytes > 0 && result.stats.textureBytes > 0)
    }
    assert.deepEqual(errors, [])
    return result
  }

  await step(1)
  await step(-1)
  const warm = []
  for (const direction of [1, -1, 1, -1]) warm.push((await step(direction)).frames)
  console.log('Warm', summarize(warm))
  const tour = []
  for (let i = 0; i < instruments.length; i++) {
    const { frames, memory, id, stats } = await step(1)
    console.log(id, memory, stats ? {
      tier: stats.tier,
      cached: stats.cached,
      modelMiB: Math.round((stats.geometryBytes + stats.textureBytes) / 2 ** 20)
    } : '')
    tour.push(frames)
  }
  console.log('Tour', summarize(tour))
  await page.close()
}

const server = await preview({
  build: { outDir: process.argv[2] || 'dist' },
  preview: { host: '127.0.0.1', port: 0, open: false }
})
try {
  const browser = await chromium.launch({ channel: 'chromium' })
  try {
    console.log('Chromium', browser.version())
    const url = server.resolvedUrls.local[0]
    await measure(browser, url, 1440, 900, 2, false)
    await measure(browser, url, 390, 844, 3, true)
  } finally {
    await browser.close()
  }
} finally {
  await server.close()
}
