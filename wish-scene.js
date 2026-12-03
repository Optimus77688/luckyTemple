const WIDTH = 390
const HEIGHT = 600
const TAU = Math.PI * 2
const ground = '#102722'

const colorways = {
  vermilion: { light: '#ffe7c3', base: '#d87957', mark: '#bc4b38', cord: '#e58b6c', bright: '#fbcfa3' },
  gold: { light: '#ffe9aa', base: '#dba752', mark: '#c77a30', cord: '#e9ba67', bright: '#fff0bc' },
  ink: { light: '#e6e2d1', base: '#829291', mark: '#344e4b', cord: '#99b7ac', bright: '#e1e9d7' }
}

function waveGrain() {
  let seed = 9025
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  return Array.from({ length: 92 }, () => ({
    x: random() * WIDTH,
    y: 123 + random() * 445,
    width: 2 + random() * 33,
    phase: random() * TAU
  }))
}

const grains = waveGrain()
const ambientRings = [[82, 157, .5], [306, 182, .02], [212, 383, .88], [54, 326, .25], [349, 368, .45], [97, 454, .64]]
const knotAnchors = [.26, .50, .74]
const ordinaryFish = [
  { x: 211, y: 287, rx: 51, ry: 48, direction: 1, phase: .38, speed: .20, size: 1.23, color: 'vermilion' },
  { x: 253, y: 274, rx: 69, ry: 54, direction: 1, phase: 2.66, speed: .16, size: .88, color: 'gold' },
  { x: 152, y: 371, rx: 70, ry: 55, direction: -1, phase: 2.17, speed: .12, size: .70, color: 'ink' }
]

function verticalGradient(context, fromY, toY, stops) {
  const color = context.createLinearGradient(0, fromY, 0, toY)
  for (const [offset, value] of stops) color.addColorStop(offset, value)
  return color
}

function ellipse(context, x, y, rx, ry) {
  context.beginPath()
  context.ellipse(x, y, rx, ry, 0, 0, TAU)
}

function dab(context, x, y, rx, ry, color) {
  ellipse(context, x, y, rx, ry)
  context.fillStyle = color
  context.fill()
}

function paintRipple(context, x, y, fraction, maxRadius, opacity) {
  if (fraction < 0 || fraction >= 1) return

  const radius = 2 + maxRadius * fraction
  context.strokeStyle = 'rgba(225, 234, 193,' + (opacity * (1 - fraction)).toFixed(3) + ')'
  context.lineWidth = 1.15 - .45 * fraction
  ellipse(context, x, y, radius, radius * .49)
  context.stroke()
}

function paintPond(context, time) {
  context.fillStyle = verticalGradient(context, 0, HEIGHT, [
    [0, '#102824'], [.27, '#1b413a'], [.52, '#27554b'], [.79, '#20463d'], [1, ground]
  ])
  context.fillRect(0, 0, WIDTH, HEIGHT)

  const glow = context.createRadialGradient(286, 181, 6, 286, 181, 240)
  glow.addColorStop(0, '#d3df9e29')
  glow.addColorStop(.42, '#c2dd9716')
  glow.addColorStop(1, '#9db98200')
  context.fillStyle = glow
  context.fillRect(0, 0, WIDTH, HEIGHT)

  const reflections = [[366, 84, 280, 431], [339, 95, 313, 442], [389, 171, 295, 492], [140, 159, 100, 379]]
  context.fillStyle = '#b2cc8a0c'
  for (const [sx, sy, ex, ey] of reflections) {
    context.beginPath()
    context.moveTo(sx, sy)
    context.bezierCurveTo(sx - 35, sy + 96, ex + 70, ey - 95, ex, ey)
    context.quadraticCurveTo(ex + 40, ey - 114, sx - 7, sy + 70)
    context.closePath()
    context.fill()
  }

  for (const [index, grain] of grains.entries()) {
    const shimmer = (Math.sin(time * 1.1 + grain.phase) + 1) * .5
    const x = grain.x + Math.sin(time * .5 + grain.phase) * 8
    const y = grain.y
    context.strokeStyle = 'rgba(222,233,186,' + (shimmer * (index % 5 === 0 ? .21 : .10)).toFixed(3) + ')'
    context.lineWidth = .45 + (index % 3) * .16
    context.beginPath()
    context.moveTo(x, y)
    context.quadraticCurveTo(x + grain.width * .6, y - 1.8, x + grain.width, y)
    context.stroke()
  }
  for (const [x, y, offset] of ambientRings) {
    const progress = (time * .27 + offset) % 1
    paintRipple(context, x, y, progress, 24, .28)
    paintRipple(context, x, y, progress - .21, 27, .17)
  }
}

