import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
// Wordmark paths extracted from the public-domain lettering on Wikimedia Commons.
// https://commons.wikimedia.org/wiki/File:Ibanez_logo.svg
// https://commons.wikimedia.org/wiki/File:Fender_guitars_logo.svg
import ibanezMark from './ibanezMark.js'
import fenderMark from './fenderMark.js'

// All profiles and decal coordinates in this file are mm from the nut.
function profile(path, mirror = false) {
  return new T.Shape(path.getPoints(24).map(p => new T.Vector2(p.x * (mirror ? -0.001 : 0.001), p.y * 0.001)))
}

export function ibanezHead(strings, reverse = false) {
  const extra = strings === 7 ? 21 : 0
  const w = strings === 7 ? 24 : 21.5
  const s = new T.Shape()
  s.moveTo(-w, 0)
  s.bezierCurveTo(-w, 13, -w - 4, 22, -w - 14, 29)
  s.quadraticCurveTo(-w - 15, 30, -w - 14.5, 32)
  s.lineTo(-1 + extra * 0.17, 155 + extra)
  s.quadraticCurveTo(extra * 0.17, 159 + extra, 4 + extra * 0.17, 158.5 + extra)
  s.bezierCurveTo(17, 156 + extra, 20, 167 + extra, 27 + extra * 0.2, 168.5 + extra)
  s.quadraticCurveTo(31 + extra * 0.2, 169 + extra, 30 + extra * 0.2, 163 + extra)
  s.bezierCurveTo(29, 118 + extra, 28, 75, w + 16, 43)
  s.quadraticCurveTo(w + 16.5, 41, w + 15, 40)
  s.bezierCurveTo(w + 4, 31, w, 19, w, 0)
  return profile(s, reverse)
}

export function charvelHead() {
  const s = new T.Shape()
  s.moveTo(-21, 0)
  s.bezierCurveTo(-21, 19, -32, 32, -43, 42)
  s.quadraticCurveTo(-44.5, 43.5, -42.5, 46.5)
  s.lineTo(50, 175)
  s.quadraticCurveTo(52.5, 178.5, 56, 180)
  s.lineTo(92, 192.5)
  s.quadraticCurveTo(95.5, 193.5, 93.5, 190)
  s.bezierCurveTo(62, 135, 21, 42, 21, 0)
  return profile(s)
}

