import assert from 'node:assert/strict'

// Run in Node before bundling, without loading builders or shipping a validator.
const text = value => typeof value === 'string' && value.trim().length > 0
const year = value => Number.isInteger(value) && value >= 1000 && value <= 9999
const lengthMm = value => Number.isFinite(value) && value > 0
const nullable = check => value => value === null || check(value)
const optional = check => value => value === undefined || check(value)
const list = check => value => Array.isArray(value) && value.every(check)
const oneOf = (...options) => value => options.includes(value)
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value)

// Missing required keys fail their check. Reject misspellings and undeclared
// fields as well, including in nested records. Avoid echoing values in CI.
function record(value, fields, path) {
  assert(object(value), `Expected an object at ${path}`)
  for (const key of Object.keys(value)) {
    assert(Object.hasOwn(fields, key), `Unexpected field in ${path}: ${key}`)
  }
  for (const [key, check] of Object.entries(fields)) {
    const field = `${path}.${key}`
    if (typeof check === 'function') assert(check(value[key]), `Invalid or missing ${field}`)
    else record(value[key], check, field)
  }
}

const scale = value => lengthMm(value) || (
  object(value) && Object.keys(value).length === 2 &&
  lengthMm(value.bass) && lengthMm(value.treble) && value.bass > value.treble
)
const years = value => list(year)(value) && value.length === 2 && value[0] <= value[1]
const detail = row => list(text)(row) && row.length === 2
const pickupPositions = ['neck', 'middle', 'bridge', 'piezo', 'body', 'set']
const pickupFields = Object.fromEntries(pickupPositions.map(key => [key, optional(object)]))
const configuration = oneOf('HH', 'HS', 'HSH', 'SSS', 'H/P-90', 'HH + piezo', 'piezo', 'piezo + body sensors')
const bridge = { type: oneOf('fixed', 'tremolo', 'locking-tremolo', 'tie-block'), model: text }

const instrument = {
  id: value => text(value) && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value),
  name: text, manufacturer: text, brand: text, summary: text,
  category: oneOf('6-string', '7-string', 'nylon'), strings: oneOf(6, 7),
  shape: text, finish: nullable(text), swatch: text, tags: list(text), details: list(detail),
  load: optional(value => typeof value === 'function'),
  customBuilder: optional(value => typeof value === 'function'),
  placeholder: optional(value => typeof value === 'boolean'),
  silhouette: optional(oneOf('nylon', 'single', 'double')),
  color: optional(value => text(value) || Number.isInteger(value)),
  year: nullable(year), productionYears: optional(years), reissueOf: optional(year),
  country: nullable(text), assemblyCountry: optional(text),
  factory: {
    scaleLengthMm: nullable(scale),
    fretCount: nullable(value => Number.isInteger(value) && value > 0),
    materials: {
      body: nullable(text), top: optional(nullable(text)),
      neck: nullable(text), fretboard: nullable(text)
    },
    pickups: nullable(object),
    bridge: nullable(object)
  },
  tuning: nullable(object),
  modifications: nullable(object)
}

function validateHardware({ pickups, bridge: part }, path, fields) {
  if (part) record(part, bridge, `${path}.bridge`)
  if (!pickups) return
  record(pickups, fields, `${path}.pickups`)
  const positions = pickupPositions.filter(key => pickups[key] !== undefined)
  assert(positions.length, `Missing pickups at ${path}.pickups`)
  for (const key of positions) {
    record(pickups[key], { manufacturer: nullable(text), model: text }, `${path}.pickups.${key}`)
  }
}

export function validateCollection(entries) {
  assert(Array.isArray(entries) && entries.length, 'Expected a non-empty collection')
  const ids = new Set()
  for (const [index, entry] of entries.entries()) {
    const path = `instruments[${index}]`
    record(entry, instrument, path)
    const { id, factory, tuning, modifications, productionYears } = entry
    assert(!ids.has(id), `Duplicate instrument ID at ${path}`)
    ids.add(id)
    assert(entry.brand === entry.manufacturer, `Inconsistent manufacturer at ${path}`)
    assert(entry.strings === (entry.category === '7-string' ? 7 : 6), `Inconsistent string count at ${path}`)
    if (entry.placeholder) assert(entry.silhouette && entry.color != null, `Incomplete placeholder at ${path}`)
    else assert(entry.load || entry.customBuilder, `Missing builder at ${path}`)
    if (entry.year && productionYears) {
      assert(entry.year >= productionYears[0] && entry.year <= productionYears[1], `Year outside production range at ${path}`)
    }
    validateHardware(factory, `${path}.factory`, { configuration, ...pickupFields })
    if (modifications) {
      record(modifications, { pickups: optional(object), bridge: optional(object) }, `${path}.modifications`)
      validateHardware(modifications, `${path}.modifications`, pickupFields)
    }
    if (tuning) {
      record(tuning, { name: text, notes: list(text) }, `${path}.tuning`)
      assert(tuning.notes.length === entry.strings, `Expected one note per string at ${path}.tuning`)
    }
  }
}
