// Generate branded Open Graph cover (1200x630 JPG) and raster favicons (48x48, 180x180 PNG)
// using the Vault design system, real fonts, pick mark, and high-res instrument renders.
import { readFile, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'

async function dataUri(relPath, mime) {
  const buf = await readFile(new URL(relPath, import.meta.url))
  return `data:${mime};base64,${buf.toString('base64')}`
}

const pickSvg = await readFile(new URL('../src/viewer/pick.svg', import.meta.url), 'utf8')
const [bebasFont, manropeLatin, manropeLatinExt, jp7Img, yjmRedImg, kieselImg] = await Promise.all([
  dataUri('../node_modules/@fontsource/bebas-neue/files/bebas-neue-latin-400-normal.woff2', 'font/woff2'),
  dataUri('../node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2', 'font/woff2'),
  dataUri('../node_modules/@fontsource-variable/manrope/files/manrope-latin-ext-wght-normal.woff2', 'font/woff2'),
  dataUri('../public/fallbacks/jp7.webp', 'image/webp'),
  dataUri('../public/fallbacks/yjm-red.webp', 'image/webp'),
  dataUri('../public/fallbacks/kiesel-zeus.webp', 'image/webp')
])

const ogHtml = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>
  @font-face {
    font-family: 'Bebas Neue';
    font-style: normal;
    font-weight: 400;
    src: url(${bebasFont}) format('woff2');
  }
  @font-face {
    font-family: 'Manrope';
    font-style: normal;
    font-weight: 200 800;
    src: url(${manropeLatinExt}) format('woff2');
    unicode-range: U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF;
  }
  @font-face {
    font-family: 'Manrope';
    font-style: normal;
    font-weight: 200 800;
    src: url(${manropeLatin}) format('woff2');
    unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1200px;
    height: 630px;
    overflow: hidden;
    background: #10100f;
    color: #f6f3ea;
    font-family: 'Manrope', -apple-system, sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  .card {
    position: relative;
    width: 1200px;
    height: 630px;
    background:
      radial-gradient(ellipse 62% 88% at 73% 48%, #484640 0%, #242320 44%, #131312 76%, #0d0d0c 100%);
    overflow: hidden;
  }
  .card::before {
    content: '';
    position: absolute;
    inset: 0;
    background:
      linear-gradient(90deg, rgba(16, 16, 15, 0.94) 0%, rgba(16, 16, 15, 0.85) 36%, rgba(16, 16, 15, 0.22) 60%, rgba(16, 16, 15, 0.04) 100%),
      linear-gradient(0deg, rgba(16, 16, 15, 0.58) 0%, transparent 26%);
    z-index: 2;
    pointer-events: none;
  }
  .frame {
    position: absolute;
    inset: 22px;
    border: 1px solid rgba(248, 244, 232, 0.16);
    border-radius: 16px;
    z-index: 5;
    pointer-events: none;
  }
  .copy {
    position: absolute;
    left: 68px;
    top: 66px;
    bottom: 66px;
    width: 530px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    z-index: 4;
  }
  .brand-row {
    display: flex;
    align-items: center;
    gap: 14px;
  }
  .pick {
    width: 28px;
    height: 32px;
    flex: none;
  }
  .pick svg {
    width: 100%;
    height: 100%;
    display: block;
    filter: drop-shadow(0 2px 10px rgba(255, 219, 83, 0.28));
  }
  .eyebrow {
    font-size: 13px;
    font-weight: 700;
    letter-spacing: 0.22em;
    text-transform: uppercase;
    color: #ffdb53;
  }
  .hero-text {
    margin-top: 24px;
  }
  h1 {
    font-family: 'Bebas Neue', sans-serif;
    font-size: 152px;
    line-height: 0.88;
    letter-spacing: 0.03em;
    color: #f6f3ea;
    font-weight: 400;
  }
  .tagline {
    margin-top: 22px;
    font-size: 23px;
    line-height: 1.42;
    color: #dfdcd3;
    font-weight: 500;
    max-width: 460px;
  }
  .brands {
    margin-top: 14px;
    font-size: 15px;
    line-height: 1.55;
    color: #9e9b93;
    font-weight: 500;
    max-width: 455px;
  }
  .footer-row {
    display: flex;
    align-items: center;
    gap: 18px;
  }
  .pill {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    padding: 9px 18px;
    border-radius: 999px;
    border: 1px solid rgba(255, 219, 83, 0.42);
    background: rgba(255, 219, 83, 0.1);
    font-size: 14px;
    font-weight: 600;
    letter-spacing: 0.06em;
    color: #ffdb53;
  }
  .dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #ffdb53;
    box-shadow: 0 0 10px rgba(255, 219, 83, 0.7);
  }
  .domain {
    font-size: 15px;
    font-weight: 600;
    letter-spacing: 0.04em;
    color: #bcbab3;
  }
  .stage {
    position: absolute;
    inset: 0;
    z-index: 1;
  }
  .guitar {
    position: absolute;
    width: auto;
    object-fit: contain;
    transform-origin: center center;
  }
  .guitar.left {
    right: 325px;
    top: 48px;
    height: 545px;
    transform: rotate(-14deg);
    opacity: 0.62;
    filter: drop-shadow(0 20px 36px rgba(0, 0, 0, 0.8)) brightness(0.88);
  }
  .guitar.right {
    right: 52px;
    top: 52px;
    height: 540px;
    transform: rotate(14deg);
    opacity: 0.7;
    filter: drop-shadow(0 20px 36px rgba(0, 0, 0, 0.8)) brightness(0.92);
  }
  .guitar.hero {
    right: 176px;
    top: 18px;
    height: 594px;
    transform: rotate(5deg);
    z-index: 3;
    filter: drop-shadow(0 28px 48px rgba(0, 0, 0, 0.9));
  }
  .gold-glow {
    position: absolute;
    right: 130px;
    top: 100px;
    width: 440px;
    height: 440px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(255, 219, 83, 0.16) 0%, transparent 68%);
    z-index: 0;
  }
</style>
</head>
<body>
  <div class="card">
    <div class="gold-glow"></div>
    <div class="stage">
      <img class="guitar left" src="${yjmRedImg}" alt="" />
      <img class="guitar right" src="${kieselImg}" alt="" />
      <img class="guitar hero" src="${jp7Img}" alt="" />
    </div>
    <div class="copy">
      <div>
        <div class="brand-row">
          <span class="pick">${pickSvg}</span>
          <span class="eyebrow">Interactive 3D Studio</span>
        </div>
        <div class="hero-text">
          <h1>The Vault</h1>
          <p class="tagline">Interactive 3D showcase of 16 procedurally modeled guitars.</p>
          <p class="brands">Music Man · Ibanez · Fender · Gibson · Kiesel · Charvel · Dean · Córdoba · Godin</p>
        </div>
      </div>
      <div class="footer-row">
        <span class="pill"><span class="dot"></span>3D WebGL2 Studio</span>
        <span class="domain">guitars.alxndr.co</span>
      </div>
    </div>
    <div class="frame"></div>
  </div>
</body>
</html>`

const faviconHtml = `<!doctype html>
<html>
<head><meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 48px; height: 48px;
    display: grid; place-items: center;
    background: transparent;
  }
  svg { width: 38px; height: 42px; display: block; }
