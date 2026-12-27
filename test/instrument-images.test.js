import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { instruments } from '../src/collection.js'

for (const [directory, width, height] of [['fallbacks', 800, 1920], ['thumbnails', 160, 384]]) {
  test(`${directory} are distinct transparent WebPs without EXIF or XMP metadata`, () => {
    const images = []
    for (const { id } of instruments) {
      const bytes = readFileSync(new URL(`../public/${directory}/${id}.webp`, import.meta.url))
      assert.equal(bytes.toString('ascii', 0, 4), 'RIFF', id)
      assert.equal(bytes.readUInt32LE(4), bytes.length - 8, id)
      assert.equal(bytes.toString('ascii', 8, 16), 'WEBPVP8X', id)
      const flags = bytes[20]
      assert.ok(flags & 0x10, id)
      assert.equal(flags & 0x0c, 0, id)
      assert.equal(bytes.readUIntLE(24, 3) + 1, width, id)
      assert.equal(bytes.readUIntLE(27, 3) + 1, height, id)
      if (directory === 'thumbnails') assert.ok(bytes.length <= 12 * 1024, `${id} exceeds 12 KiB`)
      assert.ok(!images.some(other => bytes.equals(other)), `Duplicate render for ${id}`)
      images.push(bytes)
    }
  })
}