// Position a row from the first post and the pitch vector. Derive both the
// key axis and the string tangent from that same row, including reverse heads.
export function inlineTuners(head, { count = 6, start, step, metal, wound, plain,
  reverse = false, vintage = false, locking = false, thickness = 0.015,
  buttonGeometry, buttonOffset = vintage ? 0.025 : 0.023 }) {
  const side = reverse ? 1 : -1
  const angle = -Math.atan2(step[0], step[1])
  head.updateMatrix()
  const posts = []
  const stampMat = vintage ? new T.MeshStandardMaterial({
    map: decal(12, 14, ctx => {
      ctx.translate(1, 1)
      ctx.scale(0.118, 0.093)
      ctx.fillStyle = '#43464c'
      ctx.fill(new Path2D(fenderMark.split('\n')[2]))
    }),
    transparent: true, depthWrite: false, roughness: 0.42
  }) : null
  const slotMat = new T.MeshStandardMaterial({ color: 0x24232a })
  for (let i = 0; i < count; i++) {
    const tg = new T.Group()
    tg.position.set((start[0] + i * step[0]) / 1000, (start[1] + i * step[1]) / 1000, 0)
    head.add(tg)
    function axial(r, h, z, mat = metal, segments = 32) {
      const part = new T.Mesh(new T.CylinderGeometry(r, r, h, segments), mat)
      part.rotation.x = Math.PI / 2
      part.position.z = z
      tg.add(part)
      return part
    }
    axial(vintage ? 0.00575 : 0.00635, 0.0013, 0.00065)
    axial(0.0048, 0.0024, 0.0023, metal, vintage ? 32 : 6)
    axial(0.0029, 0.009, 0.0078)
    const lip = new T.Mesh(new T.TorusGeometry(0.00545, 0.00048, 8, 32), metal)
    lip.position.z = 0.00135
    tg.add(lip)
    const slot = new T.Mesh(new RoundedBoxGeometry(0.0056, 0.00085, 0.0003, 1, 0.00012), slotMat)
    slot.position.z = 0.01232
    slot.rotation.z = i * 1.7
    tg.add(slot)
    const string = reverse ? count - 1 - i : i
    const wrapMat = string < Math.ceil(count / 2) ? wound : plain
    const turns = locking ? 1 : 3
    for (let j = 0; j < turns; j++) {
      const wrap = new T.Mesh(new T.TorusGeometry(0.003, 0.00038, 6, 24), wrapMat)
      wrap.position.z = 0.007 + j * 0.00072
      tg.add(wrap)
    }
    const rear = new T.Group()
    rear.position.z = -thickness - 0.005
    rear.rotation.z = angle + (reverse ? 0 : Math.PI)
    tg.add(rear)
    const housing = new T.Mesh(new RoundedBoxGeometry(0.015, vintage ? 0.021 : 0.015, 0.0104, 3, 0.002), metal)
    rear.add(housing)
    const shaft = new T.Mesh(new T.CylinderGeometry(0.002, 0.002, 0.018, 16), metal)
    shaft.rotation.z = Math.PI / 2
    shaft.position.x = 0.014
    rear.add(shaft)
    const button = new T.Mesh(buttonGeometry ?? new RoundedBoxGeometry(0.012, 0.017, 0.0068, 4, vintage ? 0.0025 : 0.0033), metal)
    button.position.x = buttonOffset
    button.rotation.x = [0.35, -0.4, 0.86, -0.18, 0.48, -0.62, 0.15][i]
    rear.add(button)
    if (vintage) {
      const stamp = new T.Mesh(new T.PlaneGeometry(0.009, 0.011), stampMat)
      stamp.rotation.y = Math.PI
      stamp.rotation.z = angle
      stamp.position.z = -thickness - 0.01032
      tg.add(stamp)
    }
    if (locking) axial(0.006, 0.004, -thickness - 0.012)
    else {
      const screw = axial(0.0015, 0.001, -thickness - 0.0105)
      screw.position.x = side * 0.0047
      screw.position.y = vintage ? 0.008 : 0.004
    }
    posts[string] = new T.Vector3(-side * 0.003, 0, 0.007).add(tg.position).applyMatrix4(head.matrix)
  }
  return posts
}

