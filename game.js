const { drawWishScene } = require('./wish-scene')
const { categories, colors, makeWishBook, blessingQuery, readBlessing } = require('./wish-book')
const { createWalk } = require('./walk')
const { drawCompanion } = require('./companion')

const canvas = wx.createCanvas()
const context = canvas.getContext('2d')
const book = makeWishBook(wx)
const palette = { jade: '#102722', card: '#1c3930', line: '#537061', gold: '#efd29b', ink: '#30271d', paper: '#f7ead5', muted: '#bdccba' }
const rituals = {
  pond: { name: '放锦鲤', action: '去放锦鲤', place: '轻点水面，让锦鲤带着心愿游出去', receipt: '心愿随鲤入池' },
  knots: { name: '系平安结', action: '去系平安结', place: '点一处绳结位置，系上你的心愿', receipt: '平安结已系好' },
  treasure: { name: '纳元宝', action: '去纳元宝', place: '把元宝拖进聚宝盏，或轻点盏口', receipt: '元宝已纳入盏中' }
}
const kinds = Object.keys(rituals).map(id => ({ id, name: rituals[id].name }))
const anchors = [0.26, 0.5, 0.74]
const trailIds = new Set(['courtyard', 'grove', 'stream', 'ridge'])

let layout
let buttons = []
let view = 'home'
let surface = 'wish'
let walk
let draft
let sending
let received
let lastBlessing
let lastTrail
let selectedWishId
let receipt
let placing
let visibleKnots = []
let held
let touch
let notice
let shareCanvas
let time = 0
let previousFrameAt = 0
let frame = null
let bookPage = 0
let bookFilter = 'all'
let companionBack
let petAt = null
let beads = 0
let beadDragX = null

function category(id) {
  return categories.find(item => item.id === id) || categories[0]
}

function color(id) {
  return colors.find(item => item.id === id) || colors[0]
}

function resize() {
  const info = wx.getWindowInfo()
  const width = info.windowWidth
  const height = info.windowHeight
  const margin = Math.min(28, Math.round(width * 0.065))
  const top = Math.max(info.statusBarHeight || 0, info.safeArea?.top || 0) + 43
  const bottom = Math.min(height - 10, (info.safeArea?.bottom ?? height) - 10)
  const scale = Math.min(info.pixelRatio || 1, 2)
  canvas.width = Math.round(width * scale)
  canvas.height = Math.round(height * scale)
  context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0)
  layout = { width, height, top, bottom, margin, content: width - margin * 2 }
}

function text(label, x, y, font, fill = palette.paper, align = 'left', maxWidth) {
  context.font = font
  context.fillStyle = fill
  context.textAlign = align
  context.textBaseline = 'middle'
  if (maxWidth === undefined) context.fillText(label, x, y)
  else context.fillText(label, x, y, maxWidth)
}

function rounded(x, y, width, height, radius = 12) {
  const r = Math.min(radius, width / 2, height / 2)
  context.beginPath()
  context.moveTo(x + r, y)
  context.arcTo(x + width, y, x + width, y + height, r)
  context.arcTo(x + width, y + height, x, y + height, r)
  context.arcTo(x, y + height, x, y, r)
  context.arcTo(x, y, x + width, y, r)
  context.closePath()
}

function panel(x, y, width, height, fill = palette.card) {
  rounded(x, y, width, height)
  context.fillStyle = fill
  context.fill()
}

function button(x, y, width, height, label, action, tone = 'normal') {
  const accent = tone === 'primary' || tone === 'selected'
  const available = typeof action === 'function'
  panel(x, y, width, height, accent ? palette.gold : palette.card)
  if (!accent) {
    context.strokeStyle = palette.line
    context.lineWidth = 1
    context.stroke()
  }
  text(label, x + width / 2, y + height / 2, tone === 'primary' ? 'bold 16px sans-serif' : '14px sans-serif',
    accent ? palette.ink : available ? palette.paper : '#93aa99', 'center', width - 8)
  if (available) buttons.push({ x, y, width, height, action })
}

function choices(options, y, height, selected, act) {
  const { margin, content } = layout
  const gap = options.length > 4 ? 5 : 8
  const width = (content - (options.length - 1) * gap) / options.length
  options.forEach((item, index) => button(margin + index * (width + gap), y, width, height,
    item.name, () => act(item.id), selected === item.id ? 'selected' : 'normal'))
}