</style></head>
<body>${pickSvg}</body>
</html>`

const appleTouchHtml = `<!doctype html>
<html>
<head><meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 180px; height: 180px;
    display: grid; place-items: center;
    background: radial-gradient(circle at 50% 42%, #2b2926 0%, #151514 62%, #10100f 100%);
  }
  svg {
    width: 108px;
    height: 120px;
    display: block;
    filter: drop-shadow(0 8px 18px rgba(0, 0, 0, 0.55));
  }
</style></head>
<body>${pickSvg}</body>
</html>`

const browser = await chromium.launch({
  channel: 'chromium',
  args: process.env.CI ? ['--use-angle=swiftshader'] : []
})
try {
  // 1. OG Cover (1200x630 JPG)
  const ogPage = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
  await ogPage.setContent(ogHtml, { waitUntil: 'load' })
  await ogPage.evaluate(() => document.fonts.ready)
  const ogBuffer = await ogPage.screenshot({ type: 'jpeg', quality: 92 })
  await writeFile('public/og-cover.jpg', ogBuffer)
  console.log(`public/og-cover.jpg (${ogBuffer.length} bytes)`)
  await ogPage.close()

  // 2. Favicon 48x48 PNG (transparent)
  const favPage = await browser.newPage({ viewport: { width: 48, height: 48 }, deviceScaleFactor: 1 })
  await favPage.setContent(faviconHtml)
  const favBuffer = await favPage.screenshot({ type: 'png', omitBackground: true })
  await writeFile('public/favicon-48.png', favBuffer)
  console.log(`public/favicon-48.png (${favBuffer.length} bytes)`)
  await favPage.close()

  // 3. Apple Touch Icon 180x180 PNG (opaque Obsidian background)
  const applePage = await browser.newPage({ viewport: { width: 180, height: 180 }, deviceScaleFactor: 1 })
  await applePage.setContent(appleTouchHtml)
  const appleBuffer = await applePage.screenshot({ type: 'png' })
  await writeFile('public/apple-touch-icon.png', appleBuffer)
  console.log(`public/apple-touch-icon.png (${appleBuffer.length} bytes)`)
  await applePage.close()
} finally {
  await browser.close()
}
