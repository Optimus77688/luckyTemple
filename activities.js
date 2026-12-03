const width = 360
const height = 410
const turn = Math.PI * 2
const skipTime = 0.28
const bowlY = 190

function clamp(value, min = 0, max = 1) {
  return Math.max(min, Math.min(max, value))
}

function createActivity(id) {
  const mode = modes[id]
  if (!mode) throw new RangeError('Unknown activity: ' + id)

  return {
    id,
    done: false,
    hint: mode.hint,
    time: 0,
    start: null,
    previous: null,
    ...mode.initial()
  }
}

function updateActivity(activity, dt) {
  activity.time += dt
  modes[activity.id].update?.(activity, dt)
}

function inputActivity(activity, { type, x, y }) {
  if (type === 'cancel') {
    activity.start = null
    activity.previous = null
    return
  }

  const point = { x: clamp(x), y: clamp(y) }
  if (type === 'start') {
    activity.start = point
    activity.previous = point
    return
  }
  if (!activity.start) return

  const mode = modes[activity.id]
  mode.move?.(activity, point)
  if (type === 'end') {
    mode.release?.(activity, point)
    activity.start = null
    activity.previous = null
  } else {
    activity.previous = point
  }
}

function drawActivity(context, activity, box, time) {
  context.save()
  context.translate(box.x, box.y)
  context.scale(box.width / width, box.height / height)
  roundedPath(context)
  context.clip()
  modes[activity.id].draw(context, activity, time)
  context.restore()
}

function drawGradient(context, top, bottom, x = 0, y = 0, w = width, h = height) {
  const fill = context.createLinearGradient(x, y, x, y + h)
  fill.addColorStop(0, top)
  fill.addColorStop(1, bottom)
  context.fillStyle = fill
  context.fillRect(x, y, w, h)
}

function roundedPath(context) {
  const radius = 18
  context.beginPath()
  context.moveTo(radius, 0)
  context.arcTo(width, 0, width, height, radius)
  context.arcTo(width, height, 0, height, radius)
  context.arcTo(0, height, 0, 0, radius)
  context.arcTo(0, 0, width, 0, radius)
  context.closePath()
}

function oval(context, x, y, rx, ry) {
  context.save()
  context.translate(x, y)
  context.scale(rx, ry)
  context.beginPath()
  context.arc(0, 0, 1, 0, turn)
  context.restore()
}

function drawOval(context, x, y, rx, ry, color) {
  oval(context, x, y, rx, ry)
  context.fillStyle = color
  context.fill()
}

function paintRipple(context, x, y, age, duration, spread, color) {
  if (age < 0 || age >= duration) return

  const fraction = age / duration
  const radius = 3 + fraction * spread
  context.save()
  context.globalAlpha *= (1 - fraction) * 0.7
  context.strokeStyle = color
  context.lineWidth = 1.2
  oval(context, x, y, radius, radius * 0.37)
  context.stroke()
  context.restore()
}

function spinWheel(activity, point) {
  const { x, y } = point
  const previous = activity.previous
  const stroke = Math.hypot(x - previous.x, y - previous.y)
  if (stroke < 0.002) return

  const centerY = 192 / height
  const previousAngle = Math.atan2(previous.y - centerY, previous.x - 0.5)
  const nextAngle = Math.atan2(y - centerY, x - 0.5)
  const turnDistance = ((nextAngle - previousAngle + Math.PI * 3) % turn) - Math.PI
  const direction = Math.sign(turnDistance || x - previous.x || previous.y - y)
  const impulse = direction * Math.min(12, 1.3 + stroke * 34)

  activity.angle += direction * stroke * 4
  activity.velocity = clamp(activity.velocity * 0.5 + impulse, -13, 13)
  activity.distance += stroke
  if (activity.distance >= 0.43) {
    activity.done = true
    activity.hint = '风车会慢慢停下，轻划可以再转起来'
  } else {
    activity.hint = '继续划动，让风车转起来'
  }
}

function updateWheel(activity, dt) {
  activity.angle += activity.velocity * dt
  activity.velocity *= Math.exp(-dt * 1.25)
}