function header(title, back = goHome) {
  const { margin, width, top } = layout
  text(title, margin, top + 20, 'bold 27px serif', palette.paper, 'left', width - 2 * margin - (view === 'companion' ? 72 : 126))
  if (view !== 'companion') button(width - margin - 116, top, 46, 40, '小筹', openCompanion)
  button(width - margin - 64, top, 64, 40, '返回', back)
}

function footer(label, action) {
  const { margin, content, bottom } = layout
  button(margin, bottom - 49, content, 47, label, action, 'primary')
}

function wrap(str, x, y, width, lineHeight, size = 17, maxLines = 5) {
  const font = size + 'px serif'
  context.font = font
  const lines = []
  let line = ''
  for (const char of String(str)) {
    if (char === '\n' || (line && context.measureText(line + char).width > width)) {
      lines.push(line)
      line = ''
    }
    if (char !== '\n') line += char
  }
  if (line) lines.push(line)
  const visible = lines.slice(0, maxLines)
  for (const [index, value] of visible.entries()) {
    const cutoff = index === maxLines - 1 && lines.length > maxLines
    text(cutoff ? Array.from(value).slice(0, -1).join('') + '…' : value,
      x, y + lineHeight * index, font, palette.paper, 'left', width)
  }
}

function scene(height, mode = 'pond', selectedColor = 'vermilion', extra = {}) {
  drawWishScene(context, { width: layout.width, height, time, mode, color: selectedColor, ...extra })
}

function paintHome() {
  const { width, margin, content, top, bottom } = layout
  scene(bottom - 137)
  text('鲤愿池', margin, top + 27, 'bold 39px serif')
  text('放一尾锦鲤，留一句心愿', margin, top + 65, '14px sans-serif', palette.muted)
  button(width - margin - 127, top + 7, 48, 41, '小筹', openCompanion)
  button(width - margin - 72, top + 7, 72, 41, '心愿簿', openBook)

  button(margin, bottom - 145, content, 49, '写个心愿', () => startWish(), 'primary')
  const col = (content - 8) / 2
  button(margin, bottom - 87, col, 43, '纳财祈愿', () => startWish('treasure'))
  button(margin + col + 8, bottom - 87, col, 43, '送份祝福', () => startSending())
  button(width - margin - 96, bottom - 36, 96, 38, '山间漫步', () => openWalk())
}

const recipients = [{ id: 'self', name: '给自己' }, { id: 'other', name: '为亲友' }]

function paintCompose() {
  const { margin, content, top, bottom } = layout
  header('写一桩心愿')
  const scale = Math.min(1, (bottom - top - 111) / 280)
  const h = 39 * scale
  const gap = 9 * scale
  let y = top + 53
  choices(recipients, y, h, draft.recipient, id => { draft.recipient = id })
  y += h + gap
  choices(categories, y, h, draft.category, id => {
    draft.category = id
    if (id === 'fortune') draft.kind = 'treasure'
  })
  y += h + gap
  panel(margin, y, content, 63 * scale)
  text('心愿只存在本机', margin + 13, y + 15 * scale, '12px sans-serif', palette.muted)
  const short = draft.text ? Array.from(draft.text).slice(0, 21).join('') + (Array.from(draft.text).length > 21 ? '…' : '') : category(draft.category).wish
  text(short, margin + 13, y + 39 * scale, '15px serif', palette.paper, 'left', content - 83)
  button(margin + content - 61, y + 9 * scale, 50, 45 * scale, '写下', editDraft)
  y += 63 * scale + gap
  choices(kinds, y, h, draft.kind, id => { draft.kind = id })
  y += h + gap
  choices(colors, y, h, draft.color, id => { draft.color = id })
  footer(rituals[draft.kind].action, () => {
    if (draft.kind === 'knots') visibleKnots = knotPlacements()
    view = 'place'
  })
}

function placementHeight() {
  return layout.bottom - 78
}

function knotPlacements() {
  const points = new Map()
  for (const wish of book.list()) {
    if (wish.kind === 'knots' && wish.anchor !== null && !points.has(wish.anchor)) {
      points.set(wish.anchor, { x: anchors[wish.anchor], y: .52, color: wish.color })
    }
    if (points.size === anchors.length) break
  }
  return [...points.values()]
}

