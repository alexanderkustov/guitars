import assert from 'node:assert/strict'
import test from 'node:test'
import { validateCollection } from '../scripts/validate-collection.js'
import { instruments } from '../src/collection.js'
import { defineInstrument, installedSpecs } from '../src/specifications.js'

const byId = Object.fromEntries(instruments.map(entry => [entry.id, entry]))
const detail = (entry, label) => Object.fromEntries(entry.details)[label]

test('the public collection validates without invoking guitar builders', () => {
  validateCollection(instruments)
  assert.deepEqual(instruments.map(entry => entry.id), [
    'jp7', 'kiesel-zeus', 'rc7x', 'rg752m',
    'ict700', 'pgm301', 'lhm1', 'rg550', 's1xxv', 'yjm-white', 'yjm-red',
    'charvel-1989', 'les-paul-bfg', 'richardson-cutlass-6', 'cordoba-stage', 'godin-acs'
  ])
  for (const entry of instruments) {
    assert.equal(typeof entry.load, 'function')
    assert.equal(entry.brand, entry.manufacturer)
    assert.ok(entry.details.length)
    assert.doesNotMatch(entry.details.flat().join(' '), /\b(null|undefined)\b|\[object Object\]/)
  }
})

test('dates distinguish a single year, a production run and a reissue', () => {
  assert.equal(byId['charvel-1989'].year, 1989)
  assert.equal(byId.pgm301.year, null)
  assert.deepEqual(byId.pgm301.productionYears, [2003, 2008])
  assert.equal(byId.rg550.year, 2007)
  assert.equal(byId.rg550.reissueOf, 1987)
  assert.equal(byId.rg550.factory.pickups.neck.model, 'V1')
  assert.equal(byId.rg550.factory.pickups.middle.model, 'S1')
  assert.equal(byId.rg550.factory.pickups.bridge.model, 'V2')
  assert.equal(byId['godin-acs'].country, 'Canada')
  assert.equal(byId['godin-acs'].assemblyCountry, 'USA')
})

test('specs preserve nominal inch sizes, multiscale direction and nylon electronics', () => {
  const kiesel = byId['kiesel-zeus']
  assert.deepEqual(kiesel.factory.scaleLengthMm, { bass: 673.1, treble: 647.7 })
  assert.equal(detail(kiesel, 'Scale & Frets'), '26.5"–25.5" fanned multiscale · 24 stainless frets')
  assert.match(detail(byId.rg752m, 'Neck & Scale'), /25\.5" \(648mm\)/)
  assert.match(detail(byId['les-paul-bfg'], 'Neck & Board'), /24\.75" scale/)
  assert.equal(byId['cordoba-stage'].factory.pickups.body.model, 'Body Sensors')
  assert.equal(byId['godin-acs'].factory.pickups.piezo.model, 'Polydrive')
  assert.equal(byId.jp7.factory.pickups.piezo.model, '7 piezo saddles')
})

test('setup and pickup replacements preserve stock parts and the displayed equipment', () => {
  const { ict700, s1xxv } = byId
  assert.equal(ict700.factory.pickups.bridge.model, 'D Activator Bridge')
  assert.equal(installedSpecs(ict700).pickups.neck.model, 'D Activator Neck')
  assert.equal(detail(ict700, 'Bridge pickup'), 'DiMarzio X2N')
  assert.equal(detail(ict700, 'Tuning · low to high'), 'C · F · B♭ · E♭ · G · C')
  assert.equal(detail(ict700, 'String gauge · example'), '.012–.060')
  const installed = installedSpecs(s1xxv).pickups
  assert.equal(installed.neck.model, 'Holy Diver')
  assert.equal(installed.bridge.model, 'Holy Diver')
  assert.equal(installed.middle.model, 'INFS1')
  assert.equal(s1xxv.factory.pickups.neck.model, 'INF1')
  assert.equal(s1xxv.factory.pickups.bridge.model, 'INF2')
  assert.match(detail(s1xxv, 'Pickups'), /Bare Knuckle Holy Divers/)
  assert.equal(s1xxv.tuning, null)
  assert.equal(byId.rg550.modifications, null)
})

test('unknown values are explicit and optional fields can be omitted', () => {
  const factory = {
    scaleLengthMm: null, fretCount: null, bridge: null, pickups: null,
    materials: { body: null, neck: null, fretboard: null }
  }
  const incomplete = defineInstrument({ ...byId.jp7, factory, describe: () => [] })
  validateCollection([incomplete])
  assert.equal(installedSpecs(incomplete).pickups, null)
})

test('a bridge change leaves the stock bridge and unaffected pickups intact', () => {
  const bridge = { type: 'fixed', model: 'Replacement hardtail' }
  const entry = defineInstrument({
    ...byId.pgm301, modifications: { bridge },
    describe: ({ bridge }) => [['Bridge', bridge.model]]
  })
  validateCollection([entry])
  assert.equal(detail(entry, 'Bridge'), bridge.model)
  assert.equal(entry.factory.bridge.model, 'Gotoh GTC101')
  assert.deepEqual(installedSpecs(entry).pickups, entry.factory.pickups)
})

test('invalid records fail with the field path, including nested components', () => {
  const base = byId.ict700
  const { factory, tuning } = base
  const invalid = (changes, pattern) =>
    assert.throws(() => validateCollection([{ ...base, ...changes }]), pattern)
  assert.throws(() => validateCollection([base, base]), /Duplicate instrument ID/)
  invalid({ id: 'Not a link' }, /\.id/)
  invalid({ manufacturer: '' }, /\.manufacturer/)
  invalid({ load: undefined }, /Missing builder/)
  invalid({ country: undefined }, /\.country/)
  invalid({ year: '2008' }, /\.year/)
  invalid({ productionYears: [2012, 2010] }, /\.productionYears/)
  invalid({ strings: 7 }, /string count/)
  invalid({ tuning: { ...tuning, notes: ['C'] } }, /\.tuning/)
  invalid({ modifications: { pickups: { neck: 'X2N' } } }, /modifications.pickups.neck/)
  invalid({ details: [['Body']] }, /\.details/)
  invalid({ extra: 'unlisted' }, /Unexpected field/)
  const badFactory = (changes, pattern) => invalid({ factory: { ...factory, ...changes } }, pattern)
  badFactory({ materials: { body: 'Alder' } }, /materials.neck/)
  badFactory({ scaleLengthMm: { bass: 640, treble: 660 } }, /\.scaleLengthMm/)
  badFactory({ scaleLengthMm: Infinity }, /\.scaleLengthMm/)
  badFactory({ fretCount: 22.5 }, /\.fretCount/)
  badFactory({ pickups: { configuration: 'HH', neck: {} } }, /pickups.neck.manufacturer/)
  badFactory({ bridge: { type: 'unknown' } }, /bridge.type/)
})
