const { drawCourtyard } = require('./courtyard')
const { drawLandscape } = require('./landscapes')
const { createActivity, updateActivity, inputActivity, drawActivity } = require('./activities')

const places = [
  { id: 'courtyard', name: '雨檐', action: '玩雨滴', stop: '檐下的石钵', x: 0.66, map: [0.27, 0.78], color: '#e3b786' },
  { id: 'grove', name: '风竹坡', action: '转纸风车', stop: '竹边的风车', x: 0.65, map: [0.67, 0.58], color: '#9bb490' },
  { id: 'stream', name: '浅水湾', action: '打水漂', stop: '水边的卵石', x: 0.57, map: [0.29, 0.37], color: '#92bdc3' },
  { id: 'ridge', name: '望云台', action: '看云歇脚', stop: '山顶的歇脚处', x: 0.65, map: [0.68, 0.17], color: '#c8aed5' }
]

function createWalk(canvas, { onExit, onCompanion }) {
  const context = canvas.getContext('2d')
  const journalKey = 'tingyu.journal.v1'
  const palette = { background: '#112b2d', text: '#f7edda', muted: '#bed0c7', gold: '#f1cf93' }
  const avatar = { x: 0.28, y: 0.86, direction: 1 }

  let log = {}
  try {
    const saved = wx.getStorageSync?.(journalKey)
    if (saved && typeof saved === 'object') log = saved
  } catch {
    // The journal remains usable for this session.
  }

  let placeIndex = 0
  let view = 'world'
  let move = null
  let destination = null
  let activity = null
  let rest = null
  let noteIndex = 0
  let sceneTime = 0
  let frameId = null
  let active = false
  let lastPaintAt = 0
  let layout
  let touchStart
  let gesture = false
  let buttons = []
  let lanternLit = true
  let rippleAt = null
  let rainAudio
  let rainEnabled = false
  let shareCanvas
  let lastShareToken = null
  let notice = null

  function currentPlace() {
    return places[placeIndex]
  }

  function persist() {
    try {
      if (typeof wx.setStorageSync !== 'function') throw new Error('Storage unavailable')
      wx.setStorageSync(journalKey, log)
      return true
    } catch {
      return false
    }
  }

  function rememberVisit(index) {
    const { id } = places[index]
    if (log[id]?.visited) return
    log[id] = { visited: true, practiced: false, note: '' }
    persist()
  }

  function markActivity() {
    const entry = log[currentPlace().id]
    if (entry.practiced) return
    entry.practiced = true
    persist()
  }

  function resize() {
    const info = wx.getWindowInfo()
    const width = info.windowWidth
    const height = info.windowHeight
    const top = Math.max(info.safeArea?.top || 0, info.statusBarHeight || 0) + 43
    const bottom = Math.min(height - 10, (info.safeArea?.bottom ?? height) - 10)
    const margin = Math.min(28, Math.round(width * 0.06))
    const scene = bottom - 122
    const scale = Math.min(info.pixelRatio || 1, 2)
    canvas.width = Math.round(width * scale)
    canvas.height = Math.round(height * scale)
    context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0)
    layout = {
      width, height, top, bottom, margin, scene,
      body: { x: margin, y: top + 64, width: width - margin * 2, height: bottom - top - 134 },
      stage: { x: margin, y: top + 51, width: width - margin * 2, height: bottom - top - 161 }
    }
  }

  function text(value, x, y, font, color = palette.text, align = 'left', maxWidth) {
    context.fillStyle = color
    context.font = font
    context.textAlign = align
    context.textBaseline = 'middle'
    if (maxWidth === undefined) context.fillText(value, x, y)
    else context.fillText(value, x, y, maxWidth)
  }

  function rounded(x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2)
    context.beginPath()
    context.moveTo(x + r, y)
    context.arcTo(x + width, y, x + width, y + height, r)
    context.arcTo(x + width, y + height, x, y + height, r)
    context.arcTo(x, y + height, x, y, r)
    context.arcTo(x, y, x + width, y, r)
    context.closePath()
  }

  function button(x, y, width, height, label, act, primary = false) {
    rounded(x, y, width, height, 12)
    context.fillStyle = primary ? palette.gold : '#1d3c3b'
    context.fill()
    if (!primary) {
      context.strokeStyle = '#4a6661'
      context.lineWidth = 1
      context.stroke()
    }
    text(label, x + width / 2, y + height / 2, 'bold 14px sans-serif', primary ? '#2c3027' : palette.text, 'center', width - 10)
    if (act) buttons.push({ x, y, width, height, act })
  }

  function heading(title, close) {
    const { margin, width, top } = layout
    text(title, margin, top + 19, 'bold 25px serif', palette.text, 'left', width - margin * 2 - 72)
    button(width - margin - 64, top, 64, 38, '返回', close)
  }

  function paintLand(height) {
    const { width } = layout
    paintPlace(context, currentPlace().id, width, height)
  }

  function paintPlace(target, id, width, height) {
    if (id === 'courtyard') {
      drawCourtyard(target, { width, height, time: sceneTime, lanternLit, rippleAge: rippleAt === null ? null : sceneTime - rippleAt })
    } else {
      drawLandscape(target, { id, width, height, time: sceneTime })
    }
  }

  function paintAvatar(x, y) {
    const stride = move ? Math.sin(sceneTime * 12) : 0
    context.save()
    context.translate(x, y)
    context.scale(avatar.direction, 1)
    context.fillStyle = '#091d20aa'
    context.beginPath()
    context.ellipse(0, 2, 13, 4, 0, 0, Math.PI * 2)
    context.fill()
    context.lineCap = 'round'
    context.lineWidth = 3
    context.strokeStyle = '#172523'
    context.beginPath()
    context.moveTo(-4, -12)
    context.lineTo(-5 + stride * 4, -1)
    context.moveTo(3, -12)
    context.lineTo(4 - stride * 4, -1)
    context.stroke()
    context.fillStyle = '#e5c890'
    context.beginPath()
    context.moveTo(-6, -26)
    context.quadraticCurveTo(3, -27, 6, -22)
    context.lineTo(9, -11)
    context.quadraticCurveTo(-1, -8, -8, -12)
    context.closePath()
    context.fill()
    context.fillStyle = '#2d4c4b'
    rounded(-10, -25, 6, 12, 3)
    context.fill()
    context.fillStyle = '#e0ad83'
    context.beginPath()
    context.arc(1, -29, 5, 0, Math.PI * 2)
    context.fill()
    context.strokeStyle = '#88594b'
    context.lineWidth = 1.4
    context.beginPath()
    context.moveTo(6, -39)
    context.lineTo(6, -22)
    context.stroke()
    context.fillStyle = '#d98a70'
    context.beginPath()
    context.moveTo(-16, -36)
    context.quadraticCurveTo(-4, -53, 8, -46)
    context.quadraticCurveTo(16, -45, 22, -36)
    context.quadraticCurveTo(15, -39, 11, -35)
    context.quadraticCurveTo(4, -38, -2, -35)
    context.quadraticCurveTo(-8, -38, -16, -36)
    context.fill()
    context.restore()
  }

  function paintWorld() {
    const { width, top, bottom, margin, scene } = layout
    const place = currentPlace()
    paintLand(scene)
    const gradient = context.createLinearGradient(0, 0, 0, top + 110)
    gradient.addColorStop(0, '#0b20249e')
    gradient.addColorStop(1, '#0b202400')
    context.fillStyle = gradient
    context.fillRect(0, 0, width, top + 110)

    text('听雨小院', margin, top + 9, '13px sans-serif', palette.muted)
    text(place.name, margin, top + 40, 'bold 30px serif')
    button(width - margin - 178, top + 7, 54, 42, '路线', () => { view = 'map' })
    button(width - margin - 116, top + 7, 54, 42, '游记', () => { view = 'journal' })
    button(width - margin - 54, top + 7, 54, 42, '祈愿', onExit)

    paintAvatar(avatar.x * width, avatar.y * scene)
    if (!move) {
      const spotWidth = 102
      const spotX = Math.max(margin, Math.min(width - margin - spotWidth, place.x * width - spotWidth / 2))
      button(spotX, scene * 0.66, spotWidth, 39, place.stop, approach)
    }
    const hint = destination === null ? '点击近处地面行走' : '正走向' + places[destination].name
    text(hint, margin, scene - 13, '13px sans-serif', palette.muted, 'left', width - margin * 2 - (onCompanion ? 67 : 0))
    if (onCompanion) button(width - margin - 58, scene - 34, 58, 42, '小筹', onCompanion)

    button(margin, bottom - 108, width - margin * 2, 48, move ? '停下脚步' : place.action, move ? stopWalking : approach, true)
    const col = (width - margin * 2 - 16) / 3
    if (placeIndex > 0) {
      button(margin, bottom - 49, col, 44, '‹ ' + places[placeIndex - 1].name, () => routeTo(placeIndex - 1))
    } else {
      button(margin, bottom - 49, col, 44, lanternLit ? '熄灯' : '点灯', toggleLantern)
    }
    button(margin + col + 8, bottom - 49, col, 44, rainEnabled ? '关雨声' : '开雨声', toggleRain)
    if (placeIndex < places.length - 1) {
      button(margin + (col + 8) * 2, bottom - 49, col, 44, places[placeIndex + 1].name + ' ›', () => routeTo(placeIndex + 1))
    } else {
      button(margin + (col + 8) * 2, bottom - 49, col, 44, '邀请朋友', sharePlace)
    }
  }

  function paintMap() {
    const { width, margin, bottom, body } = layout
    heading('山间路线', backToWorld)
    rounded(body.x, body.y, body.width, body.height, 18)
    context.fillStyle = '#223d3c'
    context.fill()
    context.save()
    context.clip()
    context.strokeStyle = '#41605a'
    context.lineWidth = 1
    for (let line = 0; line < 9; line += 1) {
      const y = body.y + body.height * line / 8
      context.beginPath()
      context.moveTo(body.x, y)
      context.bezierCurveTo(body.x + body.width * .38, y + 52, body.x + body.width * .65, y - 49, body.x + body.width, y + 5)
      context.stroke()
    }
    const nodes = places.map(({ map }) => ({ x: body.x + body.width * map[0], y: body.y + body.height * map[1] }))
    context.beginPath()
    context.moveTo(nodes[0].x, nodes[0].y)
    for (let i = 1; i < nodes.length; i += 1) {
      const previous = nodes[i - 1]
      const midY = (previous.y + nodes[i].y) / 2
      context.bezierCurveTo(previous.x, midY, nodes[i].x, midY, nodes[i].x, nodes[i].y)
    }
    context.strokeStyle = '#debe8d'
    context.lineWidth = 2
    context.stroke()
    context.restore()
    nodes.forEach(({ x, y }, index) => {
      const place = places[index]
      button(x - 44, y - 20, 88, 40, place.name, () => routeTo(index), index === placeIndex)
    })
    text('点击地点，沿山径走过去', margin, bottom - 30, '14px sans-serif', palette.muted, 'left', width - margin * 2)
  }

  function paintJournal() {
    const { width, body, margin, bottom } = layout
    heading('山行游记', backToWorld)
    const rowHeight = Math.min(63, (body.height - 15) / places.length)
    places.forEach((place, index) => {
      const rowY = body.y + index * rowHeight
      const entry = log[place.id]
      rounded(margin, rowY, body.width, rowHeight - 6, 10)
      context.fillStyle = '#1b3838'
      context.fill()
      text(place.name, margin + 14, rowY + (rowHeight - 6) / 2, 'bold 16px serif', entry?.visited ? place.color : palette.muted)
      if (entry?.visited) {
        const preview = entry.note || (entry.practiced ? '有一段回忆' : '留一句')
        button(width - margin - 115, rowY + 4, 107, rowHeight - 14, preview.length > 8 ? preview.slice(0, 8) + '…' : preview,
          () => { noteIndex = index; view = 'note' })
      } else {
        text('尚未到访', width - margin - 15, rowY + (rowHeight - 6) / 2, '13px sans-serif', palette.muted, 'right')
      }
    })
    button(margin, bottom - 49, width - margin * 2, 44, '分享当前位置', sharePlace, true)
  }

  function paintNote() {
    const { width, body, margin, bottom } = layout
    const place = places[noteIndex]
    const entry = log[place.id]
    heading(place.name + ' · 游记', () => { view = 'journal' })
    text(entry.practiced ? '在这里' + place.action : '到过这里', margin, body.y + 10, '14px sans-serif', place.color)
    text('仅保存在这台设备', margin, body.y + 37, '13px sans-serif', palette.muted)
    const perLine = Math.max(1, Math.floor((width - margin * 2) / 17))
    const characters = [...entry.note]
    for (let line = 0; line < Math.ceil(characters.length / perLine); line += 1) {
      text(characters.slice(line * perLine, (line + 1) * perLine).join(''), margin, body.y + 74 + 25 * line, '17px serif')
    }
    button(margin, bottom - 49, width - margin * 2, 44, entry.note ? '编辑游记' : '写一句游记', editNote, true)
  }

  function paintActivity() {
    const { width, margin, bottom, stage } = layout
    heading(currentPlace().action, backToWorld)
    drawActivity(context, activity, stage, sceneTime)
    text(activity.hint, width / 2, bottom - 71, '14px sans-serif', palette.muted, 'center', width - margin * 2)
    const column = (width - margin * 2 - 8) / 2
    button(margin, bottom - 49, column, 44, '重来', () => { activity = createActivity(currentPlace().id) })
    button(margin + column + 8, bottom - 49, column, 44, '继续走', backToWorld, true)
  }

  function paintLookout() {
    const { width, margin, bottom } = layout
    paintLand(bottom - 103)
    heading('望云台', backToWorld)
    const line = !rest ? '选一段时间，或随时起身' : rest.complete ? '歇脚结束，还可以慢慢看云'
      : rest.duration ? '还有 ' + Math.ceil(Math.max(0, rest.duration + rest.startedAt - sceneTime)) + ' 秒'
      : '正在歇脚，随时可以起身'
    text(line, margin, bottom - 81, '15px sans-serif', palette.muted)
    if (rest && !rest.complete) {
      button(margin, bottom - 49, width - margin * 2, 44, '起身', () => { rest = null }, true)
    } else {
      const options = [30, 60, 0]
      const column = (width - margin * 2 - 16) / 3
      options.forEach((duration, index) => button(margin + index * (column + 8), bottom - 49, column, 44,
        duration ? duration + ' 秒' : '不计时', () => {
          rest = { duration, startedAt: sceneTime, complete: false }
          markActivity()
        }, index === 0))
    }
  }

  const paintViews = { world: paintWorld, map: paintMap, journal: paintJournal, note: paintNote, activity: paintActivity, lookout: paintLookout }

  function draw() {
    if (!active) return
    const { width, height, margin, top } = layout
    buttons = []
    context.fillStyle = palette.background
    context.fillRect(0, 0, width, height)
    paintViews[view]()
    if (notice && sceneTime < notice.until) {
      const toastWidth = Math.min(width - margin * 2, 250)
      rounded((width - toastWidth) / 2, top + 54, toastWidth, 37, 10)
      context.fillStyle = '#112b2d'
      context.fill()
      text(notice.label, width / 2, top + 72, '13px sans-serif', palette.text, 'center', toastWidth - 20)
    }
  }

  function notify(label) {
    notice = { label, until: sceneTime + 2.3 }
  }

  function walkTo(x, y, arrive = null) {
    move = { x, y, arrive }
    avatar.direction = x < avatar.x ? -1 : 1
  }

  function stopWalking() {
    move = null
    destination = null
  }

  function backToWorld() {
    view = 'world'
    activity = null
    rest = null
  }

  function enterPlace(index, x = 0.28) {
    placeIndex = index
    avatar.x = x
    avatar.y = 0.86
    rememberVisit(index)
  }

  function walkLeg() {
    const direction = Math.sign(destination - placeIndex)
    if (!direction) {
      destination = null
      walkTo(avatar.x < 0.5 ? 0.28 : 0.72, 0.86)
      return
    }
    walkTo(direction > 0 ? 0.94 : 0.06, 0.86, () => {
      enterPlace(placeIndex + direction, direction > 0 ? 0.06 : 0.94)
      avatar.direction = direction
      walkLeg()
    })
  }

  function routeTo(index) {
    backToWorld()
    stopWalking()
    if (index === placeIndex) return
    destination = index
    walkLeg()
  }

  function stepWalk(dt) {
    if (!move) return
    const dx = move.x - avatar.x
    const dy = move.y - avatar.y
    const length = Math.hypot(dx, dy)
    const step = dt * (destination === null ? 0.72 : 1.03)
    if (length <= step) {
      avatar.x = move.x
      avatar.y = move.y
      const { arrive } = move
      move = null
      arrive?.()
    } else {
      avatar.x += dx * step / length
      avatar.y += dy * step / length
    }
  }

  function approach() {
    stopWalking()
    walkTo(currentPlace().x, 0.85, () => {
      const { id } = currentPlace()
      if (id === 'ridge') {
        view = 'lookout'
        rest = null
      } else {
        activity = createActivity(id)
        view = 'activity'
      }
    })
  }

  function animate() {
    if (!active) return
    frameId = requestAnimationFrame(animate)
    const now = Date.now()
    const elapsed = now - lastPaintAt
    if (elapsed < 1000 / 30) return
    lastPaintAt = now
    sceneTime += elapsed / 1000
    const dt = Math.min(elapsed / 1000, .08)
    if (view === 'world') stepWalk(dt)
    if (view === 'activity') {
      updateActivity(activity, dt)
      if (activity.done) markActivity()
    }
    if (view === 'lookout' && rest?.duration && !rest.complete && sceneTime - rest.startedAt >= rest.duration) rest.complete = true
    if (rippleAt !== null && sceneTime - rippleAt > 3) rippleAt = null
    draw()
  }

  function startAnimation() {
    if (frameId !== null) return
    lastPaintAt = Date.now()
    frameId = requestAnimationFrame(animate)
  }

  function toggleLantern() {
    lanternLit = !lanternLit
    rippleAt = sceneTime
  }

  function toggleRain() {
    if (rainEnabled) {
      rainEnabled = false
      rainAudio.pause()
      return
    }
    if (!wx.createInnerAudioContext) {
      notify('当前环境无法播放雨声')
      return
    }
    if (!rainAudio) {
      const audio = wx.createInnerAudioContext()
      rainAudio = audio
      audio.onError(() => {
        if (audio !== rainAudio) return
        rainEnabled = false
        rainAudio = null
        audio.destroy()
        notify('雨声暂时无法播放')
      })
      audio.loop = true
      audio.volume = 0.55
      audio.src = 'assets/rain.wav'
    }
    if (!rainAudio) return
    rainEnabled = true
    rainAudio.play()
  }

  function editNote() {
    const entry = log[places[noteIndex].id]
    if (!wx.showModal) {
      notify('当前环境不支持输入游记')
      return
    }
    wx.showModal({
      title: '留一句游记',
      editable: true,
      content: entry.note,
      placeholderText: '最多 48 个字，仅保存在本机',
      confirmText: '保存',
      success({ confirm, content }) {
        if (!confirm || typeof content !== 'string') return
        entry.note = [...content.trim().replace(/\s+/g, ' ')].slice(0, 48).join('')
        notify(persist() ? '已保存游记' : '游记仅保留在本次游玩')
        draw()
      },
      fail() { notify('当前环境不支持输入游记') }
    })
  }

  function shareOptions() {
    const place = currentPlace()
    return {
      title: '听雨小院｜来' + place.name + '走走',
      imageUrl: makePostcard(place),
      query: 'place=' + place.id + '&invite=' + Date.now()
    }
  }

  function makePostcard(place) {
    const fallback = 'assets/invitation.png'
    try {
      shareCanvas ??= wx.createCanvas()
      if (!shareCanvas.toTempFilePathSync) return fallback
      shareCanvas.width = 500
      shareCanvas.height = 400
      const preview = shareCanvas.getContext('2d')
      paintPlace(preview, place.id, 500, 400)
      preview.fillStyle = '#f7edda'
      preview.font = 'bold 43px serif'
      preview.fillText(place.name, 33, 78)
      preview.font = '20px sans-serif'
      preview.fillText('听雨小院', 36, 110)
      return shareCanvas.toTempFilePathSync({ width: 500, height: 400, fileType: 'png' }) || fallback
    } catch {
      return fallback
    }
  }

  function sharePlace() {
    if (wx.shareAppMessage) wx.shareAppMessage(shareOptions())
    else notify('当前环境无法分享')
  }

  function applyInvite(options) {
    const place = options?.query?.place
    const index = places.findIndex(({ id }) => id === place)
    if (index === -1) return
    const token = options.query.invite || place
    if (token === lastShareToken) return
    lastShareToken = token
    stopWalking()
    backToWorld()
    enterPlace(index)
  }

  function contains(box, x, y) {
    return x >= box.x && y >= box.y && x <= box.x + box.width && y <= box.y + box.height
  }

  function sendGesture(type, touch) {
    const { stage } = layout
    inputActivity(activity, { type, x: (touch.clientX - stage.x) / stage.width, y: (touch.clientY - stage.y) / stage.height })
  }

  function beginTouch({ changedTouches }) {
    if (!active || touchStart || !changedTouches.length) return
    touchStart = changedTouches[0]
    gesture = view === 'activity' && contains(layout.stage, touchStart.clientX, touchStart.clientY)
    if (gesture) sendGesture('start', touchStart)
  }

  function moveTouch({ changedTouches }) {
    if (!active || !gesture || !touchStart) return
    const touch = changedTouches.find(({ identifier }) => identifier === touchStart.identifier)
    if (touch) sendGesture('move', touch)
  }

  function endTouch({ changedTouches }) {
    if (!active || !touchStart) return
    const touch = changedTouches.find(({ identifier }) => identifier === touchStart.identifier)
    if (!touch) return
    if (gesture) {
      sendGesture('end', touch)
      if (activity.done) markActivity()
    } else if (Math.hypot(touch.clientX - touchStart.clientX, touch.clientY - touchStart.clientY) <= 14) {
      const { clientX: x, clientY: y } = touch
      const hit = buttons.find(button => contains(button, x, y))
      if (hit) hit.act()
      else if (view === 'world') {
        const { width, scene } = layout
        if (currentPlace().id === 'courtyard' && Math.hypot(x - width * .65, y - scene * .49) <= 35) toggleLantern()
        else if (y >= scene * .72 && y <= scene * .94) {
          stopWalking()
          walkTo(Math.max(.08, Math.min(.92, x / width)), Math.max(.83, Math.min(.89, y / scene)))
        }
      }
    }
    touchStart = null
    gesture = false
    draw()
  }

  function cancelTouch() {
    if (gesture && touchStart && activity) sendGesture('cancel', touchStart)
    gesture = false
    touchStart = null
  }

  function hide() {
    if (!active) return
    active = false
    if (frameId !== null) cancelAnimationFrame(frameId)
    frameId = null
    cancelTouch()
    if (rainEnabled) rainAudio.pause()
  }

  function show(options) {
    const wasActive = active
    active = true
    applyInvite(options)
    rememberVisit(placeIndex)
    resize()
    draw()
    startAnimation()
    if (!wasActive && rainEnabled) rainAudio.play()
  }

  function resizeWalk() {
    if (!active) return
    cancelTouch()
    resize()
    draw()
  }

  return {
    show,
    hide,
    resize: resizeWalk,
    touchStart: beginTouch,
    touchMove: moveTouch,
    touchEnd: endTouch,
    touchCancel: cancelTouch,
    share: shareOptions
  }
}

module.exports = { createWalk }