function paintPad(context, x, y, size, rotate, isLight) {
  context.save()
  context.translate(x, y)
  context.rotate(rotate)
  context.scale(size, size * .73)

  const fill = verticalGradient(context, -22, 22, isLight
    ? [[0, '#73936a'], [1, '#42695a']] : [[0, '#496e5c'], [1, '#284a40']])

  context.strokeStyle = '#152f279c'
  context.lineWidth = 2
  context.beginPath()
  context.moveTo(2, 4)
  context.bezierCurveTo(-27, 28, -41, -14, -12, -24)
  context.bezierCurveTo(25, -38, 56, -10, 27, 18)
  context.quadraticCurveTo(19, 24, 15, 23)
  context.lineTo(2, 4)
  context.fillStyle = fill
  context.fill()
  context.stroke()

  context.strokeStyle = isLight ? '#adc58e65' : '#82a27b4f'
  context.lineWidth = .9
  context.beginPath()
  for (const [targetX, targetY] of [[-17, -17], [1, -23], [21, -17], [31, -4], [31, 9], [-20, 4], [-12, 16]]) {
    context.moveTo(2, 4)
    context.quadraticCurveTo((targetX + 3) * .45, (targetY - 7) * .32, targetX, targetY)
  }
  context.stroke()
  context.restore()
}

function paintLotus(context, x, y, size) {
  context.save()
  context.translate(x, y)
  context.scale(size, size)
  context.strokeStyle = '#99b38699'
  context.lineWidth = .9
  context.beginPath()
  context.moveTo(1, 19)
  context.quadraticCurveTo(5, 13, 0, 2)
  context.stroke()

  const petals = [[-.88, '#b7837a'], [.77, '#c18e83'], [-.51, '#dfab9a'], [.46, '#d9a397'], [-.24, '#efc6ab'], [.20, '#f0cab3'], [.05, '#fbe1bd']]
  for (const [angle, color] of petals) {
    context.save()
    context.rotate(angle)
    context.fillStyle = color
    context.beginPath()
    context.moveTo(0, 4)
    context.bezierCurveTo(-9, 1, -10, -12, 0, -26)
    context.bezierCurveTo(6, -19, 10, -3, 0, 4)
    context.fill()
    context.restore()
  }
  context.restore()
}

function fishBody(context) {
  context.beginPath()
  context.moveTo(0, -35)
  context.bezierCurveTo(18, -34, 17, -13, 12, 4)
  context.bezierCurveTo(9, 18, 4, 27, 4, 35)
  context.quadraticCurveTo(0, 40, -4, 35)
  context.bezierCurveTo(-4, 24, -11, 12, -13, 1)
  context.bezierCurveTo(-18, -16, -17, -34, 0, -35)
  context.closePath()
}

function paintFin(context, side, motion, skin) {
  context.save()
  context.scale(side, 1)
  context.rotate(motion * .08)
  context.beginPath()
  context.moveTo(9, -12)
  context.bezierCurveTo(21, -11, 28, -3, 25, 13)
  context.quadraticCurveTo(12, 8, 8, 2)
  context.fillStyle = skin
  context.fill()
  context.strokeStyle = '#77594536'
  context.lineWidth = .6
  context.beginPath()
  context.moveTo(10, -5)
  context.quadraticCurveTo(21, -1, 23, 8)
  context.stroke()
  context.restore()
}

