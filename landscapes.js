const WIDTH = 390
const HEIGHT = 520
const TAU = Math.PI * 2

function noise(index) {
  const value = Math.sin(index * 127.1 + 83.7) * 43758.5453
  return value - Math.floor(value)
}

function stops(gradient, colors) {
  for (let index = 0; index < colors.length; index += 1) {
    gradient.addColorStop(index / (colors.length - 1), colors[index])
  }
  return gradient
}

function vertical(context, top, bottom, colors) {
  return stops(context.createLinearGradient(0, top, 0, bottom), colors)
}

function glow(context, x, y, radius, colors) {
  return stops(context.createRadialGradient(x, y, 0, x, y, radius), colors)
}

function polygon(context, color, points) {
  context.fillStyle = color
  context.beginPath()
  context.moveTo(points[0][0], points[0][1])
  for (let index = 1; index < points.length; index += 1) {
    context.lineTo(points[index][0], points[index][1])
  }
  context.closePath()
  context.fill()
}

function oval(context, x, y, rx, ry) {
  context.save()
  context.translate(x, y)
  context.scale(rx, ry)
  context.beginPath()
  context.arc(0, 0, 1, 0, TAU)
  context.restore()
}

function hills(context, profile, color, roughness) {
  const points = [[0, profile[0]]]
  for (let index = 1; index < profile.length; index += 1) {
    const previousX = (index - 1) * WIDTH / (profile.length - 1)
    const currentX = index * WIDTH / (profile.length - 1)
    const averageY = (profile[index - 1] + profile[index]) / 2
    points.push([(previousX + currentX) / 2, averageY + (noise(index) - 0.5) * roughness])
    points.push([currentX, profile[index]])
  }
  points.push([WIDTH, HEIGHT], [0, HEIGHT])
  polygon(context, color, points)
}

function mist(context, y, height, opacity, time) {
  for (let index = 0; index < 3; index += 1) {
    const x = (index - 0.1) * WIDTH / 2 + Math.sin(time * 0.13 + index) * 13
    const bandY = y + index * height * 0.55
    context.save()
    context.translate(x, bandY)
    context.scale(190, height)
    context.fillStyle = glow(context, 0, 0, 1, [
      `rgba(230,231,201,${opacity})`, `rgba(230,231,201,${opacity * 0.48})`, 'rgba(230,231,201,0)'
    ])
    context.fillRect(-1, -1, 2, 2)
    context.restore()
  }
}

function stone(context, x, y, size, seed, face, shadow) {
  const left = size * (0.70 + noise(seed) * 0.30)
  const right = size * (0.70 + noise(seed + 1) * 0.36)
  const shape = [[x - left, y], [x - left * 0.67, y - size * 0.24],
    [x + right * 0.40, y - size * 0.31], [x + right, y - size * 0.02]]
  polygon(context, shadow, [...shape, [x + right * 0.65, y + size * 0.24],
    [x - left * 0.69, y + size * 0.30]])
  polygon(context, face, [...shape, [x + right * 0.47, y + size * 0.15],
    [x - left * 0.64, y + size * 0.17]])
}

function footpath(context, palette) {
  const surface = vertical(context, 405, HEIGHT, [palette.path, palette.shade])
  context.fillStyle = surface
  context.beginPath()
  context.moveTo(0, 427)
  context.bezierCurveTo(95, 403, 262, 430, 390, 406)
  context.lineTo(390, 471)
  context.bezierCurveTo(254, 499, 98, 468, 0, 485)
  context.closePath()
  context.fill()

  for (let index = 0; index < 12; index += 1) {
    const x = 15 + index * 33 + noise(index + 40) * 12
    const y = 421 + noise(index + 14) * 48
    stone(context, x, y, 3 + noise(index + 5) * 9, index, palette.stone, palette.shadow)
  }
}

const bamboo = Array.from({ length: 21 }, (_, index) => ({
  x: index < 12 ? index * 12 - 24 : 292 + (index - 12) * 14,
  y: 383 + noise(index + 45) * 40,
  height: 145 + noise(index + 73) * 239,
  weight: 2.5 + noise(index + 68) * 4,
  bend: (noise(index + 90) - 0.5) * 40,
  shade: index % 3
}))

