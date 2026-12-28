// Run against a production build so the tests exercise real lazy chunk failures.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { instruments } from '../src/collection.js'
import { modelName } from '../src/viewer/catalog.js'

const server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false } })
const url = server.resolvedUrls.local[0]
const errors = []
const byId = id => instruments.find(entry => entry.id === id)

async function checkHeading(page, entry) {
  const heading = page.getByRole('heading', { level: 1, name: entry.name, exact: true })
  assert.equal(await page.locator('h1').count(), 1)
  assert.equal(await heading.locator('#maker').textContent(), entry.manufacturer)
  assert.equal(await heading.locator('#model').textContent(), modelName(entry).replace(' · ', ' '))
  const title = await heading.boundingBox()
  const facts = await page.locator('#facts').boundingBox()
  assert.ok(title.height > facts.height && title.y + title.height <= facts.y, 'visible heading above the facts')
  const values = await page.locator('#facts li').allTextContents()
  assert.equal(values.length, 4)
  for (const description of [entry.summary, ...values]) {
    assert.ok(await page.getByRole('heading', { level: 1, description }).isVisible(), description)
  }
  assert.ok(await page.getByRole('region', { description: /Specifications.*Browse all/ }).isVisible())
  assert.ok(await page.getByRole('button', { name: 'Specifications', exact: true }).isVisible())
  assert.ok(await page.getByRole('button', { name: 'Browse all', exact: true }).isVisible())
}

async function checkSwatches(page) {
  const swatches = page.locator('.swatch-btn')
  await swatches.first().hover()
  const tip = page.locator('#swatch-tip')
  assert.ok(await tip.isVisible())
  assert.equal(await tip.locator('.tip-finish').textContent(), 'Mystic Dream')
  await page.mouse.move(0, 0)
  assert.ok(await tip.isHidden())
  await page.focus('#prev')
  for (const [index, entry] of instruments.entries()) {
    await page.keyboard.press('Tab')
    const button = swatches.nth(index)
    assert.ok(await button.locator('#swatch-tip').isVisible())
    assert.ok((await button.getAttribute('aria-label')).includes(entry.finish))
    assert.equal(await tip.locator('.tip-finish').textContent(), entry.finish)
    const src = await tip.locator('img').evaluate(async image => {
      await image.decode()
      return image.currentSrc
    })
    assert.equal(src, url + `thumbnails/${entry.id}.webp`)
  }
  await page.keyboard.press('Escape')
  assert.ok(await tip.isHidden())
  assert.equal(new URL(page.url()).searchParams.get('guitar'), 'jp7', 'previews do not select a guitar')
}