function paintFish(context, x, y, angle, size, time, color, alpha = 1, verticalStretch = 1) {
  const scheme = colorways[color] || colorways.vermilion
  const tail = Math.sin(time * 3.8) * 6
  context.save()
  context.translate(x, y + 5)
  context.globalAlpha = alpha * .35
  context.rotate(angle + Math.PI / 2)
  dab(context, -3, 5, size * 17, size * 44, '#0a241e')
  context.restore()

  context.save()
  context.globalAlpha = alpha
  context.translate(x, y)
  context.scale(1, verticalStretch)
  context.rotate(angle + Math.PI / 2)
  context.scale(size, size)

  paintFin(context, -1, tail, scheme.light + 'a8')
  paintFin(context, 1, tail, scheme.light + 'a8')
  context.fillStyle = verticalGradient(context, 27, 65, [[0, scheme.light], [1, scheme.light + '44']])
  context.beginPath()
  context.moveTo(-4, 29)
  context.quadraticCurveTo(tail - 12, 42, tail - 17, 62)
  context.quadraticCurveTo(tail - 4, 60, tail + 1, 50)
  context.quadraticCurveTo(tail + 10, 62, tail + 17, 60)
  context.quadraticCurveTo(tail + 12, 41, 4, 29)
  context.closePath()
  context.fill()
  context.strokeStyle = scheme.mark + '61'
  context.lineWidth = .9
  context.beginPath()
  context.moveTo(0, 34)
  context.quadraticCurveTo(tail, 41, tail + 1, 49)
  context.stroke()

  fishBody(context)
  const skin = context.createLinearGradient(-17, 0, 17, 0)
  skin.addColorStop(0, scheme.base)
  skin.addColorStop(.27, scheme.light)
  skin.addColorStop(.61, scheme.light)
  skin.addColorStop(1, scheme.base)
  context.fillStyle = skin
  context.fill()

  context.save()
  context.clip()
  context.fillStyle = scheme.mark
  context.beginPath()
  context.moveTo(-13, -34)
  context.bezierCurveTo(7, -43, 17, -18, 4, -16)
  context.bezierCurveTo(-2, -16, -2, -23, -10, -22)
  context.bezierCurveTo(-20, -20, -23, -29, -13, -34)
  context.moveTo(11, -10)
  context.bezierCurveTo(23, -12, 16, 15, 8, 11)
  context.bezierCurveTo(0, 8, 4, 4, 2, 1)
  context.bezierCurveTo(-1, -3, 5, -7, 11, -10)
  context.moveTo(-11, 12)
  context.bezierCurveTo(-1, 5, 7, 21, 1, 25)
  context.bezierCurveTo(-1, 27, -8, 24, -11, 28)
  context.closePath()
  context.fill()

  context.strokeStyle = '#805f451f'
  context.lineWidth = .7
  context.beginPath()
  for (let row = -12; row < 19; row += 5) {
    for (let col = -10; col <= 10; col += 5) {
      const xx = col + (row % 2) * 2
      context.moveTo(xx - 2.7, row)
      context.quadraticCurveTo(xx, row + 4, xx + 2.7, row)
    }
  }
  context.stroke()
  context.restore()

  context.strokeStyle = '#fff1c152'
  context.lineWidth = .95
  context.beginPath()
  context.moveTo(-1, -14)
  context.quadraticCurveTo(1, 5, 0, 20)
  context.stroke()
  dab(context, -9, -25, 1.55, 1.75, '#221e18')
  dab(context, 9, -25, 1.55, 1.75, '#221e18')
  dab(context, -9.25, -25.48, .55, .55, '#fff0bf')
  dab(context, 8.75, -25.48, .55, .55, '#fff0bf')
  context.strokeStyle = '#f8dcae99'
  context.lineWidth = .55
  context.beginPath()
  context.moveTo(-5, -33)
  context.quadraticCurveTo(-10, -37, -11, -36)
  context.moveTo(5, -33)
  context.quadraticCurveTo(10, -37, 11, -36)
  context.stroke()
  context.restore()
}

