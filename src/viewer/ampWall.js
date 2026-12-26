import * as T from 'three'

// Four distinct full stacks repeat seamlessly in staggered rows to form an
// infinite Wall of Sound: ENGL Powerball, Mesa/Boogie Dual Rectifier,
// Marshall 1960/JCM, and a modern Neural DSP Archetype: Gojira boutique stack.
// Lens bokeh blur and self-lit tube/LED glow are baked once offscreen.

export function createAmpWall() {
  const colW = 512
  const w = colW * 4 // 2048px (4 distinct stacks)
  const h = 1160

  const tile = document.createElement('canvas')
  tile.width = w
  tile.height = h
  const ctx = tile.getContext('2d')

  // Dedicated emissive canvas for powered-on tube glow, pilot jewels & LEDs
  const glowSrc = document.createElement('canvas')
  glowSrc.width = w
  glowSrc.height = h
  const gCtx = glowSrc.getContext('2d')
  gCtx.fillStyle = '#000000'
  gCtx.fillRect(0, 0, w, h)

  function panel(x, y, width, height, radius, color, target = ctx) {
    target.fillStyle = color
    target.beginPath()
    target.roundRect(x, y, width, height, radius)
    target.fill()
  }

  function vGrad(y, size, colors, target = ctx) {
    const g = target.createLinearGradient(0, y, 0, y + size)
    colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c))
    return g
  }

  function emitGlow(cx, cy, rx, ry, innerColor, outerColor = 'rgba(0,0,0,0)') {
    gCtx.save()
    gCtx.translate(cx, cy)
    gCtx.scale(1, ry / rx)
    const g = gCtx.createRadialGradient(0, 0, 0, 0, 0, rx)
    g.addColorStop(0.0, innerColor)
    g.addColorStop(0.45, innerColor)
    g.addColorStop(1.0, outerColor)
    gCtx.fillStyle = g
    gCtx.beginPath()
    gCtx.arc(0, 0, rx, 0, Math.PI * 2)
    gCtx.fill()
    gCtx.restore()
  }

  // Varied 12" speaker cone styles for rich backline diversity
  function drawSpeaker(cx, cy, style = 'classic') {
    const r = style === 'oversized' ? 108 : 103
    const palettes = {
      // Classic Celestion G12T-75 dark paper cone
      classic: ['#222227', '#35353a', '#1e1e23', '#16161a', '#39393d', '#242428', '#0000'],
      // Celestion V30 warm bronze-tinted dust cap & deep ribbed surround
      v30: ['#3b2a22', '#4c382e', '#262123', '#19171a', '#3a3538', '#222025', '#0000'],
      // Oversized Mesa deep-dish black cone with metallic basket ring
      oversized: ['#18181c', '#28282e', '#141418', '#0f0f13', '#42444c', '#1e1f24', '#0000'],
      // Modern pale cream/silver-grey Creamback / Hempback cone (for X-pattern cabs!)
      cream: ['#6c665a', '#8c8475', '#5d574d', '#3e3b35', '#767168', '#33312e', '#0000'],
      // Modern brushed-steel / aluminum dust-cap cone
      modernDark: ['#444a54', '#262930', '#1b1d23', '#14161b', '#363a44', '#1d1f26', '#0000']
    }
    const stops = palettes[style] || palettes.classic
    const cone = ctx.createRadialGradient(cx, cy, 0, cx, cy, r)
    stops.forEach((c, i) => cone.addColorStop(i / (stops.length - 1), c))
    ctx.fillStyle = cone
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.fill()

    // Subtle concentric paper ribs + 4 mounting gasket bolts
    ctx.strokeStyle = style === 'cream' ? 'rgba(255,250,235,0.10)' : 'rgba(255,255,255,0.045)'
    ctx.lineWidth = 2
    for (const rr of [r * 0.42, r * 0.64, r * 0.84]) {
      ctx.beginPath()
      ctx.arc(cx, cy, rr, 0, Math.PI * 2)
      ctx.stroke()
    }
  }

  // Subtle woven/perforated grille cloth overlays per brand
  function drawGrilleTexture(x, y, gw, gh, mode) {
    ctx.save()
    ctx.beginPath()
    ctx.rect(x, y, gw, gh)
    ctx.clip()

    if (mode === 'metalMesh') {
      // ENGL perforated expanded-steel diamond mesh
      ctx.strokeStyle = 'rgba(200, 212, 228, 0.085)'
      ctx.lineWidth = 1.5
      for (let d = -gh; d < gw + gh; d += 12) {
        ctx.beginPath(); ctx.moveTo(x + d, y); ctx.lineTo(x + d + gh, y + gh); ctx.stroke()
        ctx.beginPath(); ctx.moveTo(x + d + gh, y); ctx.lineTo(x + d, y + gh); ctx.stroke()
      }
    } else if (mode === 'jute') {
      // Mesa coarse black & silver-fleck jute weave
      ctx.strokeStyle = 'rgba(210, 214, 222, 0.075)'
      ctx.lineWidth = 1.4
      for (let gy = y; gy < y + gh; gy += 6) {
        ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x + gw, gy); ctx.stroke()
      }
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.16)'
      for (let gx = x; gx < x + gw; gx += 7) {
        ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx, y + gh); ctx.stroke()
      }
    } else if (mode === 'saltPepper') {
      // Classic Marshall vintage salt-and-pepper / basketweave cloth
      ctx.strokeStyle = 'rgba(228, 218, 196, 0.095)'
      ctx.lineWidth = 1.6
      for (let gy = y; gy < y + gh; gy += 7) {
        ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x + gw, gy); ctx.stroke()
      }
      ctx.strokeStyle = 'rgba(186, 174, 148, 0.06)'
      for (let gx = x; gx < x + gw; gx += 9) {
        ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx, y + gh); ctx.stroke()
      }
    } else if (mode === 'modernStealth') {
      // Neural DSP / Gojira sleek tight carbon-grey micro-weave
      ctx.strokeStyle = 'rgba(165, 195, 220, 0.06)'
      ctx.lineWidth = 1
      for (let gy = y; gy < y + gh; gy += 5) {
        ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x + gw, gy); ctx.stroke()
      }
    }
    ctx.restore()
  }

  // Marshall raised white script Path2D (preserved verbatim for authentic Marshall look!)
  const marshallScript = new Path2D(`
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
  function drawMarshallBadge(cx, y, scale) {
    ctx.save()
    ctx.translate(cx - 93 * scale, y)
    ctx.scale(scale, scale)
    ctx.lineCap = ctx.lineJoin = 'round'
    ctx.lineWidth = 5.6
    ctx.strokeStyle = '#fffbee'
    ctx.shadowColor = '#000'
    ctx.shadowBlur = 3
    ctx.shadowOffsetY = 5
    ctx.stroke(marshallScript)
    ctx.restore()
  }

  // Dark seamless background seam between stacks
  panel(0, 0, w, h, 0, '#050507')

  // ==========================================================================
  // COLUMN 0: ENGL POWERBALL II + ENGL PRO 4x12 FULL STACK
  // ==========================================================================
  {
    const ox = 0
    const cx = ox + 256

    // 2× ENGL Pro 4x12 Cabs (perforated steel mesh + Celestion V30 bronze-cap speakers)
    for (const y of [176, 668]) {
      panel(ox + 6, y, 500, 486, 14, vGrad(y, 486, ['#4e5056', '#16171b', '#0d0e11', '#222328']))
      panel(ox + 13, y + 8, 486, 470, 10, '#14151a')
      // Metallic dark-chrome recessed frame
      panel(ox + 22, y + 18, 468, 450, 7, '#646a76')
      panel(ox + 26, y + 22, 460, 442, 5, vGrad(y, 448, ['#0e0f13', '#2e3138', '#22242a', '#14161b']))

      // 4× Celestion V30 speakers (bronze-tinted dust caps)
      for (const sx of [ox + 146, ox + 366]) {
        for (const sy of [y + 137, y + 352]) {
          drawSpeaker(sx, sy, 'v30')
        }
      }
      drawGrilleTexture(ox + 26, y + 22, 460, 442, 'metalMesh')
      if (y === 176) {
        panel(ox + 26, y + 22, 460, 214, 4, vGrad(y, 236, ['#ffffff05', '#ffffff24']))
      }

      // Bold ENGL chrome-bordered block badge
      panel(cx - 94, y + 92, 188, 52, 4, '#101216')
      ctx.strokeStyle = '#9aa2b0'
      ctx.lineWidth = 2.5
      ctx.strokeRect(cx - 92, y + 94, 184, 48)
      ctx.fillStyle = '#f4f7fc'
      ctx.font = '900 42px Arial, Helvetica, sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('E N G L', cx, y + 120)

      // Subtle chrome corner protectors
      for (const [bx, by] of [[ox + 10, y + 4], [ox + 482, y + 4], [ox + 10, y + 462], [ox + 482, y + 462]]) {
        panel(bx, by, 20, 20, 4, '#3a3e46')
      }
    }

    // ENGL Powerball Head (signature horizontal chrome bars + glowing red vacuum tubes!)
    panel(ox + 9, 6, 494, 161, 13, vGrad(6, 161, ['#52555d', '#17181d', '#0b0c10']))
    // Deep recessed tube window behind chrome bars
    panel(ox + 26, 18, 460, 82, 5, '#120809')

    // 4 glowing warm crimson-orange vacuum tubes behind the bars!
    for (const tx of [ox + 118, ox + 194, ox + 318, ox + 394]) {
      const tube = ctx.createRadialGradient(tx, 60, 4, tx, 60, 62)
      tube.addColorStop(0.0, 'rgba(255, 118, 52, 0.95)')
      tube.addColorStop(0.38, 'rgba(225, 36, 18, 0.65)')
      tube.addColorStop(1.0, 'rgba(180, 12, 6, 0.0)')
      ctx.fillStyle = tube
      ctx.fillRect(tx - 62, 18, 124, 82)
      // Emit self-lit crimson glow to emissive canvas!
      emitGlow(tx, 60, 56, 36, 'rgba(255, 72, 28, 0.90)')
    }

    // 6 gleaming horizontal brushed-chrome steel front grill bars
    for (let b = 0; b < 6; b++) {
      const by = 24 + b * 12.5
      panel(ox + 28, by, 456, 5.5, 2, vGrad(by, 5.5, ['#eef3fa', '#8f98a6', '#d8dfe9', '#4a505c']))
    }

    // Crisp white ENGL emblem centered over the steel bars
    panel(cx - 78, 37, 156, 42, 4, '#0c0d11')
    ctx.fillStyle = '#f5f8ff'
    ctx.font = '900 34px Arial, Helvetica, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('E N G L', cx, 59)

    // Sleek mirrored-black lower control strip with dense silver-capped Powerball knobs
    panel(ox + 26, 105, 460, 48, 4, vGrad(105, 48, ['#282b33', '#0e1015', '#1b1d24']))
    for (let i = 0; i < 11; i++) {
      const kx = ox + 52 + i * 34
      panel(kx, 114, 15, 15, 7.5, '#090a0d')
      panel(kx + 3, 116, 9, 9, 4.5, '#d6dce6')
      panel(kx, 134, 15, 15, 7.5, '#090a0d')
      panel(kx + 3, 136, 9, 9, 4.5, '#b8c0ce')
    }
    // Red power & channel status LEDs
    panel(ox + 444, 118, 10, 10, 5, '#ff2a1a')
    emitGlow(ox + 449, 123, 18, 18, 'rgba(255, 45, 25, 0.95)')
    panel(ox + 462, 118, 10, 10, 5, '#ff8b1f')
    emitGlow(ox + 467, 123, 14, 14, 'rgba(255, 135, 30, 0.75)')
  }

  // ==========================================================================
  // COLUMN 1: MESA/BOOGIE DUAL RECTIFIER + RECTIFIER OVERSIZED 4x12 STACK
  // ==========================================================================
  {
    const ox = colW * 1
    const cx = ox + 256

    // 2× Mesa Rectifier Oversized 4x12 Cabs (black jute + crisp white/silver piping)
    for (const y of [176, 668]) {
      panel(ox + 6, y, 500, 486, 14, vGrad(y, 486, ['#4a4a4e', '#151518', '#0c0c0f', '#222226']))
      panel(ox + 12, y + 8, 488, 470, 10, '#141418')
      // Iconic Mesa bright silver-white perimeter piping
      panel(ox + 22, y + 18, 468, 450, 8, '#dadde2')
      panel(ox + 26, y + 22, 460, 442, 6, vGrad(y, 450, ['#0e0e11', '#2c2d32', '#202126', '#131317']))

      // 4× Oversized deep-dish Mesa V30 cones
      for (const sx of [ox + 144, ox + 368]) {
        for (const sy of [y + 136, y + 354]) {
          drawSpeaker(sx, sy, 'oversized')
        }
      }
      drawGrilleTexture(ox + 26, y + 22, 460, 442, 'jute')

      if (y === 176) {
        panel(ox + 26, y + 22, 460, 214, 4, vGrad(y, 236, ['#ffffff05', '#ffffff22']))
        // Classic horizontal silver trim across slant seam
        panel(ox + 26, y + 234, 460, 3, 0, 'rgba(220,224,230,0.45)')
      }

      // Centered MESA / ENGINEERING rectangular nameplate
      panel(cx - 72, y + 98, 144, 42, 3, '#0b0b0e')
      ctx.strokeStyle = '#d4d8e0'
      ctx.lineWidth = 2.4
      ctx.strokeRect(cx - 70, y + 100, 140, 38)
      ctx.fillStyle = '#f2f4f8'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = '900 24px Georgia, "Times New Roman", serif'
      ctx.fillText('M E S A', cx, y + 114)
      ctx.font = '700 10px Arial, sans-serif'
      ctx.fillStyle = '#c8cdd6'
      ctx.fillText('E N G I N E E R I N G', cx, y + 130)
    }

    // Mesa/Boogie Dual Rectifier Head (signature polished Diamond Treadplate faceplate!)
    panel(ox + 9, 6, 494, 161, 14, vGrad(6, 161, ['#525256', '#17171b', '#0b0b0e']))
    // Bright brushed chrome treadplate aluminum panel
    panel(ox + 26, 18, 460, 92, 5, vGrad(18, 92, ['#d8dde6', '#8d94a0', '#c8ced8', '#686e7a']))

    // Procedurally draw diamond-plate tread lugs across the Rectifier faceplate!
    ctx.save()
    ctx.beginPath()
    ctx.rect(ox + 28, 20, 456, 88)
    ctx.clip()
    for (let ry = 24; ry < 110; ry += 14) {
      for (let rx = ox + 32; rx < ox + 484; rx += 18) {
        const alt = ((Math.floor(ry / 14) + Math.floor((rx - ox) / 18)) % 2 === 0)
        ctx.save()
        ctx.translate(rx, ry)
        ctx.rotate(alt ? Math.PI / 4 : -Math.PI / 4)
        ctx.fillStyle = 'rgba(255, 255, 255, 0.45)'
        ctx.fillRect(-5, -1.6, 10, 2.2)
        ctx.fillStyle = 'rgba(20, 24, 30, 0.45)'
        ctx.fillRect(-5, 0.8, 10, 2.0)
        ctx.restore()
      }
    }
    ctx.restore()

    // Black centered MESA / BOOGIE nameplate over the diamond plate
    panel(cx - 72, 42, 144, 42, 3, '#0e0f13')
    ctx.strokeStyle = '#e2e6ee'
    ctx.lineWidth = 2
    ctx.strokeRect(cx - 70, 44, 140, 38)
    ctx.fillStyle = '#f6f8fc'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = '900 22px Georgia, serif'
    ctx.fillText('M E S A', cx, 58)
    ctx.font = '700 10px Arial, sans-serif'
    ctx.fillStyle = '#cfd4dd'
    ctx.fillText('DUAL RECTIFIER', cx, 73)

    // Lower chrome chassis strip with rows of gleaming chrome knurled knobs + ruby jewel!
    panel(ox + 26, 114, 460, 40, 3, vGrad(114, 40, ['#9fa6b2', '#dce1ea', '#767d8a']))
    for (let i = 0; i < 10; i++) {
      const kx = ox + 56 + i * 36
      panel(kx, 124, 18, 18, 9, '#23262d')
      panel(kx + 3, 126, 12, 12, 6, '#edf2f9')
    }
    // Glowing ruby-red Mesa jewel pilot lamp
    panel(ox + 448, 124, 18, 18, 9, '#ff1e14')
    emitGlow(ox + 457, 133, 28, 28, 'rgba(255, 34, 20, 0.98)')
  }

  // ==========================================================================
  // COLUMN 2: MARSHALL JCM800 / PLEXI + 1960A/B SALT-AND-PEPPER FULL STACK
  // ==========================================================================
  {
    const ox = colW * 2
    const cx = ox + 256

    for (const y of [176, 668]) {
      panel(ox + 6, y, 500, 486, 15, vGrad(y, 486, ['#565556', '#19191c', '#101013', '#272729']))
      panel(ox + 12, y + 8, 488, 471, 11, '#17171c')
      panel(ox + 24, y + 20, 464, 448, 8, '#cbc1a5')
      panel(ox + 27, y + 23, 458, 442, 6, vGrad(y, 456, ['#141418', '#444345', '#343337', '#212025']))

      for (const sx of [ox + 146, ox + 366]) {
        for (const sy of [y + 137, y + 352]) {
          drawSpeaker(sx, sy, 'classic')
        }
      }
      drawGrilleTexture(ox + 27, y + 23, 458, 442, 'saltPepper')
      if (y === 176) {
        panel(ox + 27, y + 23, 458, 214, 4, vGrad(y, 237, ['#ffffff04', '#ffffff20']))
      }
      drawMarshallBadge(cx, y + 108, 1.13)
      panel(ox + 405, y + 408, 64, 38, 2, '#121215')
      panel(ox + 417, y + 424, 40, 6, 1, '#b5a478')
    }

    // Classic Marshall gold-face head
    panel(ox + 9, 6, 494, 161, 14, vGrad(6, 161, ['#575758', '#19191d', '#0c0c0e']))
    panel(ox + 29, 19, 454, 91, 5, '#26262a')
    drawMarshallBadge(cx, 42, 0.92)
    panel(ox + 29, 106, 454, 3, 1, '#f4dc98')
    panel(ox + 29, 113, 454, 36, 2, vGrad(113, 36, ['#83602d', '#f5cb7c', '#b98b44']))
    for (const sx of [ox + 53, ox + 75]) panel(sx, 121, 10, 20, 2, '#191315')
    for (let i = 0; i < 6; i++) {
      const kx = ox + 212 + i * 33
      panel(kx, 124, 18, 18, 9, '#080809')
      panel(kx + 4, 125, 10, 10, 5, '#edcc88')
    }
    for (const sx of [ox + 430, ox + 452]) {
      for (const sy of [119, 135]) panel(sx, sy, 10, 10, 5, '#121115')
    }
    panel(ox + 99, 122, 14, 17, 5, '#ff2405')
    emitGlow(ox + 106, 130, 24, 24, 'rgba(255, 42, 12, 0.92)')
  }

  // ==========================================================================
  // COLUMN 3: NEURAL DSP ARCHETYPE: GOJIRA + MODERN X-PATTERN 4x12 STACK
  // ==========================================================================
  {
    const ox = colW * 3
    const cx = ox + 256

    // 2× Modern Boutique Metal 4x12 Cabs with distinctive X-PATTERN mixed speakers
    // (diagonal pair of pale Creamback cones + diagonal pair of dark modern cones!)
    for (const y of [176, 668]) {
      panel(ox + 6, y, 500, 486, 12, vGrad(y, 486, ['#3a3f4a', '#14171d', '#0b0d12', '#1d212a']))
      panel(ox + 13, y + 8, 486, 470, 8, '#11141a')
      // Sleek matte anodized gunmetal bezel
      panel(ox + 22, y + 18, 468, 450, 6, '#485260')
      panel(ox + 26, y + 22, 460, 442, 4, vGrad(y, 448, ['#0d1016', '#212630', '#181c24', '#101319']))

      // X-Pattern mixed 4×12 speakers (Creambacks + Modern Dark aluminum-cap V30s!)
      const flip = y === 668
      drawSpeaker(ox + 146, y + 137, flip ? 'modernDark' : 'cream')
      drawSpeaker(ox + 366, y + 137, flip ? 'cream' : 'modernDark')
      drawSpeaker(ox + 146, y + 352, flip ? 'cream' : 'modernDark')
      drawSpeaker(ox + 366, y + 352, flip ? 'modernDark' : 'cream')

      drawGrilleTexture(ox + 26, y + 22, 460, 442, 'modernStealth')
      if (y === 176) {
        panel(ox + 26, y + 22, 460, 214, 4, vGrad(y, 236, ['#92d8ff06', '#92d8ff1e']))
      }

      // Minimalist modern white/ice-silver Gojira-style crest & wordmark
      ctx.save()
      ctx.strokeStyle = '#e8f4ff'
      ctx.fillStyle = '#e8f4ff'
      ctx.lineWidth = 3.2
      // Stylized geometric angular whale-tail / chevron emblem
      ctx.beginPath()
      ctx.moveTo(cx - 32, y + 92)
      ctx.lineTo(cx, y + 72)
      ctx.lineTo(cx + 32, y + 92)
      ctx.lineTo(cx + 12, y + 92)
      ctx.lineTo(cx, y + 83)
      ctx.lineTo(cx - 12, y + 92)
      ctx.closePath()
      ctx.fill()
      ctx.font = '700 22px Arial, Helvetica, sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('G O J I R A', cx, y + 114)
      ctx.restore()

      // Subtle cyan-accented modern Neural DSP corner badge
      panel(ox + 402, y + 414, 68, 28, 3, '#0b0f16')
      panel(ox + 408, y + 425, 10, 6, 2, '#34d8ff')
      panel(ox + 424, y + 425, 38, 5, 2, '#b8cde0')
      emitGlow(ox + 413, y + 428, 12, 12, 'rgba(48, 215, 255, 0.55)')
    }

    // Modern Neural DSP Archetype: Gojira Boutique High-Gain Head (stealth graphite + ice-cyan glow!)
    panel(ox + 9, 6, 494, 161, 11, vGrad(6, 161, ['#444b57', '#161920', '#0a0c11']))
    // Upper recessed stealth grille cavity with cool cyan ambient backlit LED strip!
    panel(ox + 26, 18, 460, 84, 5, '#090e14')

    const cyanWash = ctx.createLinearGradient(ox + 40, 24, ox + 472, 96)
    cyanWash.addColorStop(0.0, 'rgba(30, 180, 255, 0.14)')
    cyanWash.addColorStop(0.35, 'rgba(72, 224, 255, 0.42)')
    cyanWash.addColorStop(0.5, 'rgba(165, 244, 255, 0.58)')
    cyanWash.addColorStop(0.65, 'rgba(72, 224, 255, 0.42)')
    cyanWash.addColorStop(1.0, 'rgba(130, 86, 255, 0.18)')
    ctx.fillStyle = cyanWash
    ctx.fillRect(ox + 28, 20, 456, 80)

    // Backlit ice-cyan LED glow emitted into emissive map
    emitGlow(cx - 88, 58, 72, 34, 'rgba(42, 210, 255, 0.80)')
    emitGlow(cx + 88, 58, 72, 34, 'rgba(58, 222, 255, 0.80)')
    emitGlow(cx, 58, 96, 30, 'rgba(120, 240, 255, 0.72)')

    // Crisp angular vertical matte-black louvers framing the center crest
    for (let x = ox + 36; x < ox + 476; x += 22) {
      if (Math.abs(x - cx) < 92) continue
      panel(x, 22, 8, 76, 2, '#10141c')
    }

    // Center dark gunmetal plaque with minimalist GOJIRA / NEURAL DSP lettering
    panel(cx - 88, 30, 176, 60, 4, '#0c1018')
    ctx.strokeStyle = '#6ad8f5'
    ctx.lineWidth = 1.6
    ctx.strokeRect(cx - 86, 32, 172, 56)
    ctx.fillStyle = '#f2f9ff'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = '800 26px Arial, Helvetica, sans-serif'
    ctx.fillText('G O J I R A', cx, 53)
    ctx.fillStyle = '#7ce0ff'
    ctx.font = '700 10px Arial, sans-serif'
    ctx.fillText('N E U R A L   D S P', cx, 74)

    // Clean satin-gunmetal modern lower control strip with white-marked dark knobs + 3 channel LEDs
    panel(ox + 26, 108, 460, 44, 4, vGrad(108, 44, ['#2c323d', '#14171e', '#1f242e']))
    for (let i = 0; i < 8; i++) {
      const kx = ox + 108 + i * 38
      panel(kx, 120, 20, 20, 10, '#0a0c10')
      panel(kx + 4, 124, 12, 12, 6, '#394150')
      panel(kx + 9, 122, 2, 7, 1, '#e8f6ff')
    }
    // Archetype: Gojira 3-amp channel LEDs (Clean ice-white, Rust amber, Hot cyan-violet)
    const leds = [
      [ox + 50, '#9cf4ff', 'rgba(100, 235, 255, 0.90)'],
      [ox + 68, '#ff7838', 'rgba(255, 110, 42, 0.72)'],
      [ox + 448, '#38dcff', 'rgba(48, 220, 255, 0.95)']
    ]
    for (const [lx, fill, glow] of leds) {
      panel(lx, 125, 10, 10, 5, fill)
      emitGlow(lx + 5, 130, 18, 18, glow)
    }
  }

  // Bake optical lens bokeh blur seamlessly across all 4 repeating stacks
  const blurred = document.createElement('canvas')
  blurred.width = w
  blurred.height = h
  const lens = blurred.getContext('2d')
  lens.filter = 'blur(4.2px)'
  lens.fillStyle = lens.createPattern(tile, 'repeat')
  lens.fillRect(-24, -24, w + 48, h + 48)

  const map = new T.CanvasTexture(blurred)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.generateMipmaps = false
  map.minFilter = T.LinearFilter

  // Bake soft self-lit tube & LED bloom map at quarter resolution
  const glowCanvas = document.createElement('canvas')
  glowCanvas.width = 512
  glowCanvas.height = 290
  const gLens = glowCanvas.getContext('2d')
  gLens.filter = 'blur(6px)'
  gLens.drawImage(glowSrc, 0, 0, glowCanvas.width, glowCanvas.height)

  const glowMap = new T.CanvasTexture(glowCanvas)
  glowMap.colorSpace = T.SRGBColorSpace
  glowMap.wrapS = glowMap.wrapT = T.RepeatWrapping
  glowMap.generateMipmaps = false
  glowMap.minFilter = T.LinearFilter

  return { map, glowMap }
}
