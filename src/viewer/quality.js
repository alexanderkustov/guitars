// Bound physical pixels as well as DPR on large external and high-density displays.
const tiers = [
  { name: 'low', pixels: 1_200_000, dpr: 1.25, samples: 0, shadow: 1024, mirror: 256, stride: 4 },
  { name: 'medium', pixels: 2_100_000, dpr: 1.75, samples: 4, shadow: 1024, mirror: 384, stride: 3 },
  { name: 'high', pixels: 3_200_000, dpr: 2, samples: 4, shadow: 2048, mirror: 512, stride: 2 }
]

export function pixelRatio(tier, width, height, dpr) {
  return Math.min(dpr, tier.dpr, Math.sqrt(tier.pixels / (width * height)))
}

export function createQuality(compact) {
  const ceiling = compact ? 1 : 2
  let level = ceiling
  let count = 0
  let slow = 0
  let fastWindows = 0
  return {
    get tier() { return tiers[level] },
    // Count missed frames, not mean time. One slow import or shader compile
    // should not lower quality. Recovery takes six good windows.
    sample(ms) {
      if (ms > 24) slow++
      if (++count < 30) return false
      fastWindows = slow <= 1 ? fastWindows + 1 : 0
      const previous = level
      if (slow >= 8 && level > 0) level--
      if (fastWindows >= 6 && level < ceiling) level++
      count = slow = 0
      if (level !== previous) fastWindows = 0
      return level !== previous
    }
  }
}
