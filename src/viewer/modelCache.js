// Track actual resource identities, including multi-material meshes. A material
// or map can belong to several guitars, even after one leaves the stage.
function resourcesOf(model) {
  const resources = new Set()
  model.traverse(({ geometry, material }) => {
    if (geometry) resources.add(geometry)
    if (!material) return
    for (const mat of Array.isArray(material) ? material : [material]) {
      if (resources.has(mat)) continue
      resources.add(mat)
      for (const value of Object.values(mat)) {
        if (value?.isTexture) resources.add(value)
      }
    }
  })
  return resources
}

export function createModelCache(limit) {
  const recent = new Map()
  const refs = new Map()

  function touch(entry) {
    let resources = recent.get(entry)
    if (resources) {
      recent.delete(entry)
    } else {
      resources = resourcesOf(entry.slot)
      for (const resource of resources) refs.set(resource, (refs.get(resource) || 0) + 1)
    }
    recent.set(entry, resources)
  }

  function trim(max = limit) {
    for (const [entry, resources] of recent) {
      if (recent.size <= max) break
      if (entry.slot.parent) continue
      recent.delete(entry)
      for (const resource of resources) {
        const count = refs.get(resource) - 1
        if (count) refs.set(resource, count)
        else {
          refs.delete(resource)
          resource.dispose()
        }
      }
      entry.slot = entry.target = entry.slotPromise = null
    }
  }

  // Approximate model upload size, excluding studio targets and driver overhead.
  function stats() {
    let geometryBytes = 0
    let textureBytes = 0
    const buffers = new Set()
    const sources = new Set()
    for (const resource of refs.keys()) {
      if (resource.isBufferGeometry) {
        for (const attr of [...Object.values(resource.attributes), resource.index]) {
          if (!attr || buffers.has(attr.array)) continue
          buffers.add(attr.array)
          geometryBytes += attr.array.byteLength
        }
      } else if (resource.isTexture && !sources.has(resource.source)) {
        sources.add(resource.source)
        const { width, height } = resource.image
        textureBytes += width * height * 4 * (resource.generateMipmaps ? 4 / 3 : 1)
      }
    }
    return { cached: recent.size, geometryBytes, textureBytes: Math.round(textureBytes) }
  }

  return { touch, trim, stats }
}