function paintBamboo(context, stem, index, time) {
  const colors = ['#2b5350', '#224541', '#44705e']
  const leafColors = ['#3e695b', '#294f49', '#507b65']
  const { x, y, height, weight, bend, shade } = stem
  const sway = bend + Math.sin(time * 1.15 + index * 0.38) * (height / 54)
  context.strokeStyle = colors[shade]
  context.lineWidth = weight
  context.lineCap = 'round'
  context.beginPath()
  context.moveTo(x, y)
  context.quadraticCurveTo(x + sway * 0.15, y - height * 0.51, x + sway, y - height)
  context.stroke()

  context.strokeStyle = '#8aa477'
  context.globalAlpha = 0.38
  context.lineWidth = 0.9
  context.beginPath()
  for (let along = 0.12; along < 1; along += 0.14) {
    const jointX = x + sway * (0.30 * along + 0.70 * along * along)
    const jointY = y - height * along
    context.moveTo(jointX - weight * 0.46, jointY)
    context.lineTo(jointX + weight * 0.46, jointY)
  }
  context.stroke()
  context.globalAlpha = 1

  for (let cluster = 0; cluster < 3; cluster += 1) {
    const along = 0.49 + cluster * 0.16
    const side = (index + cluster) % 2 === 0 ? 1 : -1
    const branchX = x + sway * (0.30 * along + 0.70 * along * along)
    const branchY = y - height * along
    for (let leaf = 0; leaf < 3; leaf += 1) {
      const tipX = branchX + side * (12 + leaf * 7)
      const tipY = branchY - 16 + leaf * 5 + Math.sin(time * 1.4 + leaf + index) * 2
      context.fillStyle = leafColors[shade]
      context.beginPath()
      context.moveTo(branchX, branchY)
      context.quadraticCurveTo((branchX + tipX) / 2, tipY - 8, tipX, tipY)
      context.quadraticCurveTo(tipX - side * 8, tipY + 5, branchX, branchY)
      context.fill()
    }
  }
}

function windmill(context, time) {
  const x = 256
  const y = 309
  stone(context, x, 405, 33, 5, '#648072', '#2c4944')
  context.strokeStyle = '#baa67f'
  context.lineWidth = 4
  context.beginPath()
  context.moveTo(x - 3, 403)
  context.lineTo(x, y)
  context.stroke()

  context.fillStyle = glow(context, x, y, 44, ['rgba(245,207,139,0.18)', 'rgba(245,207,139,0)'])
  context.fillRect(x - 44, y - 44, 88, 88)
  context.save()
  context.translate(x, y)
  context.rotate(time * 0.85 + Math.sin(time * 0.75) * 0.21)
  for (const color of ['#f9c68b', '#b3c49b', '#f0ad79', '#cdd6ab']) {
    polygon(context, color, [[0, 0], [1, -25], [26, -23], [12, -7]])
    polygon(context, '#f3daac', [[0, 0], [1, -25], [7, -12], [12, -7]])
    context.rotate(Math.PI / 2)
  }
  context.restore()
  context.fillStyle = '#f7ead1'
  oval(context, x, y, 3.7, 3.7)
  context.fill()
}

function grove(context, time) {
  context.fillStyle = vertical(context, 0, 392, ['#173139', '#41665c', '#809682'])
  context.fillRect(0, 0, WIDTH, HEIGHT)
  hills(context, [220, 204, 223, 178, 203, 245, 217, 224], '#607f72', 14)
  hills(context, [269, 250, 230, 252, 234, 266, 241, 236], '#4d7162', 20)
  hills(context, [304, 286, 301, 291, 322, 317, 288, 300], '#3f6357', 21)
  mist(context, 262, 24, 0.17, time)
  bamboo.forEach((stem, index) => paintBamboo(context, stem, index, time))
  context.fillStyle = vertical(context, 390, HEIGHT, ['#365b50', '#1e413d'])
  context.beginPath()
  context.moveTo(0, 420)
  context.bezierCurveTo(90, 398, 262, 423, 390, 393)
  context.lineTo(390, HEIGHT)
  context.lineTo(0, HEIGHT)
  context.fill()
  footpath(context, { path: '#778778', shade: '#556962', stone: '#8c9989', shadow: '#416057' })
  reeds(context, 140, 414, 56, time, 37)
  reeds(context, 351, 410, 40, time, 22)
  windmill(context, time)
}

function reeds(context, x, y, span, time, seed) {
  context.strokeStyle = '#486b5f'
  context.lineWidth = 1.4
  context.beginPath()
  for (let index = 0; index < 7; index += 1) {
    const baseX = x + (noise(seed + index) - 0.5) * span
    const tilt = (noise(seed + index * 2) - 0.5) * 31 + Math.sin(time * 1.1 + index * 0.3) * 2
    const height = 10 + noise(seed + index * 3) * 35
    context.moveTo(baseX, y)
    context.quadraticCurveTo(baseX - tilt * 0.2, y - height * 0.55, baseX + tilt, y - height)
  }
  context.stroke()
}