function paintPlace() {
  const { margin, top, bottom, width, content } = layout
  const height = placementHeight()
  scene(height, draft.kind, draft.color, {
    placed: draft.kind === 'knots' ? visibleKnots : [],
    held,
    release: placing && { x: placing.x, y: placing.y, age: time - placing.startedAt }
  })
  if (placing) {
    text(rituals[draft.kind].receipt, width / 2, top + 22, 'bold 25px serif', palette.paper, 'center')
    footer('看心愿笺', finishPlacement)
    return
  }
  header(rituals[draft.kind].name, () => { view = 'compose' })
  text(rituals[draft.kind].place, margin, bottom - 62, '14px sans-serif', palette.muted, 'left', content)
  if (draft.kind === 'treasure') footer('轻放元宝', () => placeWish(.5, .48))
  else footer('返回改愿', () => { view = 'compose' })
}

function paintReceipt() {
  const { margin, bottom, content } = layout
  scene(bottom - 159, receipt.kind, receipt.color, {
    release: { x: receipt.kind === 'knots' && receipt.anchor !== null ? anchors[receipt.anchor] : .5,
      y: receipt.kind === 'pond' ? .64 : .52, age: 2.4 },
    quiet: true
  })
  header(rituals[receipt.kind].receipt)
  const y = bottom - 207
  panel(margin, y, content, 139, '#1b342b')
  text(category(receipt.category).name + '愿笺 · ' + (receipt.recipient === 'other' ? '为亲友' : '给自己'), margin + 15, y + 22, '14px sans-serif', palette.gold)
  wrap(receipt.text, margin + 15, y + 51, content - 30, 22, 16, 3)
  text(book.persistent ? '已收入本机心愿簿' : '已收入本次心愿簿', margin + 15, y + 121, '12px sans-serif', palette.muted)
  const col = (content - 8) / 2
  button(margin, bottom - 49, col, 46, '回看心愿', () => openDetail(receipt.id))
  button(margin + col + 8, bottom - 49, col, 46, '送同类祝福', () => startSending(receipt), 'primary')
}

const filters = [{ id: 'all', name: '全部' }, { id: 'waiting', name: '待回愿' }, { id: 'fulfilled', name: '已回愿' }]

function paintBook() {
  const { margin, content, width, top, bottom } = layout
  header('心愿簿')
  choices(filters, top + 53, 38, bookFilter, value => { bookFilter = value; bookPage = 0 })
  const rows = book.list().filter(entry => bookFilter === 'all' || (bookFilter === 'fulfilled' ? Boolean(entry.fulfilledAt) : !entry.fulfilledAt))
  const rowHeight = 62
  const pageSize = Math.max(1, Math.min(5, Math.floor((bottom - top - 163) / rowHeight)))
  const lastPage = Math.max(0, Math.ceil(rows.length / pageSize) - 1)
  bookPage = Math.min(bookPage, lastPage)
  const shown = rows.slice(bookPage * pageSize, (bookPage + 1) * pageSize)
  if (!shown.length) {
    text(bookFilter === 'all' ? '这里会收好你放下的心愿' : '这个分类还没有心愿', width / 2, top + 142, '16px serif', palette.muted, 'center')
    footer('写个心愿', () => startWish())
    return
  }
  shown.forEach((entry, index) => {
    const y = top + 102 + index * rowHeight
    panel(margin, y, content, rowHeight - 7)
    text(category(entry.category).name + ' · ' + rituals[entry.kind].name, margin + 12, y + 16, '12px sans-serif', (color(entry.color)).hex)
    text(entry.text.replace(/\s+/g, ' '), margin + 12, y + 36, '16px serif', palette.paper, 'left', content - 67)
    text('›', width - margin - 16, y + 28, '22px serif', palette.gold, 'right')
    buttons.push({ x: margin, y, width: content, height: rowHeight - 7, action: () => openDetail(entry.id) })
  })
  const col = (content - 16) / 3
  button(margin, bottom - 43, col, 41, '上一页', bookPage > 0 ? () => { bookPage -= 1 } : null)
  text((bookPage + 1) + ' / ' + (lastPage + 1), width / 2, bottom - 23, '13px sans-serif', palette.muted, 'center')
  button(width - margin - col, bottom - 43, col, 41, '下一页', bookPage < lastPage ? () => { bookPage += 1 } : null)
}

function shortDate(stamp) {
  const date = new Date(stamp)
  return date.getFullYear() + ' 年 ' + (date.getMonth() + 1) + ' 月 ' + date.getDate() + ' 日'
}

