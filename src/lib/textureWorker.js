import { runRecipe } from './proceduralTextures.js'

self.onmessage = ({ data }) => {
  const { id, key } = data
  try {
    const surfaces = runRecipe(key)
    const bitmaps = {}
    const transfer = []
    for (const [slot, canvas] of Object.entries(surfaces)) {
      const bitmap = canvas.transferToImageBitmap()
      bitmaps[slot] = bitmap
      transfer.push(bitmap)
    }
    self.postMessage({ id, key, bitmaps }, transfer)
  } catch (err) {
    self.postMessage({ id, key, error: err?.message || String(err) })
  }
}
