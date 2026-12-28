import { installedSpecs } from '../specifications.js'

// Positions run from the neck to the tail. Keep routes at pickup level,
// including when a switch position changes the coils within a pickup.
const layouts = {
  jp7: ['volume', 'tone', 'piezoVolume'],
  'kiesel-zeus': ['volume', 'tone'],
  rc7x: ['volume'],
  rg752m: ['volume', 'tone'],
  ict700: ['volume', 'tone'],
  pgm301: ['volume'],
  lhm1: ['volume'],
  rg550: ['volume', 'tone'],
  s1xxv: ['volume', 'tone'],
  'yjm-white': ['volume', 'tone', 'tone2'],
  'yjm-red': ['volume', 'tone', 'tone2'],
  'charvel-1989': ['volume'],
  'les-paul-bfg': ['volume', 'bridgeVolume', 'tone'],
  'richardson-cutlass-6': ['volume', 'tone'],
  'cordoba-stage': ['volume', 'eq', 'blend'],
  'godin-acs': ['volume', 'synth', 'bass', 'mid', 'treble']
}
const labels = {
  volume: 'Volume', tone: 'Tone', tone2: 'Tone 2', piezoVolume: 'Piezo volume',
  bridgeVolume: 'Bridge vol.', blend: 'Body blend', eq: 'EQ',
  synth: 'Synth', bass: 'Bass', mid: 'Mid', treble: 'Treble'
}
const neck = ['neck'], middle = ['middle'], bridgeOnly = ['bridge'], both = ['neck', 'bridge']
const selectors = {
  dual: [['Neck', 'Both', 'Bridge'], [neck, both, bridgeOnly]],
  SSS: [['Neck', 'Middle', 'Bridge'], [neck, middle, bridgeOnly]],
  HSH: [['Neck', 'N+M', 'Mid', 'M+B', 'Bridge'], [neck, ['neck', 'middle'], middle, ['middle', 'bridge'], bridgeOnly]],
  // https://kieselguitars.com/parts/switches/5-way-blade-switch
  'kiesel-zeus': [['Neck', 'N split', 'Both', 'B split', 'Bridge'], [neck, neck, both, bridgeOnly, bridgeOnly]],
  // Ibanez Prestige HH five-way layout, neck parallel and inner coils.
  rg752m: [['Neck', 'N par.', 'Both', 'Inner', 'Bridge'], [neck, neck, both, both, bridgeOnly]]
}

export function luthierSetup(entry) {
  const { id } = entry
  if (!Object.hasOwn(layouts, id) || entry.placeholder) return null
  const { pickups, bridge } = installedSpecs(entry)
  const acoustic = bridge.type === 'tie-block'
  const [options, routes] = selectors[id] ?? selectors[pickups.configuration] ?? selectors.dual
  const inputs = acoustic ? ['piezo'] : [...new Set(routes.flat())]
  if (pickups.body) inputs.push('body')
  if (id === 'jp7') inputs.push('piezo')
  const initial = { separation: 0 }
  const switches = []
  function choice(key, label, options, value = 0) {
    switches.push({ key, label, options })
    initial[key] = value
  }
  if (id === 'jp7') choice('source', 'Source', ['Piezo', 'Mix', 'Magnetic'], 2)
  if (!acoustic) choice('pickup', 'Pickup', options, id.startsWith('yjm-') || id === 'kiesel-zeus' ? 0 : options.length - 1)
  if (id === 'les-paul-bfg') choice('kill', 'Output', ['Live', 'Kill'])
  if (id === 'lhm1' || id === 'kiesel-zeus') choice('voice', 'Voice', ['Push', 'Pull'])
  if (id === 'richardson-cutlass-6') {
    choice('boost', 'Boost', ['Off', '+20 dB'])
    choice('split', 'Coils', ['Full', 'Split'])
  }
  if (id === 'godin-acs') choice('shift', 'Mid shift', ['Up', 'Centre', 'Down'])
  const names = { ...labels }
  if (id === 'jp7') Object.assign(names, { volume: 'Magnetic vol.', tone: 'Magnetic tone' })
  if (id === 'les-paul-bfg') names.volume = 'Neck vol.'
  if (layouts[id].includes('tone2')) names.tone = 'Tone 1'
  const dials = layouts[id].map(key => {
    initial[key] = acoustic ? 5 : 10
    return { key, label: names[key] }
  })
  if (['tremolo', 'locking-tremolo'].includes(bridge.type)) initial.tremolo = 0
  return { id, switches, dials, initial, bridge, pickups, inputs, routes, acoustic }
}

export function signalPath(state, setup) {
  if (setup.acoustic) {
    const output = state.volume > 0
    return { piezo: output || state.synth > 0, body: output && state.blend > 0, output, synth: state.synth > 0 }
  }
  const selected = setup.routes[state.pickup]
  const enabled = !state.kill && state.source !== 0
  const neck = enabled && selected.includes('neck') && state.volume > 0
  const middle = enabled && selected.includes('middle') && state.volume > 0
  const bridge = enabled && selected.includes('bridge') && (state.bridgeVolume ?? state.volume) > 0
  const magnetic = neck || middle || bridge
  const piezo = state.source !== 2 && state.piezoVolume > 0
  return { neck, middle, bridge, magnetic, piezo, output: magnetic || piezo }
}
