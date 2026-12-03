const SIZE = 360
const TAU = Math.PI * 2

function ellipse(context, x, y, rx, ry, color) {
  context.beginPath()
  context.ellipse(x, y, rx, ry, 0, 0, TAU)
  context.fillStyle = color
  context.fill()
}

function roundRect(context, x, y, width, height, radius) {
  context.beginPath()
  context.moveTo(x + radius, y)
  context.arcTo(x + width, y, x + width, y + height, radius)
  context.arcTo(x + width, y + height, x, y + height, radius)
  context.arcTo(x, y + height, x, y, radius)
  context.arcTo(x, y, x + width, y, radius)
  context.closePath()
}

function shade(context, y1, y2, stops) {
  const color = context.createLinearGradient(0, y1, 0, y2)
  stops.forEach(([offset, value]) => color.addColorStop(offset, value))
  return color
}

function backdrop(context, time) {
  context.fillStyle = shade(context, 0, SIZE, [[0, '#102722'], [.55, '#22473c'], [1, '#102722']])
  context.fillRect(0, 0, SIZE, SIZE)
  const lantern = context.createRadialGradient(185, 143, 22, 185, 143, 154)
  lantern.addColorStop(0, '#8ea87836')
  lantern.addColorStop(1, '#8ea87800')
  context.fillStyle = lantern
  context.fillRect(0, 0, SIZE, SIZE)

  context.strokeStyle = '#8fae8b46'
  context.lineWidth = 1
  for (const [x, y, side] of [[11, 106, 1], [349, 146, -1], [29, 242, 1], [360, 267, -1]]) {
    context.save()
    context.translate(x, y)
    context.scale(side, 1)
    context.beginPath()
    context.moveTo(0, 0)
    context.lineTo(26, 0)
    context.bezierCurveTo(43, 0, 40, -16, 31, -16)
    context.quadraticCurveTo(25, -16, 26, -10)
    context.lineTo(8, -10)
    context.stroke()
    context.restore()
  }
  for (const [index, [x, y]] of [[80, 74], [288, 89], [39, 179], [303, 206], [75, 265], [266, 242]].entries()) {
    const radius = 1.3 + (Math.sin(time * 1.6 + index) + 1) * .48
    ellipse(context, x, y, radius, radius, index % 2 ? '#bad1a782' : '#ebcc8c9b')
  }
  ellipse(context, 180, 297, 126, 23, '#102722a8')
  ellipse(context, 180, 299, 91, 11, '#0c211bbc')
}

function drawCoinPatch(context, x, y) {
  ellipse(context, x, y, 16, 16, '#1e5548')
  ellipse(context, x, y, 14, 14, '#edca83')
  ellipse(context, x, y, 11.5, 11.5, '#b28850')
  ellipse(context, x, y, 10, 10, '#d9ac67')
  context.fillStyle = '#745a3c'
  context.fillRect(x - 3.4, y - 3.4, 6.8, 6.8)
  context.strokeStyle = '#f4d291'
  context.lineWidth = .9
  context.strokeRect(x - 4.1, y - 4.1, 8.2, 8.2)
}

function drawBody(context) {
  const foot = shade(context, 250, 296, [[0, '#417770'], [1, '#214d47']])
  ellipse(context, 131, 275, 32, 24, foot)
  ellipse(context, 229, 275, 32, 24, foot)

  context.fillStyle = shade(context, 169, 294, [[0, '#75a595'], [.38, '#4e8477'], [1, '#286055']])
  context.beginPath()
  context.moveTo(129, 165)
  context.bezierCurveTo(98, 174, 84, 230, 112, 258)
  context.bezierCurveTo(121, 280, 148, 290, 180, 289)
  context.bezierCurveTo(212, 290, 239, 280, 248, 258)
  context.bezierCurveTo(276, 230, 262, 174, 231, 165)
  context.closePath()
  context.fill()

  context.fillStyle = shade(context, 193, 268, [[0, '#689f8b'], [1, '#376e61']])
  context.beginPath()
  context.moveTo(120, 192)
  context.bezierCurveTo(97, 188, 72, 206, 80, 228)
  context.bezierCurveTo(89, 251, 116, 242, 127, 220)
  context.moveTo(240, 192)
  context.bezierCurveTo(263, 188, 288, 206, 280, 228)
  context.bezierCurveTo(271, 251, 244, 242, 233, 220)
  context.fill()
  context.strokeStyle = '#d2b17580'
  context.lineWidth = 1.3
  context.beginPath()
  context.moveTo(102, 196)
  context.quadraticCurveTo(111, 209, 118, 230)
  context.moveTo(258, 196)
  context.quadraticCurveTo(249, 209, 242, 230)
  context.stroke()

  const scarf = shade(context, 166, 219, [[0, '#f3d8a2'], [1, '#c99563']])
  context.fillStyle = scarf
  context.beginPath()
  context.moveTo(121, 166)
  context.quadraticCurveTo(181, 181, 240, 166)
  context.quadraticCurveTo(218, 195, 202, 202)
  context.lineTo(180, 213)
  context.lineTo(158, 202)
  context.quadraticCurveTo(140, 193, 121, 166)
  context.fill()
  drawCoinPatch(context, 180, 205)
}