function paintWheel(context, activity, time) {
  drawGradient(context, '#304c47', '#132f32')
  for (const [base, lean, alpha, stemWidth] of [
    [23, 29, .26, 6], [64, -3, .22, 4], [91, -28, .12, 4],
    [304, 5, .13, 5], [335, 16, .24, 7], [351, -21, .36, 4]
  ]) {
    const sway = Math.sin(time * 0.9 + base) * 5
    context.strokeStyle = 'rgba(147, 181, 147,' + alpha + ')'
    context.lineWidth = stemWidth
    context.beginPath()
    context.moveTo(base, height)
    context.quadraticCurveTo(base + lean * 0.35, 170, base + lean + sway, -30)
    context.stroke()

    context.lineWidth = 1
    for (let node = 1; node <= 6; node += 1) {
      const x = base + (lean + sway) * node / 7
      const y = height - node * 57
      context.beginPath()
      context.moveTo(x - 3.5, y + 1)
      context.lineTo(x + 3.5, y - 1)
      context.moveTo(x, y)
      context.quadraticCurveTo(x - 13, y - 11, x - 29, y - 11 - node % 2 * 4)
      context.moveTo(x, y)
      context.quadraticCurveTo(x + 13, y - 8, x + 24, y - 16)
      context.stroke()
    }
  }

  context.lineCap = 'round'
  context.lineWidth = 1
  for (let line = 0; line < 5; line += 1) {
    const drift = (time * (13 + Math.abs(activity.velocity) * 2) + line * 86) % 440 - 50
    const y = 104 + (line * 59) % 182
    context.strokeStyle = 'rgba(213, 225, 188, 0.23)'
    context.beginPath()
    context.moveTo(drift - 23, y + 6)
    context.quadraticCurveTo(drift, y - 3, drift + 21, y)
    context.stroke()
  }

  drawOval(context, 180, 364, 44, 8, '#173833')
  context.strokeStyle = '#a99162'
  context.lineWidth = 4
  context.beginPath()
  context.moveTo(180, 192)
  context.lineTo(180, 363)
  context.stroke()

  context.save()
  context.translate(180, 192)
  context.rotate(activity.angle - 0.18)
  const bladeColors = [
    ['#f1d6a1', '#cd9c62'], ['#c3d7b5', '#83ad97'],
    ['#e3ad8e', '#bc7965'], ['#efe2c0', '#c6b18a']
  ]
  for (const [light, shade] of bladeColors) {
    context.fillStyle = light
    context.beginPath()
    context.moveTo(0, 0)
    context.quadraticCurveTo(8, -39, 11, -89)
    context.quadraticCurveTo(51, -92, 85, -56)
    context.quadraticCurveTo(48, -22, 0, 0)
    context.fill()

    context.fillStyle = shade
    context.beginPath()
    context.moveTo(0, 0)
    context.quadraticCurveTo(44, -20, 85, -56)
    context.quadraticCurveTo(52, -54, 29, -42)
    context.quadraticCurveTo(13, -19, 0, 0)
    context.fill()
    context.rotate(Math.PI / 2)
  }
  drawOval(context, 0, 0, 9, 9, '#646347')
  drawOval(context, 0, -1, 4.5, 4.5, '#f6dda0')
  context.restore()
}

function launchStone(activity, point) {
  const { start } = activity
  const rise = start.y - point.y
  if (start.y < 0.47 || rise < 0.12) return

  activity.flight = {
    at: activity.time,
    x: 48 + start.x * 264,
    dx: clamp((point.x - start.x) * width * 0.65, -104, 104),
    skips: Math.min(5, 2 + Math.floor(rise * 5))
  }
  activity.hint = '石子正掠过水面'
}

function updateStone(activity) {
  const flight = activity.flight
  if (!flight) return

  const age = activity.time - flight.at
  if (age >= skipTime) activity.done = true
  if (age >= flight.skips * skipTime) activity.hint = '水波散开了，可以再划一次'
  if (age >= flight.skips * skipTime + 0.9) activity.flight = null
}

function stonePoint(flight, bounce) {
  const fraction = bounce / flight.skips
  return {
    x: clamp(flight.x + flight.dx * fraction, 22, width - 22),
    y: 328 - fraction * (42 + flight.skips * 26)
  }
}

function paintStone(context, activity, time) {
  drawGradient(context, '#2c4a52', '#16343a')
  context.fillStyle = '#6e9b91'
  context.beginPath()
  context.moveTo(0, 105)
  context.quadraticCurveTo(97, 41, 173, 92)
  context.quadraticCurveTo(241, 50, 360, 82)
  context.lineTo(360, 148)
  context.lineTo(0, 148)
  context.fill()
  context.fillStyle = '#456d65'
  context.beginPath()
  context.moveTo(0, 135)
  context.quadraticCurveTo(95, 92, 151, 115)
  context.quadraticCurveTo(235, 149, 360, 97)
  context.lineTo(360, 161)
  context.lineTo(0, 161)
  context.fill()

  drawGradient(context, '#57827c', '#15393f', 0, 145, width, 265)
  for (let row = 0; row < 15; row += 1) {
    const x = (Math.sin(row * 6.32) * 140 + time * (4 + row / 4)) % 350 + 150
    const y = 157 + row * 15
    context.strokeStyle = row % 3 === 0 ? 'rgba(243, 220, 167, .24)' : 'rgba(157, 191, 175, .22)'
    context.lineWidth = row % 3 === 0 ? 1.4 : 0.8
    context.beginPath()
    context.moveTo(x - 89, y)
    context.quadraticCurveTo(x - 47, y - 1.5, x + 1, y)
    context.moveTo(x + 21, y)
    context.lineTo(x + 63, y)
    context.stroke()
  }

  for (const [x, y, radius, color] of [
    [7, 389, 75, '#284148'], [44, 391, 34, '#426168'], [14, 425, 55, '#203439'],
    [303, 415, 43, '#233f43'], [354, 386, 46, '#406166']
  ]) {
    drawOval(context, x, y, radius, radius * 0.27, color)
  }
  drawOval(context, 174, 374, 19, 7, '#6b9690')
  drawOval(context, 198, 382, 12, 4, '#587e76')

  const flight = activity.flight
  if (!flight) return

  const age = activity.time - flight.at
  const sailed = Math.floor(age / skipTime)
  for (let bounce = 1; bounce <= Math.min(sailed, flight.skips); bounce += 1) {
    const position = stonePoint(flight, bounce)
    paintRipple(context, position.x, position.y, age - bounce * skipTime, 0.9, 42, '#efe5c1')
    paintRipple(context, position.x, position.y, age - bounce * skipTime - 0.11, 0.62, 29, '#f7e8bd')
  }
  if (sailed >= flight.skips) return

  const t = (age / skipTime) % 1
  const start = stonePoint(flight, sailed)
  const end = stonePoint(flight, sailed + 1)
  const x = start.x + (end.x - start.x) * t
  const y = start.y + (end.y - start.y) * t - Math.sin(t * Math.PI) * (29 - sailed * 4)
  drawOval(context, x, y, Math.max(3, 8 - sailed * 0.9), 2.7, '#fff0ca')
}

