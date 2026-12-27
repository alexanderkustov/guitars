// Run against a production build so the tests exercise real lazy chunk failures.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { instruments } from '../src/collection.js'

const server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false } })
const url = server.resolvedUrls.local[0]
const errors = []
const byId = id => instruments.find(entry => entry.id === id)

async function checkPreview(page, entry) {
  await page.locator('#preview img').waitFor()
  assert.equal(await page.locator('#preview img').getAttribute('alt'), entry.name)
  assert.ok((await page.locator('#preview img').getAttribute('src')).endsWith('/fallbacks/' + entry.id + '.webp'))
  assert.equal(await page.locator('#instrument').textContent(), entry.name)
  assert.equal(await page.locator('#setup-summary').textContent(), entry.summary)
  assert.equal(new URL(page.url()).searchParams.get('guitar'), entry.id)
  assert.ok(await page.locator('#cycle-studio').isHidden())
  assert.ok(await page.locator('#camera').isHidden())
  assert.ok(await page.locator('#camera-views').isHidden())
  assert.ok(await page.locator('#hotspots-toggle').isHidden())
  assert.ok(await page.locator('#hotspots').isHidden())
  assert.ok(await page.locator('#hotspot-card').isHidden())
  assert.ok(await page.locator('#hint').isHidden())
}

async function noWebGL(page) {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type === 'webgl2' ? null : original.call(this, type, ...args)
    }
  })
  const scripts = []
  const images = []
  page.on('request', request => {
    if (request.resourceType() === 'script') scripts.push(request.url())
    if (request.resourceType() === 'image') images.push(request.url())
  })
  await page.goto(url + '?guitar=kiesel-zeus')
  await checkPreview(page, byId('kiesel-zeus'))
  assert.ok(!images.some(src => src.includes('/thumbnails/')))
  const initialScripts = scripts.length
  const initialImages = images.length
  await page.keyboard.press('g')
  const cards = await page.locator('.catalog-card').evaluateAll(cards => Promise.all(cards.map(async card => {
    const image = card.querySelector('.card-thumb img')
    await image.decode()
    return [image.currentSrc, {
      maker: card.querySelector('.card-maker').textContent,
      model: card.querySelector('.card-name').textContent
    }]
  })))
  assert.equal(cards.length, instruments.length)
  const byImage = new Map(cards)
  for (const { name, manufacturer, id } of instruments) {
    const { maker, model } = byImage.get(url + `thumbnails/${id}.webp`)
    assert.equal(maker, manufacturer)
    assert.equal(name.startsWith(maker + ' ') ? maker + ' ' + model : model, name)
  }
  await page.selectOption('#catalog-sort', 'oldest')
  assert.equal(await page.locator('.card-name').first().textContent(), 'MIJ 1989')
  await page.selectOption('#filter-strings', '7')
  assert.equal(await page.locator('.catalog-card').count(), 4)
  await page.click('#catalog-clear')
  assert.equal(scripts.length, initialScripts, 'opening Collection loads no additional JavaScript')
  assert.ok(images.slice(initialImages).every(src => src.includes('/thumbnails/')))
  await page.keyboard.press('Escape')
  await page.keyboard.press('ArrowLeft')
  for (const entry of instruments) {
    await checkPreview(page, entry)
    await page.click('#next')
  }
  await checkPreview(page, instruments[0])
  assert.ok(!scripts.some(src => /\/(stage|three.module|ibanez)-/.test(src)))
  await page.locator('.swatch-btn').nth(4).click()
  await checkPreview(page, instruments[4])
  await page.keyboard.press('/')
  await page.waitForSelector('#catalog-search:focus')
  await page.keyboard.type('Ibanez')
  await page.keyboard.press('Enter')
  await checkPreview(page, byId('pgm301')) // first Ibanez in oldest-first order
  assert.equal(await page.getAttribute('#open-catalog', 'aria-expanded'), 'false')
  await page.keyboard.press('ArrowLeft')
  await checkPreview(page, byId('ict700'))
  await page.setViewportSize({ width: 390, height: 844 })
  await page.keyboard.press('/')
  await page.waitForSelector('#catalog-search:focus')
  await page.fill('#catalog-search', 'pgm301')
  await page.click('#toggle-filters')
  await page.selectOption('#filter-manufacturer', 'Ibanez')
  assert.equal(await page.textContent('#catalog-count'), `1 of ${instruments.length} guitars`)
  await page.click('.catalog-card')
  await checkPreview(page, byId('pgm301'))
  await page.route('**/fallbacks/ict700.webp', route => route.abort())
  await page.click('#prev')
  await page.getByText('Preview unavailable', { exact: false }).waitFor()
  await page.keyboard.press('ArrowRight')
  await checkPreview(page, byId('pgm301'))
}

async function failures(page) {
  let unblock
  const stall = new Promise(resolve => { unblock = resolve })
  await page.route('**/stage-*.js', async route => {
    await stall
    await route.abort()
  }, { times: 1 })
  await page.goto(url + '?guitar=pgm301', { waitUntil: 'domcontentloaded' })
  await page.getByText('Loading Ibanez PGM301…').waitFor()
  unblock()
  await checkPreview(page, byId('pgm301'))
  await page.route('**/thumbnails/pgm301.webp', route => route.abort())
  await page.click('#open-catalog')
  const thumb = page.locator('.catalog-card.is-current .card-thumb')
  await thumb.locator('img').waitFor({ state: 'detached' })
  assert.ok(await thumb.evaluate(el => el.style.background), 'a missing thumbnail shows the finish')
  await thumb.click()
  await checkPreview(page, byId('pgm301'))
  await page.route('**/ibanez-*.js', route => route.abort())
  await page.click('#retry')
  await page.getByText('3D model unavailable', { exact: false }).waitFor()
  await checkPreview(page, byId('pgm301'))
  await page.click('#prev')
  await page.waitForSelector('[data-view="interactive"] canvas')
  await page.click('#cycle-studio')
  assert.equal(await page.locator('#studio-label').textContent(), 'Eclipse')
  await page.click('#camera')
  await page.locator('#camera-views').waitFor()
  await page.evaluate(() => {
    const canvas = document.querySelector('#canvas-container canvas')
    canvas.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()
  })
  await checkPreview(page, byId('ict700'))
  await page.click('#prev')
  await checkPreview(page, byId('rg752m'))
  await page.unroute('**/ibanez-*.js')
  await page.click('#retry')
  await page.waitForSelector('[data-view="interactive"] canvas')
  assert.equal(await page.locator('#instrument').textContent(), byId('rg752m').name)
  await page.evaluate(() => {
    WebGL2RenderingContext.prototype.drawElements = () => { throw Error('Simulated frame failure') }
    window.dispatchEvent(new Event('resize'))
  })
  await checkPreview(page, byId('rg752m'))
}

try {
  const browser = await chromium.launch({ channel: 'chromium' })
  try {
    for (const scenario of [noWebGL, failures]) {
      const page = await browser.newPage({ reducedMotion: 'reduce' })
      page.on('pageerror', error => errors.push(error.message))
      await scenario(page)
      assert.deepEqual(errors, [])
      console.log(scenario.name, 'passed')
      await page.close()
    }
  } finally {
    await browser.close()
  }
} finally {
  await server.close()
}
