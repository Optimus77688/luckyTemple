const SCENE_WIDTH = 390
const SCENE_HEIGHT = 520

function makeRain() {
  let seed = 221
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }

  return Array.from({ length: 84 }, (_, index) => ({
    x: random() * 435,
    y: random() * 560,
    speed: 75 + random() * 150,
    length: 5 + random() * 12,
    layer: index % 3,
  }))
}

const rain = makeRain()
const poolRipples = [
  [32, 413, 0.2], [72, 441, 0.7], [106, 387, 0.4], [159, 462, 0.9],
  [204, 393, 0.2], [239, 427, 0.5], [274, 462, 0.8], [319, 405, 0.1],
  [350, 431, 0.3], [365, 479, 0.6],
]

function gradient(context, y1, y2, stops) {
  const result = context.createLinearGradient(0, y1, 0, y2)
  for (const [position, color] of stops) result.addColorStop(position, color)
  return result
}

function polygon(context, color, points) {
  context.fillStyle = color
  context.beginPath()
  context.moveTo(...points[0])
  for (const [x, y] of points.slice(1)) context.lineTo(x, y)
  context.closePath()
  context.fill()
}

function oval(context, x, y, radiusX, radiusY) {
  context.save()
  context.translate(x, y)
  context.scale(radiusX, radiusY)
  context.beginPath()
  context.arc(0, 0, 1, 0, Math.PI * 2)
  context.restore()
}

function paintSky(context) {
  context.fillStyle = gradient(context, 0, 375, [
    [0, '#1b323d'], [0.45, '#35545c'], [0.8, '#607a79'], [1, '#435f60'],
  ])
  context.fillRect(0, 0, SCENE_WIDTH, SCENE_HEIGHT)

  context.fillStyle = gradient(context, 129, 322, [
    [0, '#4e676c'], [0.7, '#647c7c'], [1, '#718784'],
  ])
  context.beginPath()
  context.moveTo(0, 211)
  context.bezierCurveTo(29, 215, 60, 184, 95, 183)
  context.bezierCurveTo(123, 183, 147, 161, 181, 163)
  context.bezierCurveTo(231, 167, 242, 193, 279, 177)
  context.bezierCurveTo(323, 155, 351, 131, 390, 150)
  context.lineTo(390, 344)
  context.lineTo(0, 344)
  context.fill()

  context.fillStyle = gradient(context, 192, 333, [
    [0, '#3c5a60'], [0.65, '#506c6b'], [1, '#65807a'],
  ])
  context.beginPath()
  context.moveTo(0, 247)
  context.bezierCurveTo(27, 238, 34, 215, 50, 216)
  context.bezierCurveTo(62, 212, 74, 233, 95, 229)
  context.bezierCurveTo(129, 224, 144, 204, 165, 194)
  context.bezierCurveTo(189, 184, 226, 223, 248, 213)
  context.bezierCurveTo(289, 192, 323, 240, 390, 213)
  context.lineTo(390, 348)
  context.lineTo(0, 348)
  context.fill()

  context.fillStyle = gradient(context, 248, 360, [
    [0, 'rgba(158, 181, 174, 0)'], [0.43, 'rgba(158, 181, 174, 0.20)'],
    [1, 'rgba(158, 181, 174, 0)'],
  ])
  context.fillRect(0, 248, SCENE_WIDTH, 112)

  polygon(context, '#37595a', [
    [0, 303], [18, 294], [36, 281], [58, 280], [73, 287], [94, 281],
    [116, 290], [138, 291], [157, 303], [181, 309], [233, 306], [285, 296],
    [319, 282], [364, 284], [390, 266], [390, 371], [0, 371],
  ])
  polygon(context, '#2a494b', [
    [0, 326], [28, 316], [50, 315], [64, 321], [97, 319], [121, 326],
    [166, 331], [230, 324], [291, 324], [341, 313], [390, 303], [390, 377], [0, 377],
  ])
}

