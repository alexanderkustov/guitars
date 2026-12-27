import { inches, installedSpecs, pickupName } from '../specifications.js'

export const HOTSPOT_ORDER = ['tuners', 'neck', 'body', 'pickups', 'bridge', 'controls']

export const HOTSPOT_VIEWS = {
  tuners: 'tuners',
  neck: 'fretboard',
  body: 'body',
  pickups: 'pickups',
  bridge: 'bridge',
  controls: 'controls'
}

// Anchors are in builder-local millimetres, before the studio pivot and slot
// rotation. Controls boxes [x, y, z, width, height] frame the control cluster.
const rgBase = {
  anchors: {
    tuners: [-12, 588, -15],
    neck: [0, 245, 8],
    body: [-106, -150, 2],
    pickups: [0, -67, 13],
    bridge: [0, -160, 11],
    controls: [86, -124, 12]
  },
  controlsBox: [84, -124, 10, 78, 98]
}

const stratBase = {
  anchors: {
    tuners: [-9, 565, -2],
    neck: [0, 232, 8],
    body: [-108, -165, 2],
    pickups: [0, -88, 14],
    bridge: [0, -190, 12],
    controls: [94, -172, 13]
  },
  controlsBox: [92, -172, 11, 106, 122]
}

const configs = {
  ict700: {
    anchors: {
      tuners: [12, 588, -14],
      neck: [0, 245, 8],
      body: [-118, -230, 2],
      pickups: [0, -73, 14],
      bridge: [0, -168, 12],
      controls: [92, -168, 12]
    },
    controlsBox: [92, -170, 10, 78, 152]
  },
  pgm301: {
    anchors: {
      ...rgBase.anchors,
      tuners: [12, 588, -15],
      pickups: [0, -68, 13],
      controls: [110, -182, 12]
    },
    controlsBox: [110, -182, 10, 68, 114]
  },
  lhm1: {
    anchors: {
      ...rgBase.anchors,
      controls: [86, -112, 12]
    },
    controlsBox: [86, -112, 10, 78, 68]
  },
  rg550: {
    anchors: {
      ...rgBase.anchors,
      bridge: [0, -172, 12],
      controls: [93, -128, 12]
    },
    controlsBox: [92, -127, 10, 88, 122]
  },
  s1xxv: {
    anchors: {
      ...rgBase.anchors,
      body: [-106, -150, 4],
      pickups: [0, -66, 14],
      bridge: [0, -173, 13],
      controls: [95, -156, 12]
    },
    controlsBox: [94, -166, 10, 88, 108]
  },
  'yjm-white': stratBase,
  'yjm-red': stratBase,
  'charvel-1989': {
    anchors: {
      tuners: [-2, 585, -15],
      neck: [0, 245, 8],
      body: [-106, -150, 2],
      pickups: [0, -75, 14],
      bridge: [0, -174, 12],
      controls: [86, -141, 13]
    },
    controlsBox: [86, -141, 10, 78, 94]
  },
  'les-paul-bfg': {
    anchors: {
      tuners: [-26, 577, -15],
      neck: [0, 242, 10],
      body: [-105, -170, 5],
      pickups: [0, -50, 18],
      bridge: [0, -166, 17],
      controls: [102, -196, 12]
    },
    controlsBox: [98, -196, 10, 98, 118]
  },
  'richardson-cutlass-6': {
    anchors: {
      tuners: [-18, 565, -1],
      neck: [0, 247, 8],
      body: [-104, -148, 2],
      pickups: [0, -67, 13],
      bridge: [4, -162, 12],
      controls: [104, -122, 12]
    },
    controlsBox: [98, -118, 10, 94, 152]
  },
  rg752m: {
    anchors: {
      ...rgBase.anchors,
      tuners: [-14, 598, -18],
      bridge: [0, -172, 12]
    },
    controlsBox: rgBase.controlsBox
  },
  rc7x: {
    anchors: {
      tuners: [-16, 608, -20],
      neck: [0, 245, 8],
      body: [-106, -152, 2],
      pickups: [0, -69, 13],
      bridge: [0, -177, 12],
      controls: [93, -155, 12]
    },
    controlsBox: [93, -155, 10, 78, 62]
  },
  'kiesel-zeus': {
    anchors: {
      tuners: [6, -236, 9],
      neck: [0, 248, 8],
      body: [-104, -110, 2],
      pickups: [0, -62, 13],
      bridge: [-6, -162, 12],
      controls: [95, -140, 12]
    },
    controlsBox: [95, -140, 10, 68, 116],
    tunersBox: [6, -226, 8, 104, 68]
  },
  jp7: {
    anchors: {
      tuners: [-18, 576, -1],
      neck: [0, 247, 8],
      body: [-104, -148, 2],
      pickups: [0, -68, 12],
      bridge: [5, -163, 12],
      controls: [106, -155, 14]
    },
    controlsBox: [104, -152, 11, 88, 172]
  },
  'cordoba-stage': {
    anchors: {
      tuners: [-34, 571, -12],
      neck: [0, 247, 8],
      body: [-114, -78, 2],
      pickups: [10, -156, 13],
      bridge: [-64, -165, 7],
      controls: [104, -147, 13]
    },
    controlsBox: [104, -147, 11, 74, 118]
  },
  'godin-acs': {
    anchors: {
      tuners: [-34, 567, -12],
      neck: [0, 245, 8],
      body: [106, -68, 2],
      pickups: [-18, -158, 13],
      bridge: [62, -162, 9],
      controls: [-88, 82, 4]
    },
    controlsBox: [-88, 82, 4, 96, 104]
  }
}