function paintReeds(context, x, y, side, time) {
  context.save()
  context.translate(x, y)
  context.scale(side, 1)
  context.strokeStyle = '#7391839c'
  context.lineWidth = 1.2
  context.beginPath()
  for (let i = 0; i < 8; i += 1) {
    const sway = Math.sin(time * 1.1 + i * .7) * 6
    context.moveTo(i * 4, 0)
    context.quadraticCurveTo(i * 6 - 6, -18 - i * 2, i * 11 - 24 + sway, -27 - i * 6)
  }
  context.stroke()
  context.restore()
}

function paintPondScene(context, time, color, release, verticalStretch) {
  paintPond(context, time)
  paintPad(context, 334, 153, 1.04, .4, true)
  paintPad(context, 379, 174, .8, -.42, false)
  paintPad(context, 365, 108, .65, .66, false)
  paintLotus(context, 334, 145, 1.12)
  paintPad(context, 39, 362, .72, -.44, false)
  paintPad(context, 21, 396, 1.11, .62, true)

  for (const fish of ordinaryFish) {
    const phase = time * fish.speed * fish.direction + fish.phase
    const x = fish.x + Math.cos(phase) * fish.rx
    const y = fish.y + Math.sin(phase) * fish.ry
    const angle = Math.atan2(Math.cos(phase) * fish.ry * fish.direction, -Math.sin(phase) * fish.rx * fish.direction)
    paintFish(context, x, y, angle, fish.size, time + fish.phase, fish.color, .89, verticalStretch)
  }
  if (release) {
    const age = Math.max(0, release.age)
    const x = Math.max(35, Math.min(WIDTH - 35, release.x * WIDTH))
    const y = Math.max(82, Math.min(HEIGHT - 32, release.y * HEIGHT))
    const direction = x < WIDTH / 2 ? 1 : -1
    const journey = Math.min(1, age * .30)
    const alpha = Math.min(1, .3 + age * 4, Math.max(0, (1 - journey) * 3))
    paintRipple(context, x, y, age / 2.6, 95, .68)
    paintRipple(context, x, y, (age - .22) / 2.3, 73, .49)
    paintRipple(context, x, y, (age - .52) / 2.0, 58, .30)
    if (alpha > 0) {
      paintFish(context, x + direction * (journey * 65 + Math.sin(age * 1.15) * 10),
        y - journey * 136, -Math.PI / 2 + direction * .42, 1.1 - journey * .3, time, color, alpha, verticalStretch)
    }
  }
  paintPad(context, 366, 439, 1.24, -.24, true)
  paintPad(context, 328, 470, 1.02, .65, false)
  paintPad(context, 24, 487, 1.4, -.36, false)
  paintPad(context, 67, 466, .72, .36, true)
  paintLotus(context, 352, 438, 1.12)
  paintReeds(context, 8, 497, 1, time)
  paintReeds(context, WIDTH - 8, 464, -1, time)
}

