import { installedSpecs } from '../specifications.js'

const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' })
const normalize = text => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

export const filters = {
  manufacturer: 'Manufacturer',
  strings: 'Strings',
  bridge: 'Bridge type',
  country: 'Country',
  pickups: 'Pickups',
  type: 'Type'
}

const bridges = {
  fixed: 'Fixed',
  tremolo: 'Tremolo',
  'locking-tremolo': 'Locking tremolo',
  'tie-block': 'Tie-block'
}

export function filterLabel(key, value) {
  if (value === 'unknown') return `Unknown ${filters[key].toLowerCase()}`
  if (key === 'strings') return `${value}-string`
  if (key === 'bridge') return bridges[value]
  if (key === 'pickups') return value.replace(/^piezo/, 'Piezo')
  return value
}

export function modelName({ name, manufacturer }) {
  return name.startsWith(manufacturer + ' ') ? name.slice(manufacturer.length + 1) : name
}

// Keep the original index for stage navigation, independent of the display order.
export function catalogItem(entry, index) {
  const { bridge, pickups } = installedSpecs(entry)
  const fields = {
    manufacturer: entry.manufacturer,
    strings: String(entry.strings),
    bridge: bridge?.type ?? 'unknown',
    country: entry.country ?? 'unknown',
    pickups: pickups?.configuration ?? 'unknown',
    type: entry.placeholder ? 'Awaiting photos' : entry.category === 'nylon' ? 'Nylon' : 'Electric'
  }
  const date = entry.year ?? entry.productionYears?.join('–')
  const text = [
    entry.name, entry.finish, entry.category, entry.summary, ...entry.tags, ...entry.details.flat(),
    entry.placeholder ? 'placeholder awaiting photos' : 'modeled',
    date, ...Object.entries(fields).map(([key, value]) => filterLabel(key, value))
  ].join(' ')
  return {
    entry, index, fields, model: modelName(entry), search: normalize(text),
    date, year: entry.year ?? entry.productionYears?.[0]
  }
}

function byYear(a, b, direction) {
  if (a.year == null || b.year == null) return Number(a.year == null) - Number(b.year == null)
  return direction * (a.year - b.year)
}

const sorts = {
  manufacturer: (a, b) => collator.compare(a.fields.manufacturer, b.fields.manufacturer) ||
    collator.compare(a.model, b.model),
  model: (a, b) => collator.compare(a.model, b.model),
  oldest: (a, b) => byYear(a, b, 1),
  newest: (a, b) => byYear(a, b, -1)
}

export function queryCatalog(items, query, selected, order) {
  const terms = normalize(query).trim().split(/\s+/)
  const searched = items.filter(item => terms.every(term => item.search.includes(term)))
  const active = Object.entries(selected).filter(([, value]) => value)
  const matches = (item, except) =>
    active.every(([key, value]) => key === except || item.fields[key] === value)
  const results = searched.filter(item => matches(item))
  if (sorts[order]) results.sort(sorts[order])

  // Each menu shows what choosing a replacement value would return.
  const counts = {}
  for (const key of Object.keys(filters)) {
    counts[key] = new Map()
    for (const item of searched) {
      if (!matches(item, key)) continue
      const value = item.fields[key]
      counts[key].set(value, (counts[key].get(value) ?? 0) + 1)
    }
  }
  return { results, counts }
}