// Public factory hardware details for tuner and control callouts where the
// structured collection schema stores prose across combined detail rows.
const tunerInfo = {
  ict700: {
    title: 'Cosmo Black 6-in-line',
    layout: '6-in-line · Reverse pointy headstock',
    hardware: 'Sealed Cosmo Black tuners · Graphite nut'
  },
  pgm301: {
    title: 'Gotoh SG381',
    layout: '6-in-line · Reverse matching White headstock'
  },
  lhm1: {
    title: 'Gotoh SG381 MG-T Locking',
    layout: '6-in-line · Matching reverse-fade headstock'
  },
  rg550: {
    title: 'Gotoh Black 6-in-line',
    layout: '6-in-line · Matching Desert Sun Yellow headstock',
    hardware: 'Black Gotoh tuners · Top-Lok III locking nut'
  },
  s1xxv: {
    title: 'Cosmo Black 6-in-line',
    layout: '6-in-line · Matching Fluorescent Green headstock'
  },
  'yjm-white': {
    title: 'Fender Vintage F-Tuners',
    layout: '6-in-line · Large ’70s CBS headstock',
    hardware: 'Chrome vintage F-tuners · 42 mm solid brass nut'
  },
  'yjm-red': {
    title: 'Fender Vintage F-Tuners',
    layout: '6-in-line · Large ’70s CBS headstock',
    hardware: 'Chrome vintage F-tuners · 42 mm solid brass nut'
  },
  'charvel-1989': {
    title: 'Chrome 6-in-line',
    layout: '6-in-line · Gloss Black pointy headstock',
    hardware: 'Chrome sealed tuners · Black locking nut'
  },
  'les-paul-bfg': {
    title: 'Grover 3+3 Tuners',
    layout: '3+3 · Matte charcoal open-book headstock'
  },
  'richardson-cutlass-6': {
    title: 'Gold Schaller Locking',
    layout: '4+2 · Roasted flamed maple headstock'
  },
  rg752m: {
    title: 'Gotoh SG381 Cosmo Black',
    layout: '7-in-line · Matching DY Prestige headstock',
    hardware: 'Gotoh SG381 Cosmo Black · 48 mm Top-Lok III nut'
  },
  rc7x: {
    title: 'Grover 7-in-line',
    layout: '7-in-line · Matching laser-etched Dean headstock',
    hardware: 'Black Grover tuners · 48 mm locking nut'
  },
  'kiesel-zeus': {
    title: 'Hipshot Headless Tuners',
    layout: '7 bridge-mounted knurled tuning barrels',
    hardware: 'Bridge-end rear tuners · Top headless string lock'
  },
  jp7: {
    title: 'Schaller Locking 5+2',
    layout: '5+2 · Matching Mystic Dream headstock'
  },
  'cordoba-stage': {
    title: 'Gold & Black Classical',
    layout: '3+3 · Slotted Pau Ferro headstock',
    hardware: 'Slotted rollers · 48 mm bone nut'
  },
  'godin-acs': {
    title: 'Brass Open-Gear',
    layout: '3+3 · Slotted classical headstock',
    hardware: 'Brass open-gear tuners · White pearloid buttons'
  }
}