function drawBranch(context, time) {
  const beam = context.createLinearGradient(0, 90, 0, 242)
  beam.addColorStop(0, '#182e23')
  beam.addColorStop(1, '#485141')
  context.fillStyle = beam
  context.beginPath()
  context.moveTo(WIDTH, 138)
  context.bezierCurveTo(292, 171, 190, 179, 68, 235)
  context.quadraticCurveTo(27, 251, -7, 245)
  context.lineTo(-7, 255)
  context.quadraticCurveTo(31, 265, 86, 250)
  context.bezierCurveTo(192, 212, 304, 201, WIDTH, 167)
  context.closePath()
  context.fill()

  context.strokeStyle = '#62745f'
  context.lineWidth = 2
  context.beginPath()
  context.moveTo(290, 186)
  context.quadraticCurveTo(253, 169, 217, 137)
  context.moveTo(230, 199)
  context.quadraticCurveTo(194, 183, 157, 177)
  context.moveTo(106, 231)
  context.quadraticCurveTo(84, 226, 59, 203)
  context.stroke()

  const leaves = [[353, 149], [337, 144], [316, 156], [298, 166], [280, 162], [270, 177], [255, 166], [246, 154],
    [232, 149], [217, 139], [202, 146], [195, 180], [172, 177], [156, 168], [146, 173], [106, 216], [86, 220],
    [74, 208], [61, 205], [45, 202], [49, 217]]
  for (const [index, [x, y]] of leaves.entries()) {
    context.save()
    context.translate(x, y)
    context.rotate((index % 4 - 2) * .46 + Math.sin(time * .7 + index) * .09)
    context.fillStyle = index % 4 === 0 ? '#afbb767d' : '#637e5d'
    context.beginPath()
    context.moveTo(-12, 0)
    context.quadraticCurveTo(-4, -10, 13, -1)
    context.quadraticCurveTo(1, 8, -12, 0)
    context.fill()
    context.restore()
  }
}

function paintKnot(context, x, y, color, sway, alpha = 1) {
  const style = colorways[color] || colorways.vermilion
  context.save()
  context.globalAlpha = alpha
  context.translate(x, y)
  context.rotate(sway)
  context.strokeStyle = style.cord
  context.lineWidth = 1.65
  context.beginPath()
  context.moveTo(0, -28)
  context.quadraticCurveTo(-9, -31, -6, -41)
  context.quadraticCurveTo(1, -45, 6, -37)
  context.quadraticCurveTo(8, -31, 0, -28)
  context.stroke()

  for (const [stroke, width] of [[style.mark, 8.2], [style.cord, 5.5], [style.bright + '95', 1.0]]) {
    context.strokeStyle = stroke
    context.lineCap = 'round'
    context.lineJoin = 'round'
    context.lineWidth = width
    context.beginPath()
    context.moveTo(0, -27)
    context.bezierCurveTo(-25, -27, -26, -5, -11, -3)
    context.bezierCurveTo(6, -1, 25, -32, 24, -12)
    context.bezierCurveTo(23, 1, -10, 17, -10, 7)
    context.bezierCurveTo(-16, -5, 22, -10, 15, 5)
    context.quadraticCurveTo(10, 14, -1, 15)
    context.bezierCurveTo(-17, 15, 1, -8, 1, -15)
    context.quadraticCurveTo(1, -26, 0, -27)
    context.stroke()
  }
  context.strokeStyle = style.cord
  context.lineWidth = 1.6
  context.beginPath()
  context.moveTo(-3, 16)
  context.quadraticCurveTo(-10, 25, -8, 38)
  context.moveTo(3, 16)
  context.quadraticCurveTo(8, 28, 7, 42)
  context.stroke()

  for (let index = 0; index < 7; index += 1) {
    const dy = index % 3
    const dx = index - 3
    context.strokeStyle = index % 2 ? style.cord : style.bright + 'ad'
    context.lineWidth = .9
    context.beginPath()
    context.moveTo(-8, 37)
    context.lineTo(-8 + dx, 52 + dy)
    context.moveTo(7, 41)
    context.lineTo(7 + dx, 55 + dy)
    context.stroke()
  }
  context.restore()
}

