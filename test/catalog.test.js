import assert from 'node:assert/strict'
import test from 'node:test'
import { instruments } from '../src/collection.js'
import { catalogItem, queryCatalog } from '../src/viewer/catalog.js'

const items = instruments.map(catalogItem)
const ids = (filters, search = '', order) =>
  queryCatalog(items, search, filters, order).results.map(item => item.entry.id)

test('each guitar can be found by combining its specs with its name', () => {
  for (const { entry, fields } of items) {
    assert.deepEqual(ids(fields, entry.name), [entry.id])
    assert.ok(ids({}, entry.finish).includes(entry.id))
  }
  assert.deepEqual(ids({
    strings: '6', manufacturer: 'Ibanez', country: 'Japan', bridge: 'fixed', pickups: 'HSH'
  }, '  PAUL   f-holes '), ['pgm301'])
  assert.deepEqual(ids({ country: 'Indonesia' }, 'holy diver'), ['s1xxv'])
  assert.deepEqual(ids({ strings: '6', type: 'Nylon' }), ['cordoba-stage', 'godin-acs'])
  assert.deepEqual(ids({ pickups: 'piezo + body sensors' }, 'cordoba'), ['cordoba-stage'])
  assert.deepEqual(ids({ country: 'USA' }, 'godin'), [])
  assert.deepEqual(ids({ country: 'unknown', pickups: 'HH + piezo' }), ['jp7'])
})

test('each menu counts alternatives under the search and all other filters', () => {
  const { counts, results } = queryCatalog(items, 'ibanez', { country: 'Japan', strings: '7' })
  assert.equal(results.length, 1)
  assert.equal(counts.strings.get('6'), 2)
  assert.equal(counts.strings.get('7'), 1)
  assert.equal(counts.bridge.get('locking-tremolo'), 1)
  assert.equal(counts.country.size, 1)
  const empty = queryCatalog(items, 'ibanez', { country: 'Japan', strings: '7', pickups: 'SSS' })
  assert.equal(empty.results.length, 0)
  assert.equal(empty.counts.pickups.get('HH'), 1)
})

test('filters use the installed bridge and tolerate undocumented hardware', () => {
  const entry = instruments[1]
  const bridge = { type: 'tremolo', model: 'Replacement tremolo' }
  const modified = catalogItem({ ...entry, modifications: { bridge } }, 0)
  const unknown = catalogItem({ ...entry, factory: { bridge: null, pickups: null } }, 1)
  assert.equal(modified.fields.bridge, 'tremolo')
  assert.equal(entry.factory.bridge.type, 'fixed')
  assert.deepEqual(queryCatalog([modified, unknown], '', {
    pickups: 'unknown', bridge: 'unknown'
  }).results, [unknown])
})

test('year sorts use the first production year, keeping undated reissues last in both directions', () => {
  const dated = ['charvel-1989', 'pgm301', 'rg550', 'les-paul-bfg', 'godin-acs', 's1xxv', 'rg752m', 'lhm1']
  const oldest = ids({}, '', 'oldest')
  const newest = ids({}, '', 'newest')
  assert.deepEqual(oldest.slice(0, dated.length), dated)
  assert.deepEqual(newest.slice(0, dated.length), [
    'rg752m', 'lhm1', 's1xxv', 'godin-acs', 'rg550', 'les-paul-bfg', 'pgm301', 'charvel-1989'
  ])
  assert.deepEqual(newest.slice(dated.length), oldest.slice(dated.length))

  const undatedReissue = catalogItem({ ...instruments[0], id: 'reissue', year: null, reissueOf: 1987 }, 0)
  const datedItem = catalogItem({ ...instruments[0], id: 'dated', year: 2007 }, 1)
  assert.deepEqual(queryCatalog([undatedReissue, datedItem], '', {}, 'oldest').results, [datedItem, undatedReissue])
  assert.deepEqual(queryCatalog([undatedReissue, datedItem], '', {}, 'newest').results, [datedItem, undatedReissue])
})

test('manufacturer and model sorts keep the stage order and original indices intact', () => {
  const original = instruments.map(entry => entry.id)
  assert.deepEqual(ids({}, '', 'manufacturer').slice(0, 3), ['charvel-1989', 'cordoba-stage', 'rc7x'])
  assert.deepEqual(ids({ strings: '7' }, '', 'model'), ['jp7', 'rg752m', 'rc7x', 'kiesel-zeus'])
  for (const item of queryCatalog(items, '', {}, 'model').results) {
    assert.equal(item.entry.id, original[item.index])
  }
  assert.deepEqual(ids({}), original)
})