function paintWater(context, time, lanternLit, rippleAge) {
  context.fillStyle = gradient(context, 329, 520, [
    [0, '#466665'], [0.27, '#355958'], [0.68, '#204141'], [1, '#112b2d'],
  ])
  context.beginPath()
  context.moveTo(0, 338)
  context.bezierCurveTo(92, 347, 132, 326, 219, 336)
  context.bezierCurveTo(286, 344, 330, 329, 390, 333)
  context.lineTo(390, 520)
  context.lineTo(0, 520)
  context.fill()

  context.strokeStyle = 'rgba(156, 184, 177, 0.22)'
  context.lineWidth = 0.8
  context.beginPath()
  context.moveTo(0, 348)
  context.bezierCurveTo(72, 357, 147, 336, 204, 347)
  context.moveTo(212, 352)
  context.bezierCurveTo(255, 360, 307, 346, 358, 345)
  context.moveTo(15, 372)
  context.bezierCurveTo(56, 375, 78, 366, 112, 370)
  context.moveTo(128, 377)
  context.bezierCurveTo(165, 377, 202, 369, 227, 372)
  context.stroke()

  if (lanternLit) {
    const reflection = context.createRadialGradient(253, 392, 0, 253, 392, 64)
    reflection.addColorStop(0, 'rgba(239, 157, 78, 0.23)')
    reflection.addColorStop(1, 'rgba(239, 157, 78, 0)')
    context.fillStyle = reflection
    context.fillRect(188, 335, 130, 124)

    context.lineWidth = 1.6
    for (let row = 0; row < 11; row += 1) {
      const y = 361 + row * 5.8
      const mid = 252 + Math.sin(time * 2.1 + row * 0.9) * (4 + row * 0.75)
      const span = 11 + Math.sin(time * 1.25 + row * 1.3) * 7
      context.strokeStyle = `rgba(239, 170, 95, ${0.36 - row * 0.021})`
      context.beginPath()
      context.moveTo(mid - span, y)
      context.lineTo(mid + span, y)
      context.stroke()
    }
  }

  context.lineWidth = 0.72
  for (const [x, y, offset] of poolRipples) {
    const phase = (time * 0.59 + offset) % 1
    context.strokeStyle = `rgba(175, 200, 192, ${0.23 * (1 - phase)})`
    oval(context, x, y, 1 + phase * 16, 0.6 + phase * 3.4)
    context.stroke()
  }

  if (rippleAge !== null && rippleAge >= 0 && rippleAge < 2.4) {
    const phase = rippleAge / 2.4
    context.lineWidth = 1.3
    context.strokeStyle = `rgba(255, 202, 133, ${0.51 * (1 - phase)})`
    oval(context, 253, 396, 3 + phase * 60, 1 + phase * 13)
    context.stroke()
  }
}

