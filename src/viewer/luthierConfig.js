import { installedSpecs } from '../specifications.js'

// Only opt in builders with articulated hardware. Positions run from the
// neck end of the switch to the tail, with both levers down at rest.
export function luthierSetup(entry) {
  if (entry.id !== 'jp7' && entry.id !== 'ict700') return null
  const { pickups, bridge } = installedSpecs(entry)
  const piezo = Boolean(pickups.piezo)
  const switches = []
  if (piezo) switches.push({ key: 'source', label: 'Source', options: ['Piezo', 'Mix', 'Magnetic'] })
  switches.push({ key: 'pickup', label: 'Pickup', options: ['Neck', 'Both', 'Bridge'] })
  const dials = [
    { key: 'volume', label: piezo ? 'Magnetic vol.' : 'Volume' },
    { key: 'tone', label: piezo ? 'Magnetic tone' : 'Tone' }
  ]
  if (piezo) dials.push({ key: 'piezoVolume', label: 'Piezo volume' })
  const initial = { pickup: 2, volume: 10, tone: 10, separation: 0 }
  if (piezo) Object.assign(initial, { source: 2, piezoVolume: 10 })
  if (bridge.type === 'tremolo') initial.tremolo = 0
  return { switches, dials, initial, bridge, pickups }
}

// Show the routes that reach the mono output. A tone pot shapes its
// magnetic signal even at zero, whereas a closed volume pot mutes it.
export function signalPath(state) {
  const magnetic = state.source !== 0 && state.volume > 0
  const piezo = state.source !== 2 && state.piezoVolume > 0
  return {
    neck: magnetic && state.pickup !== 2,
    bridge: magnetic && state.pickup !== 0,
    magnetic, piezo, output: magnetic || piezo
  }
}
