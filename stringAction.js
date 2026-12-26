// Heights in metres. Action is measured from the fret crown to the underside
// of the string, so a wound string's radius only enters its centreline once.
export function stringAction({ count, nutSpacing, saddleSpacing, nutY, bridgeY,
  surface, fretHeight, bass, treble, zeroFret = false }) {
  const strings = Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1)
    const offset = i - (count - 1) / 2
    const xNut = offset * nutSpacing
    const xBridge = offset * saddleSpacing
    const yNut = nutY(xNut)
    const yBridge = bridgeY(t)
    const radius = count === 7 ? 0.00084 - i * 0.00009 : 0.00066 - i * 0.00008
    const nutGap = zeroFret ? 0 : 0.00038 - t * 0.00014
    const nutBottom = surface(xNut) + fretHeight + nutGap
    const action = bass + t * (treble - bass)
    const midBottom = surface((xNut + xBridge) / 2) + fretHeight + action
    // A straight string passes through the target height at half scale.
    const saddleTop = 2 * midBottom - nutBottom
    return { xNut, xBridge, yNut, yBridge, radius, saddleTop,
      zNut: nutBottom + radius, zBridge: saddleTop + radius }
  })

  // The nut-facing edge of a pickup is closest to the strings. Intersect
  // each string with that edge in plan, including slanted and fanned layouts.
  function pickupTop(y, halfDepth, angle, gap) {
    const slope = Math.tan(angle)
    const edge = y + halfDepth / Math.cos(angle)
    return Math.min(...strings.map(s => {
      const distance = edge + slope * s.xBridge - s.yBridge
      const span = s.yNut - s.yBridge - slope * (s.xNut - s.xBridge)
      return s.saddleTop + (s.zNut - s.zBridge) * distance / span
    })) - gap
  }
  return { strings, pickupTop }
}