function paintPavilion(context) {
  // Back wall, opening and wet timber platform beneath the roof.
  polygon(context, '#273e40', [[182, 220], [390, 216], [390, 337], [181, 341]])
  polygon(context, '#435a53', [[194, 234], [346, 227], [346, 324], [194, 324]])
  polygon(context, '#253d3c', [[212, 236], [318, 232], [318, 325], [212, 322]])
  polygon(context, '#53635a', [[220, 242], [308, 239], [308, 315], [220, 317]])
  polygon(context, '#384e49', [[224, 247], [305, 244], [305, 310], [224, 313]])
  polygon(context, '#1c3538', [[327, 229], [390, 222], [390, 337], [327, 332]])
  polygon(context, '#304744', [[336, 238], [377, 233], [377, 314], [336, 315]])

  context.strokeStyle = '#304745'
  context.lineWidth = 1.1
  context.beginPath()
  for (let x = 231; x <= 303; x += 12) {
    context.moveTo(x, 245)
    context.lineTo(x, 313)
  }
  for (let y = 254; y <= 304; y += 12) {
    context.moveTo(223, y)
    context.lineTo(305, y - 3)
  }
  context.stroke()

  polygon(context, '#536965', [[176, 336], [322, 323], [390, 331], [390, 351], [185, 354], [163, 348]])
  polygon(context, '#354f4f', [[163, 348], [185, 354], [390, 351], [390, 357], [184, 361], [162, 355]])
  polygon(context, '#657674', [[297, 344], [370, 342], [382, 349], [307, 350]])
  polygon(context, '#415a58', [[307, 350], [382, 349], [382, 354], [307, 356]])
  polygon(context, '#506a67', [[305, 355], [384, 353], [390, 362], [312, 364]])
  polygon(context, '#324f50', [[312, 364], [390, 362], [390, 368], [312, 370]])

  for (const [x, top, base, width] of [[178, 218, 347, 8], [316, 215, 339, 8], [372, 214, 343, 11]]) {
    polygon(context, '#233c3d', [[x, top], [x + width, top - 1], [x + width, base], [x, base + 1]])
    polygon(context, '#4d5b54', [[x + 1, top], [x + 3, top], [x + 3, base], [x + 1, base]])
    polygon(context, '#5b6c66', [[x - 2, base - 3], [x + width + 2, base - 4], [x + width + 3, base + 3], [x - 2, base + 4]])
  }

  // Curved tile roof and ridge silhouette.
  context.fillStyle = '#203b42'
  context.beginPath()
  context.moveTo(141, 214)
  context.bezierCurveTo(159, 215, 189, 193, 212, 173)
  context.bezierCurveTo(222, 165, 229, 154, 232, 149)
  context.bezierCurveTo(262, 156, 314, 153, 372, 145)
  context.quadraticCurveTo(384, 143, 390, 136)
  context.lineTo(407, 209)
  context.bezierCurveTo(326, 228, 232, 240, 165, 231)
  context.quadraticCurveTo(150, 225, 141, 214)
  context.fill()

  context.fillStyle = gradient(context, 143, 222, [[0, '#567071'], [1, '#2e4b51']])
  context.beginPath()
  context.moveTo(147, 215)
  context.bezierCurveTo(185, 207, 223, 170, 236, 151)
  context.bezierCurveTo(284, 158, 358, 151, 391, 141)
  context.lineTo(405, 207)
  context.bezierCurveTo(326, 224, 218, 231, 163, 227)
  context.quadraticCurveTo(153, 224, 147, 215)
  context.fill()

  context.lineWidth = 1.15
  context.strokeStyle = 'rgba(146, 172, 168, 0.3)'
  context.beginPath()
  for (let x = 236; x <= 400; x += 13) {
    const endX = 163 + (x - 236) * 1.43
    context.moveTo(x, 155 - (x - 240) * 0.054)
    context.quadraticCurveTo(x - 18, 199, endX, 225 - (x - 259) * 0.08)
  }
  context.stroke()

  context.strokeStyle = '#6d8684'
  context.lineWidth = 1.65
  context.beginPath()
  context.moveTo(142, 214)
  context.bezierCurveTo(155, 237, 258, 234, 390, 211)
  context.moveTo(230, 149)
  context.bezierCurveTo(273, 155, 356, 151, 390, 140)
  context.stroke()
}

function paintLantern(context, time, lanternLit) {
  const sway = Math.cos(time * 1.1) * 1.4
  const x = 253 + sway
  if (lanternLit) {
    const glow = context.createRadialGradient(x, 254, 5, x, 254, 83)
    glow.addColorStop(0, 'rgba(255, 179, 94, 0.44)')
    glow.addColorStop(0.45, 'rgba(245, 163, 79, 0.14)')
    glow.addColorStop(1, 'rgba(245, 163, 79, 0)')
    context.fillStyle = glow
    context.fillRect(x - 84, 170, 168, 168)
  }

  context.strokeStyle = lanternLit ? '#d5a778' : '#7d867b'
  context.lineWidth = 1.35
  context.beginPath()
  context.moveTo(253, 231)
  context.quadraticCurveTo(252, 238, x, 242)
  context.moveTo(x, 269)
  context.quadraticCurveTo(x - sway, 273, x + sway, 278)
  context.stroke()

  const paper = gradient(context, 243, 268, lanternLit
    ? [[0, '#ffd194'], [0.55, '#eea65e'], [1, '#bf6740']]
    : [[0, '#909786'], [0.55, '#707d72'], [1, '#586a61']])
  polygon(context, paper, [[x - 10, 243], [x + 10, 243], [x + 15, 250], [x + 13, 263],
    [x + 8, 268], [x - 8, 268], [x - 13, 263], [x - 15, 250]])
  context.strokeStyle = lanternLit ? '#985633' : '#465951'
  context.lineWidth = 0.9
  context.beginPath()
  context.moveTo(x - 5, 244)
  context.bezierCurveTo(x - 8, 250, x - 8, 260, x - 5, 267)
  context.moveTo(x + 5, 244)
  context.bezierCurveTo(x + 8, 250, x + 8, 260, x + 5, 267)
  context.stroke()
  context.fillStyle = lanternLit ? '#785037' : '#40544c'
  context.fillRect(x - 10, 242, 20, 2)
  context.fillRect(x - 8, 267, 16, 3)
  context.fillStyle = lanternLit ? '#c1784f' : '#63766c'
  context.fillRect(x - 1 + sway, 278, 2, 5)
}

