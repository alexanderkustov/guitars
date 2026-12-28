// Córdoba Stage face in millimetres. The renderer and the texture worker
// trace the same contour so the shaded edge stays aligned through the cutaway.
export function traceStageOutline(path) {
  path.moveTo(-26, 150)
  path.bezierCurveTo(12, 150, 25, 144, 27, 116)
  path.bezierCurveTo(29, 86, 51, 74, 80, 78)
  path.bezierCurveTo(104, 82, 113, 89, 125, 81)
  path.bezierCurveTo(141, 70, 131, 43, 122, 22)
  path.bezierCurveTo(116, 8, 111, -5, 111, -22)
  path.bezierCurveTo(111, -73, 174, -109, 174, -187)
  path.bezierCurveTo(174, -269, 113, -303.5, 0, -303.5)
  path.bezierCurveTo(-113, -303.5, -174, -269, -174, -187)
  path.bezierCurveTo(-174, -109, -111, -73, -111, -22)
  path.bezierCurveTo(-111, 5, -133, 31, -133, 67)
  path.bezierCurveTo(-133, 116, -96, 150, -26, 150)
  path.closePath()
}
