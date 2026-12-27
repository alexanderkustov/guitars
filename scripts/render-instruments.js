// Capture only the procedural instruments. No viewer UI, URL or device metadata.
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { instruments } from '../src/collection.js'

const target = process.argv[2]
if (!['fallbacks', 'thumbnails'].includes(target)) throw Error('Expected fallbacks or thumbnails')
const directory = `public/${target}`
const server = await createServer({ server: { host: '127.0.0.1', port: 0 } })
try {
  await server.listen()
  const browser = await chromium.launch({
    channel: 'chromium',
    args: process.env.CI ? ['--use-angle=swiftshader'] : []
  })
  try {
    const page = await browser.newPage()
    await page.route('**/capture.html', route => route.fulfill({
      contentType: 'text/html', body: '<!doctype html><title>Instrument capture</title>'
    }))
    await page.goto(server.resolvedUrls.local[0] + 'capture.html')
    await mkdir(directory, { recursive: true })
    for (const { id } of instruments) {
      const data = await page.evaluate(async ({ id, target }) => {
        const { capture } = await import('/scripts/capture.js')
        return capture(id, target)
      }, { id, target })
      if (!data.startsWith('data:image/webp;base64,')) throw Error('WebP capture failed')
      await writeFile(`${directory}/${id}.webp`, Buffer.from(data.split(',')[1], 'base64'))
      console.log(id)
    }
  } finally {
    await browser.close()
  }
} finally {
  await server.close()
}
