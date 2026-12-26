// The builders use both 648 mm and 647.7 mm for a nominal 25.5" scale.
export function inches(mm) {
  return mm === 648 ? 25.5 : Number((mm / 25.4).toFixed(2))
}

export function pickupName({ manufacturer, model }) {
  return [manufacturer, model].filter(Boolean).join(' ')
}

// A replacement at one position must not hide the other factory pickups.
export function installedSpecs({ factory, modifications }) {
  if (!modifications) return factory
  return {
    ...factory,
    bridge: modifications.bridge ?? factory.bridge,
    pickups: modifications.pickups
      ? { ...factory.pickups, ...modifications.pickups }
      : factory.pickups
  }
}

// Keep the viewer's existing brand and ordered detail rows as derived fields.
export function defineInstrument({ describe, ...spec }) {
  const installed = installedSpecs(spec)
  const details = describe({ ...spec, ...installed, ...installed.materials })
  return { ...spec, brand: spec.manufacturer, details }
}