// Draw in physical coordinates, with the lettering running nut to tip.
function decal(w, h, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = w * 10
  canvas.height = h * 10
  const ctx = canvas.getContext('2d')
  ctx.translate(0, canvas.height)
  ctx.rotate(-Math.PI / 2)
  ctx.scale(10, 10)
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  draw(ctx)
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

export function ibanezDecal({ ink, subText, reverse, seven }) {
  return decal(80, 200, ctx => {
    // The PGM lettering still reads from nut to tip. Only the flourish
    // changes sides, leaving room for the posts on the treble edge.
    ctx.fillStyle = ink
    ctx.save()
    ctx.translate(59, reverse ? 15 : 50)
    ctx.rotate(reverse ? 0.024 : 0.064)
    ctx.scale(0.083, 0.081)
    ctx.fill(new Path2D(ibanezMark))
    ctx.restore()

    const end = seven ? 186 : 166
    const arc = reverse
      ? 'M110 20 Q140 10 161 21 Q139 7 110 20'
      : 'M110 52 Q139 55 ' + end + ' ' + (seven ? 71 : 68) +
        ' Q143 50 110 52'
    ctx.fill(new Path2D(arc))
    const hook = reverse
      ? 'M54 10 Q65 23 52 47 L90 28 L85 28 L59 40 Q68 22 54 10'
      : 'M54 38 Q64 53 51 70 L90 64 L84 62 L58 66 Q68 50 54 38'
    ctx.fill(new Path2D(hook))
    if (subText) {
      ctx.save()
      ctx.translate(125, reverse ? 25 : 65)
      ctx.rotate(reverse ? -0.05 : 0.084)
      ctx.font = 'italic bold 5.8px Georgia, serif'
      ctx.fillText(subText, 0, 0, reverse ? 23 : 26)
      ctx.restore()
    }
  })
}

export function fenderDecal() {
  return decal(100, 205, ctx => {
    ctx.fillStyle = '#151211'
    ctx.save()
    ctx.translate(48, 66)
    ctx.rotate(-0.27)
    ctx.scale(0.166, 0.19)
    const mark = new Path2D(fenderMark)
    ctx.strokeStyle = '#b18847'
    ctx.lineWidth = 5
    ctx.stroke(mark)
    ctx.fill(mark)
    ctx.restore()
    ctx.save()
    ctx.translate(102, 68)
    ctx.rotate(0.015)
    ctx.font = 'italic 900 8px Arial, sans-serif'
    ctx.fillText('STRATOCASTER', 0, 0, 55)
    ctx.restore()
    ctx.save()
    ctx.translate(66, 86)
    ctx.rotate(-0.24)
    ctx.font = 'bold 3.4px Arial, sans-serif'
    ctx.fillText('WITH SYNCHRONIZED TREMOLO', 0, 0, 51)
    ctx.restore()
    ctx.save()
    ctx.translate(150, 80)
    ctx.rotate(0.12)
    ctx.font = 'italic 7px "Snell Roundhand", cursive'
    ctx.fillText('Yngwie J.', 2, -5, 25)
    ctx.fillText('Malmsteen', 0, 2, 32)
    ctx.strokeStyle = '#201910'
    ctx.lineWidth = 0.36
    ctx.beginPath()
    ctx.moveTo(0, 3)
    ctx.quadraticCurveTo(14, 5, 38, -2)
    ctx.stroke()
    ctx.restore()
  })
}

// Joined brush lettering with the narrow dark inner stroke of the late-'80s mark.
export function charvelDecal() {
  return decal(80, 170, ctx => {
    // Map the traced lettering to the angled face, with the nut at (375, 1100).
    ctx.transform(0, 0.208, -0.215, 0, 1100 * 0.215, -375 * 0.208)
    const script = new Path2D(`
      M423 776 C385 789 416 865 468 879 C495 887 520 862 494 829
      C486 819 497 806 506 820 C531 861 506 899 461 892
      C405 883 370 800 407 780 C424 769 445 779 455 790
      C448 811 435 774 423 776 Z
      M449 732 L531 811 Q535 805 522 790 C493 752 511 735 527 757
      C549 788 557 759 564 738
      M523 686 C494 702 539 756 556 732 C572 712 531 678 524 686
      M534 671 C587 734 595 687 560 666
      M560 666 L536 648 C560 647 552 601 575 624 C599 650 613 645 598 611
      M598 611 C545 580 559 564 573 582 C607 628 655 603 617 572
      Q601 559 578 555 Q590 549 595 534
      M614 518 C587 547 580 497 606 498 C567 519 632 592 648 528
      Q654 503 619 465
      M570 416 L635 480 C660 504 675 488 668 462
      C660 429 678 405 686 398 Q691 411 674 423`)
    ctx.strokeStyle = ctx.fillStyle = '#fff2c4'
    ctx.lineWidth = 14
    ctx.stroke(script)
    ctx.font = 'bold 24px Arial'
    ctx.fillText('®', 635, 461)
    ctx.strokeStyle = '#211d17'
    ctx.lineWidth = 2.4
    ctx.translate(2, -1)
    ctx.stroke(script)
  })
}
