// Exercise the real, batched builders without exposing scene internals in production.
import { chromium } from 'playwright'
import { createServer } from 'vite'

const server = await createServer({ server: { host: '127.0.0.1', port: 0 } })
try {
  await server.listen()
  const browser = await chromium.launch({ channel: 'chromium' })
  try {
    const page = await browser.newPage()
    await page.route('**/rig.html', route => route.fulfill({
      contentType: 'text/html', body: '<!doctype html><title>Hardware checks</title>'
    }))
    await page.goto(server.resolvedUrls.local[0] + 'rig.html')
    const count = await page.evaluate(async () => {
      const { instruments, loadInstrument } = await import('/src/collection.js')
      const { optimizeModel } = await import('/src/viewer/optimizeModel.js')
      const { luthierSetup } = await import('/src/viewer/luthierConfig.js')
      const { createLuthierRig } = await import('/src/viewer/luthierRig.js')

      for (const entry of instruments) {
        const check = (ok, message) => {
          if (!ok) throw Error(entry.id + ' ' + message)
        }
        const setup = luthierSetup(entry)
        const root = optimizeModel(await loadInstrument(entry))
        root.updateMatrixWorld(true)
        const parts = new Map()
        const spans = []
        root.traverse(node => {
          const key = node.userData.luthierPart
          if (key) {
            check(!parts.has(key), 'duplicate ' + key)
            parts.set(key, node)
          }
          if (node.userData.tremoloSpan) spans.push(node)
        })
        for (const key of ['bridge', 'strings', 'cover']) check(parts.has(key), 'missing ' + key)
        if (!setup.acoustic) {
          for (const key of new Set(setup.routes.flat())) check(parts.has(key + 'Pickup'), 'missing ' + key)
        }
        const { initial } = setup
        check(spans.length === ('tremolo' in initial ? entry.strings : 0), 'wrong moving string count')
        const rig = createLuthierRig(root, setup, () => {})
        const nodes = [...parts.values(), ...spans]
        const snapshot = () => JSON.stringify(nodes.map(node => [node.matrixWorld.elements, node.visible]))
        const rest = snapshot()
        const apply = state => {
          rig.set(state)
          rig.update(0, true)
          root.updateMatrixWorld(true)
        }
        for (const [key, value] of Object.entries(initial)) {
          apply({ ...initial, [key]: value === 0 ? 1 : 0 })
          check(snapshot() !== rest, 'inactive ' + key)
          apply(initial)
          check(snapshot() === rest, 'reset failed for ' + key)
        }
        apply({ ...initial, separation: 100 })
        check(!parts.get('strings').visible, 'strings visible in exploded view')
        rig.restore()
        root.updateMatrixWorld(true)
        check(snapshot() === rest, 'closing did not restore the model')
      }
      return instruments.length
    })
    console.log('Hardware movement and reset passed for', count, 'instruments')
  } finally {
    await browser.close()
  }
} finally {
  await server.close()
}
