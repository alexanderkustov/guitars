import { INSTRUMENT_RECIPES, SHARED_RECIPE_KEYS, runRecipe } from './proceduralTextures.js'

// Client for offloading procedural texture generation to a Web Worker.
// Builders remain 100% synchronous: loadInstrument() / stage idle warmup
// prewarms recipes in the Worker, and builders synchronously consume the
// transferred ImageBitmaps (or fall back to synchronous main-thread generation
// if called directly without prewarming or when Workers are unavailable).

const workers = []
let workerFailed = false
let nextRequestId = 1
let nextWorkerIdx = 0

const pending = new Map() // requestId -> { key, resolve }
const inflight = new Map() // key -> Promise<void>
const ready = new Map() // key -> { [slot]: ImageBitmap }
const builtShared = new Set() // shared keys already materialized in materials.js

function canUseWorker() {
  return !workerFailed && typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined'
}

function failWorkers() {
  workerFailed = true
  while (workers.length) workers.pop().terminate()
  for (const { key, resolve } of pending.values()) {
    inflight.delete(key)
    resolve()
  }
  pending.clear()
}

function getWorker() {
  if (!canUseWorker()) return null
  const cores = typeof navigator !== 'undefined' ? (navigator.hardwareConcurrency || 2) : 2
  const poolSize = cores >= 4 ? 2 : 1
  if (workers.length < poolSize) {
    try {
      const w = new Worker(new URL('./textureWorker.js', import.meta.url), { type: 'module' })
      w.onmessage = ({ data }) => {
        const req = pending.get(data.id)
        if (!req) return
        pending.delete(data.id)
        inflight.delete(req.key)
        if (!data.error && data.bitmaps) {
          ready.set(req.key, data.bitmaps)
        }
        req.resolve()
      }
      w.onerror = () => failWorkers()
      workers.push(w)
      return w
    } catch {
      failWorkers()
      return null
    }
  }
  return workers[nextWorkerIdx++ % workers.length]
}

export function markSharedRecipeBuilt(key) {
  builtShared.add(key)
}

export function prewarmRecipe(key) {
  if (builtShared.has(key) || ready.has(key)) return Promise.resolve()
  if (inflight.has(key)) return inflight.get(key)
  const w = getWorker()
  if (!w) return Promise.resolve()

  const id = nextRequestId++
  const promise = new Promise(resolve => {
    pending.set(id, { key, resolve })
    w.postMessage({ id, key })
  })
  inflight.set(key, promise)
  return promise
}

export function prewarmInstrumentTextures(instrumentId) {
  const keys = INSTRUMENT_RECIPES[instrumentId]
  if (!keys?.length || !canUseWorker()) return Promise.resolve()
  return Promise.all(keys.map(prewarmRecipe))
}

// Synchronous retrieval used by materials.js and guitar builders.
// Returns prewarmed ImageBitmaps when available; otherwise generates synchronously.
export function consumeRecipeSources(key) {
  const prewarmed = ready.get(key)
  if (prewarmed) {
    ready.delete(key)
    if (SHARED_RECIPE_KEYS.has(key)) builtShared.add(key)
    return prewarmed
  }
  if (SHARED_RECIPE_KEYS.has(key)) builtShared.add(key)
  return runRecipe(key)
}

export function disposeTextureWorker() {
  while (workers.length) workers.pop().terminate()
  for (const bitmaps of ready.values()) {
    for (const bmp of Object.values(bitmaps)) bmp?.close?.()
  }
  ready.clear()
  pending.clear()
  inflight.clear()
}