function paintKnotsScene(context, time, color, release, placed) {
  context.fillStyle = verticalGradient(context, 0, HEIGHT, [
    [0, '#112821'], [.34, '#2e4c3d'], [.65, '#395644'], [1, ground]
  ])
  context.fillRect(0, 0, WIDTH, HEIGHT)
  const glow = context.createRadialGradient(285, 180, 8, 285, 180, 148)
  glow.addColorStop(0, '#fff0b63b')
  glow.addColorStop(1, '#f9e8a200')
  context.fillStyle = glow
  context.fillRect(0, 0, WIDTH, HEIGHT)
  dab(context, 301, 130, 45, 37, '#e4de9d39')

  for (const [y, shade, offset] of [[354, '#83977528', 13], [409, '#a5b3912c', 18], [451, '#81a2842b', -17]]) {
    context.fillStyle = shade
    context.beginPath()
    context.moveTo(0, y - 24)
    context.bezierCurveTo(132, y - 46, 215, y + offset, WIDTH, y - 7)
    context.lineTo(WIDTH, y + 32)
    context.bezierCurveTo(275, y + 58, 121, y + 6, 0, y + 25)
    context.closePath()
    context.fill()
  }

  drawBranch(context, time)
  const slots = new Map()
  for (const knot of placed) {
    if (Number.isFinite(knot.x)) {
      const anchor = knotAnchors.reduce((near, x) => Math.abs(x - knot.x) < Math.abs(near - knot.x) ? x : near)
      slots.set(anchor, knot)
    }
  }
  for (const [index, anchor] of knotAnchors.entries()) {
    const layoutX = anchor * WIDTH
    const branchY = [237, 214, 193][index]
    const sway = Math.sin(time * 1.5 + index) * 2.5
    const y = HEIGHT * .52
    context.strokeStyle = '#d6b78f9e'
    context.lineWidth = 1.25
    context.beginPath()
    context.moveTo(layoutX, branchY)
    context.quadraticCurveTo(layoutX - 2 + sway, y - 55, layoutX + sway, y - 29)
    context.stroke()

    context.strokeStyle = '#efd1a2c0'
    context.lineWidth = 1.1
    ellipse(context, layoutX + sway, y, 21, 22)
    context.stroke()
    dab(context, layoutX + sway, y, 2.75, 3.4, '#e5c18dce')

    const existing = slots.get(anchor)
    if (existing) paintKnot(context, layoutX + sway, y + 12, existing.color, sway * .018, .92)
  }
  if (release) {
    const age = Math.max(0, release.age)
    const opacity = Math.min(1, .35 + age * 2.5)
    const x = release.x * WIDTH
    const y = release.y * HEIGHT
    const sway = Math.sin(age * 5.4) * Math.max(0, .26 - age * .055)
    paintRipple(context, x, y + 14, age / 1.8, 52, .62)
    paintKnot(context, x, y + 12, color, sway, opacity)
  }
}

function paintCoinMotif(context, x, y, radius, angle, opacity) {
  context.save()
  context.globalAlpha = opacity
  context.translate(x, y)
  context.rotate(angle)
  context.strokeStyle = '#e3c080'
  context.lineWidth = 1.4
  ellipse(context, 0, 0, radius, radius * .78)
  context.stroke()
  ellipse(context, 0, 0, radius * .80, radius * .62)
  context.stroke()
  context.strokeRect(-radius * .24, -radius * .24, radius * .48, radius * .48)
  context.restore()
}

