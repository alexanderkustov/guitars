import * as T from 'three'
import { carvedBody, armPlane } from './carvedBody.js'

// The RG family shares a perimeter and diagonal arm plane, including the LHM1.
const RG_OUTLINE_MM = [
  [-26,  84],
  [ 24,  51],
  [ 28,  40],
  [ 35.5, 25.5],
  [ 46.5, 15.0],
  [ 55.0, 9.5],
  [ 66.0, 9.5],
  [ 83.0, 18.5],
  [ 92.0, 25.0],
  [100.0, 35.0],
  [109.5, 54.0],
  [113.2, 71.0],
  [112.8,  96.0], // Sharp inward-curving treble horn tip!
  [117.3,  98.5],
  [125.5,  90.0],
  [133.8,  66.5],
  [134.3,  52.5],
  [131.7,  33.5],
  [123.7,   8.0],
  [109.0, -25.5],
  [106.3, -38.0], // Sleek pinched treble waist
  [106.3, -53.5],
  [110.5, -67.5],
  [134.0, -115.5],
  [147.5, -156.5],
  [152.0, -182.0], // Full compact lower treble hip
  [152.0, -200.0],
  [146.0, -228.0],
  [136.5, -245.5],
  [124.0, -259.0],
  [114.0, -266.5],
  [ 98.0, -274.0],
  [ 80.5, -278.5],
  [ 47.5, -282.5],
  [  0.0, -283.5], // Exact RG bottom butt (-283.5mm)
  [-23.5, -283.5],
  [-57.0, -280.5],
  [-78.5, -275.5],
  [-103.0, -265.0],
  [-122.5, -250.5],
  [-139.5, -230.5],
  [-150.0, -211.5],
  [-154.0, -193.5], // Lower bass hip
  [-154.0, -171.5],
  [-149.0, -146.5],
  [-118.5,  -68.0],
  [-110.0,  -35.0], // Sleek pinched bass waist
  [-110.0,  -19.0],
  [-112.5,   -2.0],
  [-130.0,   59.0],
  [-135.0,   89.0], // Outer sweep of upper bass horn
  [-133.8,  116.0],
  [-129.5,  133.0],
  [-122.5,  147.5],
  [-108.5,  159.0], // Inward-sweeping bass horn tip!
  [ -98.0,  160.5],
  [-99.5,  128.0],
  [ -94.5,   95.0],
  [ -88.5,   81.5],
  [ -82.5,   72.0],
  [ -70.0,   60.5],
  [ -56.5,   56.5], // Deep semicircular upper cutaway U-scoop
  [ -43.5,   62.0],
  [ -34.0,   76.0]
]

export function aanjHeelLift(x, y) {
  return 0.0065 * T.MathUtils.smoothstep(y, -0.015, 0.062) *
    T.MathUtils.smoothstep(x, -0.02, 0.04) * (1 - T.MathUtils.smoothstep(x, 0.04, 0.072))
}

export function rgBody(thickness, aanj, cap = 0) {
  return carvedBody(RG_OUTLINE_MM, {
    thickness, cap, radius: cap ? 0.0016 : 0.0026, backRadius: 0.003,
    drop(x, y) {
      const d = -0.74 * x - 0.67 * y - 0.189
      return armPlane(d, 0.020, 0.185)
    },
    lift(x, y) {
      const d = -x - 0.042 - 3.9 * (y + 0.062) ** 2
      return 0.016 * T.MathUtils.smoothstep(d, 0, 0.095) + (aanj ? aanjHeelLift(x, y) : 0)
    }
  })
}
