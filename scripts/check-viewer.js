// Exercise the shipped viewer at a known viewport with normal WebGL rendering.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { instruments } from '../src/collection.js'

async function checkCatalog(page) {
  const cards = page.locator('.catalog-card')
  const count = page.locator('#catalog-count')
  assert.equal(await count.textContent(), `${instruments.length} guitars`)
  await page.keyboard.press('ArrowRight')
  assert.equal(await page.textContent('.catalog-card:focus .card-name'), 'PGM301')
  await page.keyboard.press('/')
  await page.waitForSelector('#catalog-search:focus')
  await page.keyboard.type('Ibanez')
  await page.selectOption('#filter-manufacturer', 'Ibanez')
  await page.selectOption('#filter-country', 'Japan')
  assert.equal(await page.textContent('#filter-strings option[value="6"]'), '6-string (2)')
  await page.selectOption('#filter-strings', '6')
  await page.selectOption('#filter-pickups', 'HSH')
  await page.selectOption('#filter-bridge', 'fixed')
  assert.equal(await count.textContent(), `1 of ${instruments.length} guitars`)
  assert.equal(await cards.locator('.card-name').textContent(), 'PGM301')
  assert.equal(await cards.locator('.card-date').textContent(), '2003–2008')
  await page.fill('#catalog-search', 'missing')
  assert.equal(await cards.count(), 0)
  assert.equal(await count.textContent(), `0 of ${instruments.length} guitars`)
  await page.click('.catalog-empty button')
  assert.equal(await cards.count(), instruments.length)
  assert.equal(await page.inputValue('#catalog-search'), '')
  await page.selectOption('#catalog-sort', 'manufacturer')
  assert.equal(await cards.first().locator('.card-maker').textContent(), 'Charvel')
  await page.selectOption('#catalog-sort', 'model')
  assert.equal(await cards.nth(1).locator('.card-name').textContent(), 'JP7 · Mystic Dream')
  await page.selectOption('#catalog-sort', 'newest')
  assert.equal(await cards.first().locator('.card-date').textContent(), '2019')
  await page.selectOption('#catalog-sort', 'type')
  assert.equal(await page.locator('.catalog-section-head').count(), 3)
  await page.focus('#catalog-sort')
  await page.keyboard.press('/')
  await page.waitForSelector('#catalog-search:focus')
  await page.keyboard.press('ArrowDown')
  assert.equal(await page.textContent('.catalog-card:focus .card-name'), 'Iceman ICT700')
  await page.keyboard.press('ArrowDown')
  assert.equal(await page.textContent('.catalog-card:focus .card-name'), 'YJM USA Vintage White')
  assert.equal(await page.evaluate(() => window.guitarStats().cached), 3)
  await page.keyboard.press('Escape')
  assert.ok(await page.locator('#open-catalog:focus').count())
}