function paintReeds(context) {
  const stems = [
    [5, 405, 22, 324], [13, 407, 42, 344], [26, 421, 56, 353], [31, 422, 31, 362],
    [365, 452, 349, 397], [375, 447, 368, 389], [388, 443, 380, 374], [389, 451, 361, 416],
  ]
  context.strokeStyle = '#173a3b'
  context.lineWidth = 2
  context.beginPath()
  for (const [baseX, baseY, tipX, tipY] of stems) {
    context.moveTo(baseX, baseY)
    context.quadraticCurveTo(baseX - 5, tipY + 24, tipX, tipY)
  }
  context.stroke()

  for (const [baseX, baseY, tipX, tipY] of stems) {
    const side = baseX < SCENE_WIDTH / 2 ? 1 : -1
    for (let leaf = 1; leaf <= 3; leaf += 1) {
      const y = tipY + leaf * 12
      const x = tipX + (baseX - tipX) * leaf * 0.23
      const spread = side * (leaf % 2 ? 1 : -1) * (12 + leaf * 3)
      context.fillStyle = leaf === 2 ? '#355c56' : '#254b48'
      context.beginPath()
      context.moveTo(x, y)
      context.quadraticCurveTo(x + spread * 0.35, y - 10, x + spread, y - 13 + leaf)
      context.quadraticCurveTo(x + spread * 0.66, y - 3, x, y)
      context.fill()
    }
  }
}

function paintRain(context, time) {
  for (let layer = 0; layer < 3; layer += 1) {
    context.strokeStyle = `rgba(177, 201, 198, ${0.12 + layer * 0.055})`
    context.lineWidth = 0.55 + layer * 0.2
    context.beginPath()
    for (const drop of rain) {
      if (drop.layer !== layer) continue
      const y = (drop.y + time * drop.speed) % 560 - 20
      const x = (drop.x + y * 0.17) % 435 - 22
      context.moveTo(x, y)
      context.lineTo(x + drop.length * 0.17, y + drop.length)
    }
    context.stroke()
  }
}

function paintSteppingStones(context) {
  const stones = [
    [16, 448, 33], [51, 445, 34], [90, 442, 35], [129, 443, 32], [168, 447, 35],
    [209, 448, 35], [250, 445, 34], [291, 443, 35], [330, 447, 34], [369, 449, 38]
  ]
  for (const [x, y, w] of stones) {
    polygon(context, '#243e3f', [[x - w / 2, y], [x + w / 2, y], [x + w / 2 - 2, y + 7], [x - w / 2 + 2, y + 6]])
    polygon(context, '#54716e', [[x - w / 2, y], [x - w / 2 + 5, y - 6], [x + w / 2 - 5, y - 7], [x + w / 2, y], [x + w / 2 - 5, y + 3], [x - w / 2 + 3, y + 3]])
  }
}

function drawCourtyard(context, { width, height, time, lanternLit, rippleAge }) {
  context.save()
  context.scale(width / SCENE_WIDTH, height / SCENE_HEIGHT)
  context.beginPath()
  context.rect(0, 0, SCENE_WIDTH, SCENE_HEIGHT)
  context.clip()

  paintSky(context)
  paintWater(context, time, lanternLit, rippleAge)
  paintPavilion(context)
  paintLantern(context, time, lanternLit)
  paintSteppingStones(context)
  paintReeds(context)
  paintRain(context, time)

  context.fillStyle = gradient(context, 403, SCENE_HEIGHT, [
    [0, 'rgba(17, 43, 45, 0)'], [0.46, 'rgba(17, 43, 45, 0.5)'], [1, '#112b2d'],
  ])
  context.fillRect(0, 403, SCENE_WIDTH, 117)
  context.restore()
}

module.exports = { drawCourtyard }