function paintYuanbao(context, x, y, size, glow, stretch) {
  context.save()
  context.translate(x, y)
  context.scale(size, size * stretch)
  if (glow > 0) {
    const light = context.createRadialGradient(0, 0, 7, 0, 0, 70)
    light.addColorStop(0, 'rgba(249, 211, 137,' + (.42 * glow).toFixed(3) + ')')
    light.addColorStop(1, '#fbd39100')
    context.fillStyle = light
    context.fillRect(-70, -70, 140, 140)
  }
  dab(context, 2, 22, 44, 8, '#101b1889')

  context.fillStyle = verticalGradient(context, -9, 27, [
    [0, '#ffe8a7'], [.37, '#d7aa60'], [.69, '#b77937'], [1, '#995d2c']
  ])
  context.beginPath()
  context.moveTo(-55, -14)
  context.quadraticCurveTo(-43, 4, -27, 3)
  context.quadraticCurveTo(0, 19, 27, 3)
  context.quadraticCurveTo(43, 3, 55, -14)
  context.bezierCurveTo(53, 5, 43, 11, 32, 16)
  context.bezierCurveTo(18, 29, -19, 29, -32, 16)
  context.bezierCurveTo(-45, 10, -53, 2, -55, -14)
  context.closePath()
  context.fill()

  context.fillStyle = verticalGradient(context, -24, 15, [
    [0, '#f6d688'], [.56, '#cf9c4e'], [1, '#a66b33']
  ])
  context.beginPath()
  context.moveTo(-55, -14)
  context.quadraticCurveTo(-48, -22, -34, -11)
  context.quadraticCurveTo(0, 9, 34, -11)
  context.quadraticCurveTo(48, -22, 55, -14)
  context.bezierCurveTo(44, 0, 20, 15, 0, 15)
  context.bezierCurveTo(-21, 15, -46, 0, -55, -14)
  context.closePath()
  context.fill()

  context.fillStyle = verticalGradient(context, -29, 15, [
    [0, '#fff0b3'], [.40, '#f4ce7f'], [.77, '#e4ad5d'], [1, '#b77b39']
  ])
  context.beginPath()
  context.moveTo(-26, 6)
  context.bezierCurveTo(-30, -3, -17, -28, -3, -30)
  context.bezierCurveTo(11, -35, 30, -11, 26, 6)
  context.bezierCurveTo(13, 15, -12, 17, -26, 6)
  context.closePath()
  context.fill()
  context.strokeStyle = '#fff3b2bb'
  context.lineWidth = 1
  context.beginPath()
  context.moveTo(-22, -5)
  context.quadraticCurveTo(-4, -41, 17, -13)
  context.moveTo(-49, -14)
  context.quadraticCurveTo(-27, 6, -19, 7)
  context.moveTo(49, -14)
  context.quadraticCurveTo(27, 5, 19, 7)
  context.stroke()
  context.restore()
}

