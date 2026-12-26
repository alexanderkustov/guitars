import * as T from 'three'

// A full stack repeats in world space. Bake the lens blur once, including
// neighboring tiles at the borders, so only the backline falls out of focus.
export function marshallWall() {
  const tile = document.createElement('canvas')
  const w = tile.width = 512
  const h = tile.height = 1160
  const ctx = tile.getContext('2d')
  function panel(x, y, width, height, radius, color) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.roundRect(x, y, width, height, radius)
    ctx.fill()
  }
  function gradient(y, size, colors) {
    const g = ctx.createLinearGradient(0, y, 0, y + size)
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
    return g
  }

  // Raised white script, drawn locally so it doesn't depend on system fonts.
  const script = new Path2D(`
    M 1 38 C 13 45 21 19 31 5 C 28 16 25 28 24 38
    Q 37 17 48 5 L 39 34 Q 36 45 50 33
    M 65 25 C 61 14 44 31 51 38 Q 56 43 65 23
    Q 54 56 78 21 Q 82 17 80 26 L 74 39
    Q 84 17 90 23 Q 94 26 88 30 L 103 20
    C 95 23 111 35 97 39 Q 92 40 92 36
    Q 110 36 125 6 C 129 -2 120 3 116 14 L 106 39
    Q 125 11 123 25 Q 112 49 130 33
    M 144 24 C 139 15 123 35 131 39 Q 136 41 145 22
    C 132 55 161 31 169 7 C 172 -4 157 12 153 32
    C 149 53 182 18 184 5 C 183 -3 163 27 168 37 Q 171 43 185 30
  `)
  function badge(y, scale) {
    ctx.save()
    ctx.translate(256 - 93 * scale, y)
    ctx.scale(scale, scale)
    ctx.lineCap = ctx.lineJoin = 'round'
    ctx.lineWidth = 5.6
    ctx.strokeStyle = '#fffbee'
    ctx.shadowColor = '#000'
    ctx.shadowBlur = 3
    ctx.shadowOffsetY = 5
    ctx.stroke(script)
    ctx.restore()
  }

  panel(0, 0, w, h, 0, '#050507')
  for (const y of [176, 668]) {
    panel(6, y, 500, 486, 15, gradient(y, 486, ['#565556','#19191c','#101013','#272729']))
    panel(12, y + 8, 488, 471, 11, '#17171c')
    panel(24, y + 20, 464, 448, 8, '#cbc1a5')
    panel(27, y + 23, 458, 442, 6, gradient(y, 456, ['#111115','#454548','#333339','#202025']))
    for (const x of [146, 366]) for (const cy of [y + 137, y + 352]) {
      const cone = ctx.createRadialGradient(x, cy, 0, x, cy, 104)
      ;['#222227','#343438','#202025','#17171a','#38383a','#242427','#0000'].forEach((c, i) => cone.addColorStop(i / 6, c))
      panel(x - 105, cy - 105, 210, 210, 0, cone)
    }
    // The slant cabinet catches more overhead light above the horizontal seam.
    if (y === 176) panel(27, y + 23, 458, 214, 4, gradient(y, 237, ['#ffffff04','#ffffff20']))
    badge(y + 108, 1.13)
    panel(405, y + 408, 64, 38, 2, '#121215')
    panel(417, y + 424, 40, 6, 1, '#b5a478')
  }

  panel(9, 6, 494, 161, 14, gradient(6, 161, ['#575758','#19191d','#0c0c0e']))
  panel(29, 19, 454, 91, 5, '#26262a')
  badge(42, 0.92)
  panel(29, 106, 454, 3, 1, '#f4dc98')
  panel(29, 113, 454, 36, 2, gradient(113, 36, ['#83602d','#f5cb7c','#b98b44']))
  for (const x of [53, 75]) panel(x, 121, 10, 20, 2, '#191315')
  for (let i = 0; i < 6; i++) {
    const x = 212 + i * 33
    panel(x, 124, 18, 18, 9, '#080809')
    panel(x + 4, 125, 10, 10, 5, '#edcc88')
  }
  for (const x of [430, 452]) for (const y of [119, 135]) panel(x, y, 10, 10, 5, '#121115')
  panel(99, 122, 14, 17, 5, '#ff2405')

  const blurred = document.createElement('canvas')
  blurred.width = w
  blurred.height = h
  const lens = blurred.getContext('2d')
  lens.filter = 'blur(5px)'
  lens.fillStyle = ctx.createPattern(tile, 'repeat')
  lens.fillRect(-24, -24, w + 48, h + 48)
  const map = new T.CanvasTexture(blurred)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  return map
}