function paintDetail() {
  const { margin, content, top, bottom } = layout
  const entry = book.get(selectedWishId)
  header('心愿笺', openBook)
  if (!entry) return
  const y = top + 64
  panel(margin, y, content, 187)
  text(category(entry.category).name + ' · ' + rituals[entry.kind].name, margin + 17, y + 29, 'bold 20px serif', color(entry.color).hex)
  text(shortDate(entry.createdAt) + ' · ' + (entry.recipient === 'other' ? '为亲友' : '给自己'), margin + 17, y + 57, '13px sans-serif', palette.muted)
  wrap(entry.text, margin + 17, y + 88, content - 34, 25, 17, 3)
  text(entry.fulfilledAt ? '已回愿 · ' + shortDate(entry.fulfilledAt) : '记在这里，等你回来回愿', margin + 17, y + 164, '13px sans-serif', palette.muted)
  const col = (content - 8) / 2
  button(margin, bottom - 101, col, 43, '编辑愿文', () => editText(entry.text, value => {
    book.updateText(entry.id, value)
    note(book.persistent ? '心愿已更新' : '更新仅保留在本次游玩')
  }))
  button(margin + col + 8, bottom - 101, col, 43, '送同类祝福', () => startSending(entry))
  footer(entry.fulfilledAt ? '撤销回愿' : '记为已回愿', () => {
    if (entry.fulfilledAt) book.reopen(entry.id)
    else book.fulfill(entry.id)
    note(book.persistent ? (entry.fulfilledAt ? '已撤销回愿' : '已记下回愿') : '状态仅保留在本次游玩')
  })
}

function paintBlessing(incoming) {
  const { margin, width, content, top, bottom } = layout
  const value = incoming ? received : sending
  const topic = category(value.category)
  scene(bottom - 213, topic.id === 'fortune' ? 'treasure' : 'pond', value.color, { quiet: true })
  header(incoming ? '收到一份祝福' : '送份祝福')
  const y = bottom - (incoming ? 185 : 227)
  panel(margin, y, content, incoming ? 66 : 60)
  text(topic.blessing, width / 2, y + 28, 'bold 21px serif', palette.gold, 'center', content - 22)
  if (incoming) {
    button(margin, bottom - 105, content, 43, '回赠一份祝福', () => startSending(value))
    footer('收下祝福', () => {
      goHome()
      note('祝福已收下')
    })
  } else {
    choices(categories, y + 69, 37, value.category, id => { sending.category = id })
    choices(colors, y + 115, 37, value.color, id => { sending.color = id })
    text('只分享上面的祝福语，心愿仍留在本机', margin, bottom - 60, '12px sans-serif', palette.muted, 'left', content)
    footer('送到微信好友', () => shareBlessing(sending))
  }
}

function companionStage() {
  const { top, bottom, margin, content } = layout
  return { x: margin, y: top + 53, width: content, height: bottom - top - 143 }
}

function paintCompanion() {
  const { margin, width, content, bottom } = layout
  header('小筹 · 股票娃娃', closeCompanion)
  const stage = companionStage()
  context.save()
  rounded(stage.x, stage.y, stage.width, stage.height, 15)
  context.clip()
  context.translate(stage.x, stage.y)
  drawCompanion(context, { width: stage.width, height: stage.height, time, petAge: petAt === null ? null : time - petAt, beads })
  context.restore()
  text('摸摸头，或用手指拨动算珠', width / 2, bottom - 65, '14px sans-serif', palette.muted, 'center')
  const col = (content - 8) / 2
  button(margin, bottom - 49, col, 46, '摸摸头', petCompanion, true)
  button(margin + col + 8, bottom - 49, col, 46, '拨一颗算珠', moveBead)
}

const views = { home: paintHome, compose: paintCompose, place: paintPlace, receipt: paintReceipt,
  book: paintBook, detail: paintDetail, send: () => paintBlessing(false), gift: () => paintBlessing(true),
  companion: paintCompanion }

function draw() {
  buttons = []
  context.fillStyle = palette.jade
  context.fillRect(0, 0, layout.width, layout.height)
  views[view]()
  if (notice && notice.view === view && time < notice.until) {
    const { margin, content, width, top } = layout
    panel(margin, top + 45, content, 35, '#254637')
    text(notice.text, width / 2, top + 63, '13px sans-serif', palette.paper, 'center', content - 12)
  }
}

function note(message) {
  notice = { text: message, until: time + 2.1, view }
}