function drawHead(context, time, petted) {
  const coat = shade(context, 41, 193, [[0, '#94b5a0'], [.39, '#6ca393'], [1, '#3e7b6e']])
  ellipse(context, 111, 77, 26, 25, '#579582')
  ellipse(context, 249, 77, 26, 25, '#579582')
  ellipse(context, 111, 81, 13, 12, '#bbd0aa')
  ellipse(context, 249, 81, 13, 12, '#bbd0aa')
  ellipse(context, 180, 121, 94, 77, coat)

  context.strokeStyle = '#cad6a478'
  context.lineWidth = 1.15
  context.beginPath()
  context.moveTo(109, 131)
  context.bezierCurveTo(90, 96, 116, 61, 155, 55)
  context.moveTo(205, 55)
  context.bezierCurveTo(244, 61, 270, 96, 251, 131)
  context.stroke()

  const face = shade(context, 82, 189, [[0, '#fbe4b9'], [.64, '#e8bf91'], [1, '#c9976d']])
  context.fillStyle = face
  context.beginPath()
  context.moveTo(108, 106)
  context.bezierCurveTo(106, 85, 133, 74, 152, 85)
  context.quadraticCurveTo(180, 104, 208, 85)
  context.bezierCurveTo(230, 75, 258, 84, 251, 110)
  context.bezierCurveTo(260, 154, 234, 181, 183, 181)
  context.bezierCurveTo(127, 184, 101, 157, 108, 106)
  context.closePath()
  context.fill()

  context.strokeStyle = '#496151'
  context.lineWidth = 2.35
  context.lineCap = 'round'
  const blink = time % 4.7 > 4.43
  if (blink || petted > .38) {
    context.beginPath()
    context.moveTo(140, 126)
    context.quadraticCurveTo(146, 117, 153, 126)
    context.moveTo(207, 126)
    context.quadraticCurveTo(214, 117, 221, 126)
    context.stroke()
  } else {
    ellipse(context, 147, 122, 4.5, 6.4, '#283d35')
    ellipse(context, 213, 122, 4.5, 6.4, '#283d35')
    ellipse(context, 148, 120, 1.4, 1.4, '#ffefca')
    ellipse(context, 214, 120, 1.4, 1.4, '#ffefca')
  }
  context.beginPath()
  context.moveTo(172, 141)
  context.quadraticCurveTo(180, 147, 188, 141)
  context.stroke()
  const blush = (.22 + petted * .46).toFixed(3)
  ellipse(context, 128, 138, 11, 5, 'rgba(194,94,81,' + blush + ')')
  ellipse(context, 232, 138, 11, 5, 'rgba(194,94,81,' + blush + ')')

  context.strokeStyle = '#e5b974'
  context.lineWidth = 1.8
  context.beginPath()
  context.moveTo(168, 60)
  context.quadraticCurveTo(180, 46, 192, 60)
  context.quadraticCurveTo(180, 67, 168, 60)
  context.stroke()
  ellipse(context, 180, 60, 3, 3, '#e8bf81')
}

function drawAbacus(context, beads) {
  context.save()
  context.translate(180, 251)
  ellipse(context, 1, 6, 75, 27, '#2251478a')
  roundRect(context, -71, -28, 142, 58, 13)
  context.fillStyle = shade(context, -28, 30, [[0, '#eed196'], [.33, '#bd9259'], [1, '#86613d']])
  context.fill()
  roundRect(context, -64, -21, 128, 43, 8)
  context.fillStyle = '#204139'
  context.fill()

  context.strokeStyle = '#d0a769b0'
  context.lineWidth = 1.4
  for (const y of [-10, 9]) {
    context.beginPath()
    context.moveTo(-58, y)
    context.lineTo(58, y)
    context.stroke()
  }
  const shifted = Math.max(0, Math.min(5, Math.floor(beads) || 0))
  for (const [row, y] of [-10, 9].entries()) {
    for (let index = 0; index < 5; index += 1) {
      const active = index >= 5 - shifted
      const step = active ? 37 : 0
      const x = -45 + index * 15 + step + (row ? -3 : 0)
      ellipse(context, x, y + 1.5, 7, 8, '#142c25')
      ellipse(context, x, y, 6.5, 7.5, active ? '#edc77f' : row ? '#70a394' : '#cb9566')
      ellipse(context, x - .7, y - 3, 4, 1.6, active ? '#fff1b9' : '#f2dcac8f')
    }
  }
  context.restore()
}

function drawCompanion(context, { width, height, time = 0, petAge = null, beads = 0 }) {
  if (!(width > 0 && height > 0)) return
  const petted = petAge === null ? 0 : Math.max(0, 1 - Math.max(0, petAge) / 1.65)
  const rhythm = Math.sin(time * 1.7)
  const tilt = petted * Math.sin(petAge * 8) * .075
  context.save()
  context.scale(width / SIZE, height / SIZE)
  context.beginPath()
  context.rect(0, 0, SIZE, SIZE)
  context.clip()
  backdrop(context, time)
  context.translate(180, 180 + rhythm * 1.7 - petted * 4)
  context.rotate(tilt)
  context.translate(-180, -180)
  drawBody(context)
  drawHead(context, time, petted)
  drawAbacus(context, beads)
  context.restore()
}

module.exports = { drawCompanion }
