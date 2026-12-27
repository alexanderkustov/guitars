import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { instruments } from '../src/collection.js'

test('every instrument has a transparent WebP render without EXIF or XMP metadata', () => {
  for (const { id } of instruments) {
    const bytes = readFileSync(new URL(`../public/fallbacks/${id}.webp`, import.meta.url))
    assert.equal(bytes.toString('ascii', 0, 4), 'RIFF', id)
    assert.equal(bytes.readUInt32LE(4), bytes.length - 8, id)
    assert.equal(bytes.toString('ascii', 8, 16), 'WEBPVP8X', id)
    const flags = bytes[20]
    assert.ok(flags & 0x10, id)
    assert.equal(flags & 0x0c, 0, id)
    assert.equal(bytes.readUIntLE(24, 3) + 1, 800, id)
    assert.equal(bytes.readUIntLE(27, 3) + 1, 1920, id)
  }
})