const controlTitles = {
  ict700: 'Volume, Tone & 3-Way Toggle',
  pgm301: 'Single Volume & 5-Way Blade',
  lhm1: 'Push/Pull Volume & 3-Way Blade',
  rg550: 'Volume, Tone & 5-Way Blade',
  s1xxv: 'Volume, Tone & 5-Way Blade',
  'yjm-white': 'Volume, 2 No-Load Tones & 3-Way',
  'yjm-red': 'Volume, 2 Tones & 3-Way Blade',
  'charvel-1989': 'Volume & 3-Way Toggle',
  'les-paul-bfg': '3 Wooden Knobs & Dual Toggles',
  'richardson-cutlass-6': '20dB Boost, Coil Tap & 3-Way',
  rg752m: 'Volume, Tone & 5-Way Blade',
  rc7x: 'Single Volume & 3-Way Blade',
  'kiesel-zeus': 'Volume, Push/Pull Tone & 5-Way',
  jp7: 'Magnetic & Piezo Controls',
  'cordoba-stage': 'Volume, EQ & Body Blend',
  'godin-acs': 'RMC 5-Slider Preamp Rosette'
}

const bridgeTypeLabels = {
  fixed: 'Fixed',
  tremolo: 'Tremolo',
  'locking-tremolo': 'Locking tremolo',
  'tie-block': 'Tie-block'
}

export function hotspotConfig(id) {
  return configs[id] ?? rgBase
}

export function hotspotLabel(entry, key) {
  if (key === 'tuners') return entry.shape === 'headless' ? 'Headless tuners' : 'Tuners'
  if (key === 'pickups') {
    if (entry.category !== 'nylon') return 'Pickups'
    return installedSpecs(entry).pickups?.body ? 'Piezo & sensors' : 'Piezo saddles'
  }
  return key[0].toUpperCase() + key.slice(1)
}

function matchingDetails(entry, pattern) {
  return (entry.details ?? []).filter(([label]) => pattern.test(label))
}

function formatScale(scaleLengthMm) {
  if (!scaleLengthMm) return null
  if (typeof scaleLengthMm === 'object') {
    const { bass, treble } = scaleLengthMm
    return `${inches(bass)}″–${inches(treble)}″ (${bass}–${treble} mm) fanned multiscale`
  }
  return `${inches(scaleLengthMm)}″ (${scaleLengthMm} mm)`
}

function formatOrigin(entry) {
  const parts = []
  if (entry.country) parts.push(`Made in ${entry.country}`)
  if (entry.assemblyCountry) parts.push(`Assembled in ${entry.assemblyCountry}`)
  if (entry.year) parts.push(String(entry.year))
  else if (entry.productionYears) parts.push(entry.productionYears.join('–'))
  else if (entry.reissueOf) parts.push(`${entry.reissueOf} reissue`)
  return parts.join(' · ') || null
}

function formatPickupRow(installed, stock) {
  const name = pickupName(installed)
  if (!stock || pickupName(stock) === name) return name
  return `${name} (modified · stock: ${pickupName(stock)})`
}

function pickupsTitle(entry, pickups) {
  if (!pickups) return 'Pickups'
  if (entry.category === 'nylon') return pickupName(pickups.piezo) || 'Piezo system'
  if (pickups.set) return pickupName(pickups.set)
  const unique = [...new Set([pickups.neck, pickups.middle, pickups.bridge].filter(Boolean).map(pickupName))]
  if (unique.length === 1) return unique[0]
  const makers = [...new Set([pickups.neck, pickups.middle, pickups.bridge].filter(Boolean).map(p => p.manufacturer).filter(Boolean))]
  return makers.length === 1 ? `${pickups.configuration} · ${makers[0]}` : `${pickups.configuration} Pickups`
}

function addRow(rows, label, value) {
  if (!value) return
  if (rows.some(([existing]) => existing.toLowerCase() === label.toLowerCase())) return
  rows.push([label, value])
}