function goHome() {
  view = 'home'
  placing = null
  held = null
}

function openCompanion() {
  companionBack = { surface, view }
  if (surface === 'walk') {
    walk.hide()
    surface = 'wish'
    view = 'companion'
    showWish()
  } else {
    view = 'companion'
  }
}

function closeCompanion() {
  const previous = companionBack
  companionBack = null
  view = previous?.view || 'home'
  if (previous?.surface === 'walk') {
    hideWish()
    surface = 'walk'
    walk.show()
  }
}

function petCompanion() {
  petAt = time
}

function moveBead() {
  beads = (beads + 1) % 6
}

function startWish(kind = 'pond') {
  draft = { kind, category: kind === 'treasure' ? 'fortune' : 'peace', color: kind === 'treasure' ? 'gold' : 'vermilion', recipient: 'self', text: '' }
  view = 'compose'
}

function startSending(value = { category: 'peace', color: 'vermilion' }) {
  sending = { category: value.category, color: value.color }
  view = 'send'
}

function editText(initial, apply) {
  if (typeof wx.showModal !== 'function') {
    note('当前环境不支持输入')
    return
  }
  wx.showModal({
    title: '写一句心愿',
    editable: true,
    content: initial,
    placeholderText: '最多 60 字，可留空使用愿语',
    confirmText: '保存',
    success({ confirm, content }) {
      if (!confirm || typeof content !== 'string') return
      const value = Array.from(content.trim()).slice(0, 60).join('')
      apply(value)
      if (surface === 'wish') draw()
    },
    fail() { note('当前环境不支持输入') }
  })
}

function editDraft() {
  const target = draft
  editText(target.text, value => { target.text = value })
}

function openBook() {
  bookPage = 0
  bookFilter = 'all'
  view = 'book'
}

function openDetail(id) {
  selectedWishId = id
  view = 'detail'
}

function placeWish(x, y, anchor = null) {
  if (placing) return
  const entry = book.add({ ...draft, anchor })
  if (!entry) {
    note('这次未能保存，请再试一次')
    return
  }
  receipt = entry
  placing = { x, y, startedAt: time }
  held = null
}

function finishPlacement() {
  if (!placing) return
  placing = null
  view = 'receipt'
}

function shareCover(value) {
  const fallback = 'assets/wish-cover.png'
  try {
    shareCanvas ??= wx.createCanvas()
    if (!shareCanvas.toTempFilePathSync) return fallback
    const topic = category(value.category)
    shareCanvas.width = 500
    shareCanvas.height = 400
    const preview = shareCanvas.getContext('2d')
    drawWishScene(preview, { width: 500, height: 400, time: 2, color: value.color,
      mode: topic.id === 'fortune' ? 'treasure' : 'pond', quiet: true })
    preview.fillStyle = palette.paper
    preview.font = 'bold 37px serif'
    preview.fillText('鲤愿池', 33, 67)
    preview.font = '22px sans-serif'
    preview.fillText(topic.blessing, 35, 104, 430)
    return shareCanvas.toTempFilePathSync({ width: 500, height: 400, fileType: 'png' }) || fallback
  } catch {
    return fallback
  }
}

function shareOptions(value) {
  return {
    title: '鲤愿池｜' + category(value.category).blessing,
    imageUrl: shareCover(value),
    query: blessingQuery(value)
  }
}

function shareBlessing(value) {
  if (typeof wx.shareAppMessage === 'function') wx.shareAppMessage(shareOptions(value))
  else note('当前环境无法分享')
}

function renderFrame() {
  frame = requestAnimationFrame(renderFrame)
  const now = Date.now()
  const elapsed = now - previousFrameAt
  if (elapsed < 1000 / 30) return
  previousFrameAt = now
  time += elapsed / 1000
  if (placing && time - placing.startedAt >= 2.5) finishPlacement()
  draw()
}

function showWish() {
  resize()
  draw()
  if (frame !== null) return
  previousFrameAt = Date.now()
  frame = requestAnimationFrame(renderFrame)
}

function hideWish() {
  if (frame !== null) cancelAnimationFrame(frame)
  frame = null
  cancelTouch()
}

function openWalk(options) {
  if (surface === 'wish') hideWish()
  surface = 'walk'
  walk ??= createWalk(canvas, {
    onExit() {
      walk.hide()
      surface = 'wish'
      goHome()
      showWish()
    },
    onCompanion: openCompanion
  })
  walk.show(options)
}