async function checkViewer(page, url) {
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  await page.goto(url + '?stats&guitar=ict700')
  await page.waitForFunction(() => window.guitarStats?.().cached === 3)
  await page.waitForSelector('[data-view="interactive"] canvas')
  await page.evaluate(() => document.fonts.ready)

  await page.click('#open-catalog')
  const thumbnails = page.locator('.card-thumb img')
  assert.equal(await thumbnails.count(), instruments.length)
  await thumbnails.evaluateAll(images => Promise.all(images.map(image => image.decode())))
  await checkCatalog(page)

  await page.click('#open-setup')
  assert.equal(await page.textContent('#setup-title'), instruments[0].name)
  assert.equal(await page.locator('#setup-list dt').count(), instruments[0].details.length)
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Escape')
  assert.equal(await page.textContent('#instrument'), instruments[0].name)

  // Compare the same region of the guitar before and after each interaction.
  const shot = async () => {
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    return page.screenshot({ clip: { x: 545, y: 300, width: 300, height: 365 } })
  }
  const front = await shot()
  await page.click('#zoom-in')
  assert.ok(!(await shot()).equals(front), 'zoom in changes the view')
  await page.click('#zoom-out')
  assert.ok((await shot()).equals(front), 'inverse zoom restores framing')
  await page.mouse.move(615, 425)
  await page.mouse.down()
  await page.mouse.move(985, 425, { steps: 6 })
  await page.mouse.up()
  assert.ok(!(await shot()).equals(front), 'drag rotates the guitar')
  await page.mouse.dblclick(710, 380)
  assert.ok((await shot()).equals(front), 'double-click restores rotation')
  await page.mouse.wheel(0, -400)
  assert.ok(!(await shot()).equals(front), 'wheel zooms the guitar')
  await page.click('#reset-view')
  assert.ok((await shot()).equals(front), 'reset restores the initial view')

  await page.click('#neighbors')
  assert.equal(await page.getAttribute('#neighbors', 'aria-pressed'), 'true')
  await page.mouse.click(894, 490)
  await page.waitForURL(/guitar=pgm301/)
  await page.keyboard.press('ArrowLeft')
  await page.waitForURL(/guitar=ict700/)
  await page.click('#neighbors')
  for (const light of ['Eclipse', 'Luthier', 'Obsidian']) {
    await page.click('#cycle-studio')
    assert.equal(await page.textContent('#studio-label'), light)
  }

  await page.click('#neighbors')
  await page.setViewportSize({ width: 390, height: 844 })
  assert.ok(await page.locator('#neighbors').isHidden())
  await page.waitForSelector('#neighbors[aria-pressed="false"]', { state: 'attached' })
  await page.click('#open-catalog')
  const header = await page.locator('.catalog-title-wrap').boundingBox()
  const close = await page.locator('#catalog-close').boundingBox()
  assert.ok(close.y < header.y + header.height, 'catalogue close stays in the title row')
  await page.click('#toggle-filters')
  assert.ok(await page.locator('.catalog-filters').evaluate(el => el.clientHeight >= el.scrollHeight))
  await page.selectOption('#filter-strings', '6')
  await page.selectOption('#catalog-sort', 'brand')
  assert.equal(await page.locator('.catalog-section-head').first().textContent(), 'Ibanez (5)')
  await page.fill('#catalog-search', 'pgm301')
  await page.click('.card-thumb img')
  await page.waitForURL(/guitar=pgm301/)
  assert.equal(await page.textContent('#model'), 'PGM301')
  await page.click('#open-setup')
  await page.click('#setup .catalog-close')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.click('#prev')
  await page.waitForURL(/guitar=ict700/)
  await page.waitForSelector('[data-view="interactive"] canvas')
  assert.deepEqual(errors, [])
}

async function checkTouch(browser, url) {
  const page = await browser.newPage({
    viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce'
  })
  await page.goto(url + '?stats')
  await page.waitForFunction(() => window.guitarStats?.().cached === 3)
  await page.waitForSelector('[data-view="interactive"] canvas')
  const client = await page.context().newCDPSession(page)
  const touch = (type, touchPoints) => client.send('Input.dispatchTouchEvent', { type, touchPoints })
  const shot = async () => {
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    return page.screenshot({ clip: { x: 80, y: 185, width: 205, height: 354 } })
  }
  const front = await shot()
  await touch('touchStart', [{ x: 125, y: 300 }])
  await touch('touchMove', [{ x: 265, y: 300 }])
  await touch('touchEnd', [])
  assert.ok(!(await shot()).equals(front), 'one finger rotates the guitar')
  await page.tap('#reset-view')
  assert.ok((await shot()).equals(front), 'reset works on touchscreens')
  const fingers = spread => [{ x: 145 - spread, y: 350, id: 0 }, { x: 225 + spread, y: 350, id: 1 }]
  await touch('touchStart', fingers(0))
  await touch('touchMove', fingers(40))
  await touch('touchEnd', [])
  assert.ok(!(await shot()).equals(front), 'pinch changes zoom')
  await page.tap('#next')
  await page.waitForURL(/guitar=pgm301/)
  await page.tap('#open-catalog')
  await page.tap('#toggle-filters')
  await page.selectOption('#filter-type', 'Nylon')
  await page.tap('#toggle-filters')
  assert.equal(await page.textContent('#filter-count'), '1')
  await page.tap('.catalog-card:has-text("Godin")')
  await page.waitForURL(/guitar=godin-acs/)
  await page.tap('#next')
  await page.waitForURL(/guitar=ict700/)
  await page.close()
}

const server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false } })
try {
  const browser = await chromium.launch({ channel: 'chromium' })
  try {
    const page = await browser.newPage({
      viewport: { width: 1200, height: 800 }, reducedMotion: 'reduce'
    })
    await checkViewer(page, server.resolvedUrls.local[0])
    await page.close()
    await checkTouch(browser, server.resolvedUrls.local[0])
    console.log('Desktop and mobile viewer controls passed')
  } finally {
    await browser.close()
  }
} finally {
  await server.close()
}
