import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Safely collapses static single-material meshes inside a guitar group into
// batched draw calls without altering multi-material groups, transparent
// decals/shadows, custom shaders, or mirrored geometry winding.
export function optimizeModel(root) {
  root.updateMatrixWorld(true)
  const inverses = new Map([[root, root.matrixWorld.clone().invert()]])
  const relMatrix = new T.Matrix4()
  const box = new T.Box3()
  const size = new T.Vector3()

  const materialIds = new Map()
  let nextMatId = 1
  const buckets = new Map()

  const meshes = []
  root.traverse(obj => {
    if (obj.isMesh && !obj.isInstancedMesh && !obj.isSkinnedMesh) {
      meshes.push(obj)
    }
  })

  for (const mesh of meshes) {
    const geo = mesh.geometry
    const mat = mesh.material
    if (!mesh.visible || !geo || !mat) continue

    // Keep a pickup's screws with the pickup and a knob's indicator with the
    // knob. The same material can occur on many independently moving parts.
    let owner = mesh.parent
    while (owner && owner !== root && !owner.userData.luthierPart) owner = owner.parent
    if (!owner) continue
    if (!inverses.has(owner)) inverses.set(owner, owner.matrixWorld.clone().invert())
    relMatrix.multiplyMatrices(inverses.get(owner), mesh.matrixWorld)

    // Prune shadow casting on sub-texel micro-details (screws, fret wires,
    // polepieces, inlays, thin string segments) to speed up the shadow pass.
    if (mesh.castShadow) {
      if (!geo.boundingBox) geo.computeBoundingBox()
      if (geo.boundingBox) {
        box.copy(geo.boundingBox).applyMatrix4(relMatrix)
        box.getSize(size)
        const dims = [size.x, size.y, size.z].sort((a, b) => a - b)
        if (dims[2] < 0.015 || (dims[0] < 0.0022 && dims[1] < 0.0022)) {
          mesh.castShadow = false
        }
      }
    }

    // Leave multi-material meshes, transparent decals/contact-shadows, custom
    // onBeforeCompile shaders, morphs, interleaved buffers, and negatively
    // scaled mirrored meshes untouched.
    if (Array.isArray(mat) || mesh.userData.tremoloSpan) continue
    if (mat.transparent || mat.depthWrite === false || mat.onBeforeCompile !== T.Material.prototype.onBeforeCompile) continue
    // Three ignores geometry groups for a single material (e.g. cylinder
    // caps). Only merge whole draw ranges and never detach child hardware.
    if (mesh.children.length || geo.drawRange.start || geo.drawRange.count !== Infinity) continue
    if (geo.morphAttributes && Object.keys(geo.morphAttributes).length > 0) continue
    if (relMatrix.determinant() <= 1e-12) continue

    const attrNames = Object.keys(geo.attributes).sort()
    let hasInterleaved = false
    const attrSig = []
    for (const name of attrNames) {
      const a = geo.attributes[name]
      if (a.isInterleavedBufferAttribute) { hasInterleaved = true; break }
      attrSig.push(`${name}:${a.itemSize}`)
    }
    if (hasInterleaved || !geo.attributes.position) continue

    let matId = materialIds.get(mat)
    if (!matId) {
      matId = nextMatId++
      materialIds.set(mat, matId)
    }
    const indexed = geo.index !== null ? 1 : 0
    const shadowFlags = (mesh.castShadow ? 2 : 0) | (mesh.receiveShadow ? 1 : 0)
    const key = `${owner.id}|${matId}|${attrSig.join(',')}|${indexed}|${shadowFlags}`

    let bucket = buckets.get(key)
    if (!bucket) {
      bucket = { owner, mat, castShadow: mesh.castShadow, receiveShadow: mesh.receiveShadow, items: [] }
      buckets.set(key, bucket)
    }
    bucket.items.push({ mesh, matrix: relMatrix.clone() })
  }

  for (const bucket of buckets.values()) {
    if (bucket.items.length < 2) continue
    const clones = []
    for (const { mesh, matrix } of bucket.items) {
      const g = mesh.geometry.clone()
      g.applyMatrix4(matrix)
      clones.push(g)
    }
    const merged = mergeGeometries(clones, false)
    for (const g of clones) g.dispose()
    if (!merged) continue

    merged.computeBoundingBox()
    merged.computeBoundingSphere()

    const batched = new T.Mesh(merged, bucket.mat)
    batched.castShadow = bucket.castShadow
    batched.receiveShadow = bucket.receiveShadow
    bucket.owner.add(batched)

    for (const { mesh } of bucket.items) {
      mesh.parent?.remove(mesh)
    }
  }

  // Prune empty intermediate groups left behind after merging their meshes.
  for (let pass = 0; pass < 3; pass++) {
    const empty = []
    root.traverse(obj => {
      if (obj !== root && obj.type === 'Group' && obj.children.length === 0) {
        empty.push(obj)
      }
    })
    if (!empty.length) break
    for (const g of empty) g.parent?.remove(g)
  }

  return root
}
