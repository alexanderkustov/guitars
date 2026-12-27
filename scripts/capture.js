// Browser module served by Vite only for offline instrument captures.
import * as T from 'three'
import { instruments, loadInstrument } from '../src/collection.js'
import { setupStudio } from '../src/viewer/studio.js'
import { createModelCache } from '../src/viewer/modelCache.js'

const renderer = new T.WebGLRenderer({ alpha: true, antialias: true })
renderer.debug.onShaderError = () => { throw Error('Shader compilation failed') }
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
const scene = new T.Scene()
const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 10)
const studio = setupStudio(renderer, scene, camera)
studio.setFloorVisible(false)
studio.setOpticsEnabled(false)
scene.background = null
scene.children.find(child => child.isMesh).visible = false // studio backdrop
renderer.setClearColor(0, 0)
const cache = createModelCache(0)

// Halve each axis per pass so bilinear filtering includes every source pixel.
// A single large reduction in Chromium can skip thin strings and frets.
function halve(source) {
  const canvas = document.createElement('canvas')
  canvas.width = source.width / 2
  canvas.height = source.height / 2
  canvas.getContext('2d').drawImage(source, 0, 0, canvas.width, canvas.height)
  return canvas
}

export async function capture(id, target) {
  const thumbnail = target === 'thumbnails'
  if (thumbnail) renderer.setSize(640, 1536)
  else renderer.setSize(800, 1920)
  const model = await loadInstrument(instruments.find(item => item.id === id))
  studio.setInstrument(id)
  scene.add(model)
  const bounds = new T.Box3().setFromObject(model, true)
  const size = bounds.getSize(new T.Vector3())
  const center = bounds.getCenter(new T.Vector3())
  const aspect = renderer.domElement.width / renderer.domElement.height
  camera.top = Math.max(size.y, size.x / aspect) * 0.52
  camera.bottom = -camera.top
  camera.right = camera.top * aspect
  camera.left = -camera.right
  camera.position.set(center.x, center.y, 2.32)
  camera.updateProjectionMatrix()
  studio.markShadowsDirty()
  studio.render(false)
  if (renderer.getContext().isContextLost()) throw Error('WebGL context lost')
  const canvas = thumbnail ? halve(halve(renderer.domElement)) : renderer.domElement
  const data = canvas.toDataURL('image/webp', thumbnail ? 0.84 : 0.94)
  scene.remove(model)
  cache.touch({ slot: model })
  cache.trim()
  return data
}