export function hotspotSpec(entry, key) {
  const installed = installedSpecs(entry)
  const { materials = {}, bridge, pickups, scaleLengthMm, fretCount } = installed
  const label = hotspotLabel(entry, key)
  const rows = []
  let title = label

  if (key === 'pickups') {
    title = pickupsTitle(entry, pickups)
    if (pickups?.configuration) {
      addRow(rows, 'Configuration', pickups.configuration.replace(/^piezo/, 'Piezo'))
    }
    const stock = entry.factory?.pickups ?? {}
    if (pickups?.neck) addRow(rows, 'Neck', formatPickupRow(pickups.neck, stock.neck))
    if (pickups?.middle) addRow(rows, 'Middle', formatPickupRow(pickups.middle, stock.middle))
    if (pickups?.bridge) addRow(rows, 'Bridge', formatPickupRow(pickups.bridge, stock.bridge))
    if (pickups?.set) addRow(rows, 'Set', pickupName(pickups.set))
    if (pickups?.piezo) addRow(rows, 'Piezo', pickupName(pickups.piezo))
    if (pickups?.body) addRow(rows, 'Body sensors', pickupName(pickups.body))
    for (const [detailLabel, value] of matchingDetails(entry, /^(Pickups|Electronics)$/i)) {
      addRow(rows, detailLabel === 'Pickups' ? 'Details' : detailLabel, value)
    }
  } else if (key === 'bridge') {
    title = bridge?.model ?? 'Bridge'
    if (bridge?.type) addRow(rows, 'Type', bridgeTypeLabels[bridge.type] ?? bridge.type)
    addRow(rows, 'Strings', `${entry.strings}-string${entry.category === 'nylon' ? ' nylon' : ''}`)
    if (entry.tuning) {
      addRow(rows, 'Tuning', `${entry.tuning.name} (${entry.tuning.notes.join(' · ')})`)
    }
    for (const [detailLabel, value] of matchingDetails(entry, /^Bridge/i)) {
      addRow(rows, detailLabel === 'Bridge' ? 'Hardware' : detailLabel, value)
    }
  } else if (key === 'tuners') {
    const info = tunerInfo[entry.id]
    title = info?.title ?? label
    addRow(rows, 'Layout', info?.layout ?? `${entry.strings}-string headstock`)
    addRow(rows, 'Hardware', info?.hardware)
    for (const [detailLabel, value] of matchingDetails(entry, /Headstock/i)) {
      addRow(rows, detailLabel, value)
    }
    if (rows.length < 2) {
      addRow(rows, 'Strings', `${entry.strings}-string`)
    }
  } else if (key === 'neck') {
    const isMultiscale = scaleLengthMm && typeof scaleLengthMm === 'object'
    const neckParts = [
      fretCount && `${fretCount}-fret`,
      isMultiscale && 'Multiscale',
      materials.neck
    ].filter(Boolean)
    title = neckParts.length ? `${neckParts.join(' ')} Neck` : 'Neck'
    addRow(rows, 'Scale length', formatScale(scaleLengthMm))
    addRow(rows, 'Neck wood', materials.neck)
    addRow(rows, 'Fretboard', [materials.fretboard, fretCount && `${fretCount} frets`].filter(Boolean).join(' · '))
    for (const [detailLabel, value] of matchingDetails(entry, /^(Neck|Fretboard|Fingerboard|Scale|Body & Neck)/i)) {
      addRow(rows, detailLabel, value)
    }
  } else if (key === 'body') {
    const wood = [materials.top, materials.body].filter(Boolean).join(' / ')
    title = wood || `${entry.manufacturer} Body`
    addRow(rows, 'Top wood', materials.top)
    addRow(rows, 'Body wood', materials.body)
    addRow(rows, 'Origin & era', formatOrigin(entry))
    for (const [detailLabel, value] of matchingDetails(entry, /^(Top|Body|Back|Finish)/i)) {
      addRow(rows, detailLabel, value)
    }
    if (rows.length < 2) {
      for (const [detailLabel, value] of matchingDetails(entry, /^(Edition|Model|Artist)/i)) {
        addRow(rows, detailLabel, value)
      }
    }
  } else if (key === 'controls') {
    title = controlTitles[entry.id] ?? 'Controls'
    for (const [detailLabel, value] of matchingDetails(entry, /Controls|Electronics|Piezo preamp/i)) {
      addRow(rows, detailLabel, value)
    }
    if (!rows.length) {
      addRow(rows, 'Layout', 'Master Volume · Master Tone (Cosmo Black domes) · 3-way toggle')
      addRow(rows, 'Output', 'Rim-mounted 1/4″ jack · Rear control cavity')
    } else if (rows.length === 1) {
      addRow(rows, 'Switching', pickups?.configuration ? `${pickups.configuration.replace(/^piezo/, 'Piezo')} signal path` : null)
    }
  }

  return { key, label, title, rows }
}
