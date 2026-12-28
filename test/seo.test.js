import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

function readPngSize(bytes) {
  assert.equal(bytes.toString('hex', 0, 8), '89504e470d0a1a0a', 'valid PNG signature')
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) }
}

function readJpegSize(bytes) {
  assert.equal(bytes[0], 0xff)
  assert.equal(bytes[1], 0xd8)
  let i = 2
  while (i < bytes.length) {
    assert.equal(bytes[i], 0xff)
    const marker = bytes[i + 1]
    const len = bytes.readUInt16BE(i + 2)
    if (marker === 0xc0 || marker === 0xc2) {
      return { height: bytes.readUInt16BE(i + 5), width: bytes.readUInt16BE(i + 7) }
    }
    i += 2 + len
  }
  throw new Error('SOF marker not found in JPEG')
}

test('SEO raster assets exist with expected dimensions', () => {
  const og = readJpegSize(readFileSync(new URL('../public/og-cover.jpg', import.meta.url)))
  assert.deepEqual(og, { width: 1200, height: 630 })

  const fav = readPngSize(readFileSync(new URL('../public/favicon-48.png', import.meta.url)))
  assert.deepEqual(fav, { width: 48, height: 48 })

  const apple = readPngSize(readFileSync(new URL('../public/apple-touch-icon.png', import.meta.url)))
  assert.deepEqual(apple, { width: 180, height: 180 })
})

test('index.html declares canonical, Open Graph, Twitter Card, favicons, and JSON-LD', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
  for (const snippet of [
    '<link rel="canonical" href="https://guitars.alxndr.co/" />',
    '<meta property="og:url" content="https://guitars.alxndr.co/" />',
    '<meta property="og:site_name" content="The Vault" />',
    '<meta property="og:locale" content="en_US" />',
    '<meta property="og:image" content="https://guitars.alxndr.co/og-cover.jpg" />',
    '<meta property="og:image:width" content="1200" />',
    '<meta property="og:image:height" content="630" />',
    '<meta property="og:image:alt"',
    '<meta name="twitter:card" content="summary_large_image" />',
    '<meta name="twitter:image" content="https://guitars.alxndr.co/og-cover.jpg" />',
    '<link rel="icon" type="image/png" sizes="48x48" href="./favicon-48.png" />',
    '<link rel="apple-touch-icon" sizes="180x180" href="./apple-touch-icon.png" />'
  ]) {
    assert.ok(html.includes(snippet), `Missing ${snippet}`)
  }

  const ldMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)
  assert.ok(ldMatch, 'Missing JSON-LD script block')
  const ld = JSON.parse(ldMatch[1])
  assert.equal(ld['@context'], 'https://schema.org')
  assert.equal(ld['@type'], 'WebSite')
  assert.equal(ld.url, 'https://guitars.alxndr.co/')
  assert.equal(ld.image, 'https://guitars.alxndr.co/og-cover.jpg')
})