function stream(context, time) {
  context.fillStyle = vertical(context, 0, 397, ['#193746', '#496f77', '#a1b3a5'])
  context.fillRect(0, 0, WIDTH, HEIGHT)
  hills(context, [236, 226, 186, 220, 229, 259, 216, 193], '#658388', 19)
  hills(context, [289, 250, 232, 277, 260, 283, 251, 224], '#4e7375', 24)
  hills(context, [319, 292, 302, 313, 288, 273, 294, 251], '#416d67', 27)
  mist(context, 248, 22, 0.18, time)

  context.fillStyle = vertical(context, 292, 437, ['#6c9b95', '#497f80', '#2c5d62'])
  context.beginPath()
  context.moveTo(0, 317)
  context.bezierCurveTo(141, 285, 208, 355, 390, 301)
  context.lineTo(390, 452)
  context.lineTo(0, 467)
  context.closePath()
  context.fill()

  const glints = ['#c1d1b4', '#a2c4b7', '#c7d6ca']
  context.lineWidth = 0.9
  context.lineCap = 'round'
  for (let index = 0; index < 25; index += 1) {
    const x = (noise(index + 15) * 470 + time * (9 + index % 6)) % 470 - 42
    const y = 328 + noise(index + 53) * 92 + Math.sin(time * 0.9 + index)
    const length = 8 + noise(index + 73) * 35
    context.strokeStyle = glints[index % glints.length]
    context.globalAlpha = 0.09 + noise(index + 13) * 0.19
    context.beginPath()
    context.moveTo(x, y)
    context.quadraticCurveTo(x + length * 0.6, y - 2, x + length, y - 1)
    context.stroke()
  }
  context.globalAlpha = 1

  for (let index = 0; index < 7; index += 1) {
    const y = 371 + Math.sin(index * 0.74) * 13
    const x = 70 + index * 40
    oval(context, x + 1, y + 6, 17 + index * 0.43, 4)
    context.strokeStyle = 'rgba(204,226,211,0.33)'
    context.stroke()
    stone(context, x, y, 12 + index * 0.7, index, '#80948b', '#375a56')
  }
  reeds(context, 33, 377, 57, time, 27)
  reeds(context, 366, 388, 68, time, 31)
  reeds(context, 67, 406, 24, time, 38)
  footpath(context, { path: '#6e827b', shade: '#415e61', stone: '#8a9b8c', shadow: '#366064' })
}

function ridge(context, time) {
  context.fillStyle = vertical(context, 0, 431, ['#202a47', '#595873', '#b18680', '#8b887e'])
  context.fillRect(0, 0, WIDTH, HEIGHT)
  const moonX = 269
  const moonY = 163
  context.fillStyle = glow(context, moonX, moonY, 71, ['rgba(251,209,151,0.22)', 'rgba(251,209,151,0)'])
  context.fillRect(moonX - 71, moonY - 71, 142, 142)
  context.fillStyle = '#ffe4b0'
  oval(context, moonX, moonY, 17, 17)
  context.fill()
  context.fillStyle = 'rgba(181,137,109,0.21)'
  oval(context, moonX - 5, moonY + 5, 7, 4)
  context.fill()
  oval(context, moonX + 5, moonY - 6, 3, 5)
  context.fill()

  context.fillStyle = '#e6dfc9'
  for (let index = 0; index < 25; index += 1) {
    const x = 11 + noise(index + 112) * 360
    const y = 12 + noise(index + 72) * 207
    if (x < 186 && y < 135) continue
    context.globalAlpha = 0.22 + (Math.sin(time * 1.1 + index * 2.1) + 1) * 0.28
    const size = 0.9 + noise(index + 100) * 1.15
    context.fillRect(x, y, size, size)
  }
  context.globalAlpha = 1

  hills(context, [306, 273, 289, 254, 301, 283, 244, 275, 300], '#777181', 28)
  hills(context, [336, 303, 333, 298, 333, 317, 294, 322, 345], '#5e6576', 25)
  mist(context, 287, 25, 0.23, time)
  hills(context, [363, 347, 357, 374, 368, 352, 363, 333, 339], '#475a66', 17)
  hills(context, [420, 401, 387, 409, 398, 408, 389, 399, 392], '#384e55', 12)
  footpath(context, { path: '#737c7f', shade: '#3b5058', stone: '#929794', shadow: '#455b60' })

  stone(context, 260, 406, 34, 12, '#8a9090', '#4d6164')
  stone(context, 263, 393, 24, 22, '#858c90', '#55676b')
  stone(context, 261, 383, 16, 1, '#9d9c93', '#566b70')
  stone(context, 263, 375, 8, 31, '#bbb49e', '#66777a')
  reeds(context, 34, 404, 61, time, 50)
  reeds(context, 345, 394, 44, time, 22)
}

const painters = { grove, stream, ridge }

function drawLandscape(context, { id, width, height, time }) {
  const paint = painters[id]
  if (!paint) return

  context.save()
  context.scale(width / WIDTH, height / HEIGHT)
  context.beginPath()
  context.rect(0, 0, WIDTH, HEIGHT)
  context.clip()
  paint(context, time)

  context.fillStyle = vertical(context, 438, HEIGHT, ['rgba(17,43,45,0)', 'rgba(17,43,45,0.42)', '#112b2d'])
  context.fillRect(0, 438, WIDTH, HEIGHT - 438)
  context.restore()
}

module.exports = { drawLandscape }