function paintTreasureScene(context, time, color, release, held, verticalStretch) {
  context.fillStyle = verticalGradient(context, 0, HEIGHT, [
    [0, '#122920'], [.33, '#284638'], [.62, '#31493a'], [1, ground]
  ])
  context.fillRect(0, 0, WIDTH, HEIGHT)
  const cx = WIDTH / 2
  const cy = HEIGHT * .48
  const glow = context.createRadialGradient(cx, cy, 25, cx, cy, 227)
  const metalLight = { vermilion: '#ec906c', gold: '#f4da8b', ink: '#91a9b6' }[color] || '#f4da8b'
  glow.addColorStop(0, metalLight + '46')
  glow.addColorStop(1, metalLight + '00')
  context.fillStyle = glow
  context.fillRect(0, 0, WIDTH, HEIGHT)

  context.strokeStyle = '#9aaf883c'
  context.lineWidth = .9
  for (const [x, y, s] of [[54, 135, 1], [346, 176, -1], [65, 350, 1], [346, 433, -1]]) {
    context.save()
    context.translate(x, y)
    context.scale(s, 1)
    context.beginPath()
    context.moveTo(-80, 7)
    context.lineTo(35, 7)
    context.bezierCurveTo(54, 7, 54, -13, 43, -13)
    context.quadraticCurveTo(35, -13, 36, -6)
    context.lineTo(-45, -6)
    context.stroke()
    context.restore()
  }
  paintCoinMotif(context, 69, 258, 20, -.55, .3)
  paintCoinMotif(context, 318, 223, 16, .31, .37)
  paintCoinMotif(context, 328, 337, 11, .40, .22)
  paintCoinMotif(context, 56, 407, 11, -.32, .19)

  context.save()
  context.translate(cx, cy)
  context.scale(1, verticalStretch)
  dab(context, 2, 79, 128, 20, '#11272096')
  context.fillStyle = verticalGradient(context, -12, 72, [
    [0, '#d2ad69'], [.35, '#977341'], [.67, '#695b39'], [1, '#3b4f3d']
  ])
  context.beginPath()
  context.moveTo(-112, -4)
  context.bezierCurveTo(-102, 40, -77, 68, -29, 73)
  context.bezierCurveTo(-14, 76, 16, 76, 30, 73)
  context.bezierCurveTo(77, 68, 102, 40, 112, -4)
  context.closePath()
  context.fill()

  context.strokeStyle = '#ead18b5e'
  context.lineWidth = 1.35
  for (const y of [24, 32, 51, 59]) {
    context.beginPath()
    const width = 110 - y * .81
    context.moveTo(-width, y - 1)
    context.bezierCurveTo(-48, y + 15, 47, y + 15, width, y - 1)
    context.stroke()
  }
  dab(context, 0, 0, 113, 39, '#e4c581')
  dab(context, 0, -2, 105, 32, '#827249')
  dab(context, 0, -2, 96, 26, '#2c3d2d')
  context.strokeStyle = '#fff2b591'
  context.lineWidth = 1.7
  ellipse(context, 0, 0, 108, 34)
  context.stroke()
  for (let index = 0; index < 3; index += 1) {
    const pulse = (time * .48 + index * .32) % 1
    paintRipple(context, 0, -5, pulse, 60, .46)
  }
  context.restore()

  if (release) {
    const age = Math.max(0, release.age)
    const pulse = Math.min(1, age * 3.2)
    const x = cx + (release.x * WIDTH - cx) * (1 - pulse)
    const y = cy + (release.y * HEIGHT - cy) * (1 - pulse)
    paintRipple(context, cx, cy, age / 2.4, 133, .92)
    paintRipple(context, cx, cy, (age - .18) / 2.1, 105, .74)
    for (let index = 0; index < 8; index += 1) {
      const angle = index * TAU / 8 + .24
      const radius = 32 + Math.min(1, age) * 56
      const shimmer = Math.max(0, 1 - age * .48) * (index % 2 ? .68 : 1)
      dab(context, cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius * .72,
        1.2 + shimmer * 2, 1.8 + shimmer, 'rgba(255, 221, 143,' + shimmer.toFixed(3) + ')')
    }
    paintYuanbao(context, x, y - pulse * 8, .90 - pulse * .2, 1, verticalStretch)
  } else if (held) {
    paintYuanbao(context, held.x * WIDTH, held.y * HEIGHT, 1.03, .63, verticalStretch)
  } else {
    const y = HEIGHT * .74
    paintRipple(context, cx, y + 7, (time * .54) % 1, 67, .51)
    paintYuanbao(context, cx, y, 1, .12 + (Math.sin(time * 2) + 1) * .12, verticalStretch)
  }
}

function drawWishScene(context, { width, height, time = 0, mode = 'pond', color = 'vermilion', release = null, placed = [], held = null, quiet = false }) {
  if (!(width > 0 && height > 0)) return
  const motion = quiet ? 0 : time
  const verticalStretch = Math.max(.8, Math.min(1.45, width * HEIGHT / (height * WIDTH)))

  context.save()
  context.scale(width / WIDTH, height / HEIGHT)
  context.beginPath()
  context.rect(0, 0, WIDTH, HEIGHT)
  context.clip()
  if (mode === 'knots') paintKnotsScene(context, motion, color, release, placed)
  else if (mode === 'treasure') paintTreasureScene(context, motion, color, release, held, verticalStretch)
  else paintPondScene(context, motion, color, release, verticalStretch)

  context.fillStyle = verticalGradient(context, 421, HEIGHT, [[0, '#10272200'], [.50, '#10272270'], [1, ground]])
  context.fillRect(0, 421, WIDTH, HEIGHT - 421)
  context.restore()
}

module.exports = { drawWishScene }