function routeLaunch(options) {
  const blessing = readBlessing(options)
  if (blessing && blessing.stamp !== lastBlessing) {
    lastBlessing = blessing.stamp
    if (surface === 'walk') walk.hide()
    surface = 'wish'
    placing = null
    held = null
    companionBack = null
    received = blessing
    view = 'gift'
    showWish()
    return
  }
  const place = options?.query?.place
  if (trailIds.has(place)) {
    const token = options.query.invite || place
    if (token !== lastTrail) {
      lastTrail = token
      openWalk(options)
      return
    }
  }
  if (surface === 'wish') showWish()
  else walk.show()
}

function buttonAt(x, y) {
  return buttons.find(button => x >= button.x && x <= button.x + button.width
    && y >= button.y && y <= button.y + button.height)
}

function normalizePosition(point) {
  return { x: point.clientX / layout.width, y: point.clientY / placementHeight() }
}

function beginTouch(event) {
  if (touch) return
  touch = event.changedTouches[0]
  if (touch && view === 'companion') {
    const stage = companionStage()
    if (touch.clientY > stage.y + stage.height * .56 && touch.clientY < stage.y + stage.height * .89) beadDragX = touch.clientX
  }
  if (!touch || view !== 'place' || placing || draft.kind !== 'treasure') return
  const point = normalizePosition(touch)
  if (Math.abs(point.x - .5) < .19 && Math.abs(point.y - .74) < .13) held = point
}

function moveTouch(event) {
  if (!touch || (!held && beadDragX === null)) return
  const point = event.changedTouches.find(item => item.identifier === touch.identifier)
  if (!point) return
  if (held) held = normalizePosition(point)
  if (beadDragX !== null && Math.abs(point.clientX - beadDragX) > 24) {
    moveBead()
    beadDragX = point.clientX
  }
}

function endTouch(event) {
  if (!touch) return
  const end = event.changedTouches.find(item => item.identifier === touch.identifier)
  if (!end) return
  const distance = Math.hypot(end.clientX - touch.clientX, end.clientY - touch.clientY)
  touch = null
  beadDragX = null
  const hit = distance <= 15 ? buttonAt(end.clientX, end.clientY) : null
  if (hit) {
    held = null
    hit.action()
  } else if (view === 'companion' && distance <= 15) {
    const stage = companionStage()
    const y = (end.clientY - stage.y) / stage.height
    if (y >= .14 && y < .56) petCompanion()
    else if (y >= .56 && y < .89) moveBead()
  } else if (view === 'place' && !placing) {
    const { x, y } = normalizePosition(end)
    if (draft.kind === 'treasure') {
      if ((held || distance <= 15) && Math.abs(x - .5) < .21 && Math.abs(y - .48) < .14) placeWish(.5, .48)
      held = null
    } else if (distance <= 15 && draft.kind === 'knots' && Math.abs(y - .52) < .13) {
      const anchor = anchors.findIndex(position => Math.abs(position - x) < .105)
      if (anchor >= 0) placeWish(anchors[anchor], .52, anchor)
    } else if (distance <= 15 && draft.kind === 'pond' && x >= .07 && x <= .93 && y >= .34 && y <= .92) {
      placeWish(x, y)
    }
  }
  if (surface === 'wish') draw()
}

function cancelTouch() {
  touch = null
  held = null
  beadDragX = null
}

wx.onTouchStart(event => { if (surface === 'walk') walk.touchStart(event); else beginTouch(event) })
wx.onTouchMove(event => { if (surface === 'walk') walk.touchMove(event); else moveTouch(event) })
wx.onTouchEnd(event => { if (surface === 'walk') walk.touchEnd(event); else endTouch(event) })
wx.onTouchCancel(() => { if (surface === 'walk') walk.touchCancel(); else cancelTouch() })
wx.onShow(routeLaunch)
wx.onHide(() => { if (surface === 'walk') walk.hide(); else hideWish() })
wx.onWindowResize?.(() => {
  if (surface === 'walk') walk.resize()
  else {
    cancelTouch()
    resize()
    draw()
  }
})
wx.onShareAppMessage?.(() => {
  if (surface === 'walk') return walk.share()
  return shareOptions(view === 'send' ? sending : view === 'gift' ? received : receipt || { category: 'peace', color: 'vermilion' })
})
routeLaunch(wx.getLaunchOptionsSync?.())