function tapBowl(activity, point) {
  const { start } = activity
  const x = point.x * width
  const y = point.y * height
  if (Math.hypot(start.x - point.x, start.y - point.y) > 0.09) return
  if (Math.hypot((x - 180) / 114, (y - bowlY) / 61) > 1) return

  activity.taps = Math.min(3, activity.taps + 1)
  activity.waves.push({ x, y, time: activity.time })
  if (activity.taps === 3) {
    activity.done = true
    activity.hint = '三道水纹已相遇，还可以继续轻点'
  } else {
    activity.hint = '已落下 ' + activity.taps + ' 滴，跟着亮光轻点水面'
  }
}

function updateBowl(activity) {
  activity.waves = activity.waves.filter((wave) => activity.time - wave.time < 1.65)
}

function paintBowl(context, activity, time) {
  drawGradient(context, '#443d34', '#172f2f')
  for (let band = 0; band < 5; band += 1) {
    const y = 252 + band * 36
    context.strokeStyle = 'rgba(175, 145, 101, .18)'
    context.lineWidth = 1.4
    context.beginPath()
    context.moveTo(0, y)
    context.quadraticCurveTo(120, y - 7 - band, width, y + 2)
    context.stroke()
  }
  drawOval(context, 180, 260, 125, 16, 'rgba(16, 29, 27, .64)')
  context.fillStyle = '#91674b'
  context.beginPath()
  context.moveTo(59, bowlY - 4)
  context.bezierCurveTo(69, 236, 104, 267, 180, 270)
  context.bezierCurveTo(256, 267, 291, 236, 301, bowlY - 4)
  context.closePath()
  context.fill()
  drawOval(context, 180, bowlY, 123, 56, '#d4a77d')
  drawOval(context, 180, bowlY + 1, 115, 48, '#334e4c')
  drawOval(context, 180, bowlY + 8, 108, 37, '#3f6762')

  const cue = Math.pow((Math.cos(activity.time * 5.05) + 1) / 2, 3)
  const lime = 0.23 + cue * (activity.done ? 0.13 : 0.59)
  context.lineWidth = 2
  context.strokeStyle = 'rgba(255, 230, 180,' + lime + ')'
  oval(context, 180, bowlY, 119, 51)
  context.stroke()

  context.save()
  oval(context, 180, bowlY + 3, 109, 43)
  context.clip()
  paintRipple(context, 171, 183, 0.5 + time % 1.22, 1.65, 46, '#b5d9c9')
  for (const wave of activity.waves) {
    const age = activity.time - wave.time
    paintRipple(context, wave.x, wave.y, age, 1.65, 84, '#ffedba')
    paintRipple(context, wave.x, wave.y, age - 0.14, 1.21, 63, '#deefe0')
  }
  context.restore()

  for (let dot = 0; dot < 3; dot += 1) {
    const lit = dot < activity.taps
    drawOval(context, 158 + dot * 22, 312, 4, 4, lit ? '#edcc9f' : '#63736b')
  }
}

const modes = {
  grove: {
    hint: '在风车上划动，风车会随手势转动',
    initial: () => ({ angle: 0, velocity: 0, distance: 0 }),
    move: spinWheel,
    update: updateWheel,
    draw: paintWheel
  },
  stream: {
    hint: '从近岸向上划，送出一颗石子',
    initial: () => ({ flight: null }),
    release: launchStone,
    update: updateStone,
    draw: paintStone
  },
  courtyard: {
    hint: '跟着碗沿的亮光，轻点水面三次',
    initial: () => ({ taps: 0, waves: [] }),
    release: tapBowl,
    update: updateBowl,
    draw: paintBowl
  }
}

module.exports = { createActivity, updateActivity, inputActivity, drawActivity }