async function checkPreview(page, entry) {
  await page.locator('#preview img').waitFor()
  assert.equal(await page.locator('#preview img').getAttribute('alt'), entry.name)
  assert.ok((await page.locator('#preview img').getAttribute('src')).endsWith('/fallbacks/' + entry.id + '.webp'))
  assert.equal(await page.locator('#canvas-container').getAttribute('data-view'), 'static')
  assert.equal(await page.locator('#canvas-container').getAttribute('aria-busy'), 'false')
  assert.ok(await page.locator('#boot-splash').isHidden())
  assert.ok(await page.locator('#stage-loader').isHidden())
  assert.ok(!(await page.locator('#viewer-notice').evaluate(el => el.classList.contains('is-loading'))))
  await checkHeading(page, entry)
  assert.equal(await page.locator('#setup-summary').textContent(), entry.summary)
  assert.equal(new URL(page.url()).searchParams.get('guitar'), entry.id)
  assert.ok(await page.locator('#cycle-studio').isHidden())
  assert.ok(await page.locator('#camera').isHidden())
  assert.ok(await page.locator('#luthier-toggle').isHidden())
  assert.ok(await page.locator('#luthier').isHidden())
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
  assert.deepEqual(await page.locator('#facts li').allTextContents(), ['7-string', '26.5″–25.5″ scale', '24 frets', 'HH'])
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
  await checkSwatches(page)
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
  await page.click('#open-setup')
  assert.match(await page.innerText('#setup-list'), /DiMarzio X2N/)
  await page.keyboard.press('Escape')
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

async function loadingFeedback(page) {
  let releaseStage, releasePoster
  const stallStage = new Promise(resolve => { releaseStage = resolve })
  const stallPoster = new Promise(resolve => { releasePoster = resolve })
  const holdStage = async route => {
    await stallStage
    await route.continue()
  }
  const holdPoster = async route => {
    await stallPoster
    await route.continue()
  }
  await page.route('**/stage-*.js', holdStage)
  await page.route('**/thumbnails/kiesel-zeus.webp', holdPoster)
  await page.goto(url + '?guitar=kiesel-zeus', { waitUntil: 'domcontentloaded' })
  await page.getByText('Loading Kiesel Zeus 2 Yellow…').waitFor()
  assert.ok(await page.locator('#boot-splash').isVisible())
  const browse = page.locator('#open-catalog')
  assert.ok(await browse.evaluate(button => {
    const { x, y, width, height } = button.getBoundingClientRect()
    return button.contains(document.elementFromPoint(x + width / 2, y + height / 2))
  }), 'Browse all is reachable even during the splash')
  await checkHeading(page, byId('kiesel-zeus'))
  assert.equal(await page.locator('#canvas-container').getAttribute('data-view'), 'loading')
  assert.equal(await page.locator('#canvas-container').getAttribute('aria-busy'), 'true')
  assert.ok(await page.locator('#stage-loader').isVisible())
  assert.equal(await page.locator('#stage-loader').getAttribute('data-shape'), 'headless')
  assert.ok(await page.locator('.stage-skeleton').isVisible())
  assert.ok(!(await page.locator('#stage-loader').evaluate(el => el.classList.contains('has-poster'))))
  assert.ok(await page.locator('#viewer-notice.is-loading .loader-spinner').isVisible())
  const previewBox = await page.locator('#preview').boundingBox()
  const loaderBox = await page.locator('#stage-loader').boundingBox()
  assert.deepEqual(loaderBox, previewBox, 'loader matches the exact preview framing box')

  releasePoster()
  await page.waitForSelector('#stage-loader.has-poster .stage-poster.loaded')
  assert.ok((await page.locator('.stage-poster').getAttribute('src')).endsWith('/thumbnails/kiesel-zeus.webp'))
  assert.ok(await page.locator('.stage-poster').evaluate(img => img.naturalWidth > 0))

  releaseStage()
  await page.waitForSelector('[data-view="interactive"] canvas')
  await page.unroute('**/stage-*.js', holdStage)
  await page.unroute('**/thumbnails/kiesel-zeus.webp', holdPoster)
  assert.equal(await page.locator('#canvas-container').getAttribute('aria-busy'), 'false')
  assert.ok(await page.locator('#boot-splash').isHidden())
  assert.ok(await page.locator('#stage-loader').isHidden())
  assert.ok(await page.locator('#viewer-notice').isHidden())

  // Switching to an uncached guitar still shows its tailored skeleton even if the poster fails.
  let releaseIceman
  const stallIceman = new Promise(resolve => { releaseIceman = resolve })
  const holdIceman = async route => {
    await stallIceman
    await route.continue()
  }
  const failPoster = route => route.abort()
  await page.route('**/iceman-*.js', holdIceman)
  await page.route('**/thumbnails/ict700.webp', failPoster)
  await page.click('.swatch-btn[aria-label*="Iceman"]')
  await page.getByText('Loading Ibanez Iceman ICT700…').waitFor()
  assert.ok(await page.locator('#boot-splash').isHidden(), 'boot splash never reappears on subsequent switches')
  assert.ok(await page.locator('#stage-loader').isVisible())
  assert.equal(await page.locator('#stage-loader').getAttribute('data-shape'), 'iceman')
  assert.ok(await page.locator('.stage-skeleton').isVisible())
  assert.ok(await page.locator('#viewer-notice.is-loading .loader-spinner').isVisible())
  await page.waitForFunction(() => !document.querySelector('#stage-loader').classList.contains('has-poster'))

  releaseIceman()
  await page.waitForSelector('[data-view="interactive"] canvas')
  await page.unroute('**/iceman-*.js', holdIceman)
  await page.unroute('**/thumbnails/ict700.webp', failPoster)
  assert.equal(await page.locator('#canvas-container').getAttribute('aria-busy'), 'false')
  assert.ok(await page.locator('#stage-loader').isHidden())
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
  await page.waitForSelector('#stage-loader.has-poster .stage-poster.loaded')
  unblock()
  await checkPreview(page, byId('pgm301'))
  await page.route('**/thumbnails/ict700.webp', route => route.abort())
  await page.locator('.swatch-btn[aria-label*="Iceman"]').hover()
  await page.locator('#swatch-tip img').waitFor({ state: 'detached' })
  assert.equal(await page.innerText('#swatch-tip .tip-finish'), 'Gloss White')
  assert.ok(await page.locator('#swatch-tip .tip-thumb').evaluate(el => el.style.background))
  await page.click('#open-catalog')
  const missingThumb = page.locator('.catalog-card:has-text("Iceman") .card-thumb')
  await missingThumb.locator('img').waitFor({ state: 'detached' })
  assert.ok(await missingThumb.evaluate(el => el.style.background), 'a missing thumbnail shows the finish')
  await page.locator('.catalog-card.is-current').click()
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
  await checkHeading(page, byId('rg752m'))
  await page.evaluate(() => {
    WebGL2RenderingContext.prototype.drawElements = () => { throw Error('Simulated frame failure') }
    window.dispatchEvent(new Event('resize'))
  })
  await checkPreview(page, byId('rg752m'))
}

try {
  const browser = await chromium.launch({ channel: 'chromium' })
  try {
    for (const scenario of [noWebGL, loadingFeedback, failures]) {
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
