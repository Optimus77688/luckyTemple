const categories = [
  { id: 'peace', name: '平安', wish: '愿家人平安，四季安稳', blessing: '愿你平安顺意' },
  { id: 'health', name: '康健', wish: '愿日日有精神，夜夜得安睡', blessing: '愿你身心康健，日日安心' },
  { id: 'study', name: '学业', wish: '愿学有所获，落笔从容', blessing: '愿你学有所获，落笔从容' },
  { id: 'endeavor', name: '顺遂', wish: '愿眼下的事，一步一步做顺', blessing: '愿你所行顺遂，遇事从容' },
  { id: 'together', name: '团圆', wish: '愿牵挂的人，有空常相聚', blessing: '愿你常伴所念，团聚有期' },
  { id: 'fortune', name: '财运', wish: '愿付出有回响，收入稳稳增长', blessing: '愿你财源顺遂，日子有余' }
]

const colors = [
  { id: 'vermilion', name: '丹砂', hex: '#e47e67' },
  { id: 'gold', name: '金鳞', hex: '#dfb96f' },
  { id: 'ink', name: '墨锦', hex: '#859ca6' }
]

const storageKey = 'tingyu.wishes.v1'
const categoryById = new Map(categories.map(category => [category.id, category]))
const colorById = new Map(colors.map(color => [color.id, color]))

function normalizeText(text, category) {
  const characters = typeof text === 'string' ? Array.from(text.trim()).slice(0, 60) : []
  return characters.join('').trimEnd() || category.wish
}

function normalizeFields(fields) {
  const kind = fields.kind === 'knots' || fields.kind === 'treasure' ? fields.kind : 'pond'
  const category = categoryById.get(fields.category) || categories[0]
  const color = colorById.get(fields.color) || colors[0]
  const anchor = kind === 'knots' && Number.isInteger(fields.anchor) && fields.anchor >= 0 && fields.anchor <= 2
    ? fields.anchor
    : null

  return {
    kind,
    category: category.id,
    color: color.id,
    text: normalizeText(fields.text, category),
    recipient: fields.recipient === 'other' ? 'other' : 'self',
    anchor
  }
}

function isTimestamp(value) {
  return Number.isSafeInteger(value) && value > 0
}

function restore(raw) {
  if (!Array.isArray(raw)) return []

  const entries = []
  const seen = new Set()
  for (const entry of raw) {
    if (!entry || typeof entry.id !== 'string' || !/^wish-\d+-\d+$/.test(entry.id)
      || seen.has(entry.id) || !isTimestamp(entry.createdAt)) continue

    seen.add(entry.id)
    entries.push({
      ...normalizeFields(entry),
      id: entry.id,
      createdAt: entry.createdAt,
      fulfilledAt: isTimestamp(entry.fulfilledAt) && entry.fulfilledAt >= entry.createdAt ? entry.fulfilledAt : null
    })
  }
  return entries.sort((first, second) => second.createdAt - first.createdAt)
}

function makeWishBook(platform) {
  let entries = []
  let persistent = typeof platform?.setStorageSync === 'function'
  try {
    if (typeof platform?.getStorageSync === 'function') entries = restore(platform.getStorageSync(storageKey))
    else persistent = false
  } catch {
    persistent = false
  }
  let nextId = entries.length

  function save() {
    try {
      if (typeof platform?.setStorageSync !== 'function') return
      platform.setStorageSync(storageKey, entries.map(entry => ({ ...entry })))
      persistent = true
    } catch {
      persistent = false
    }
  }

  function lookup(id) {
    return entries.find(entry => entry.id === id)
  }

  function setFulfilled(id, fulfilled) {
    const entry = lookup(id)
    if (!entry) return null

    if (fulfilled !== (entry.fulfilledAt !== null)) {
      entry.fulfilledAt = fulfilled ? Math.max(Date.now(), entry.createdAt) : null
      save()
    }
    return { ...entry }
  }

  return {
    get persistent() { return persistent },
    list() {
      return entries.map(entry => ({ ...entry }))
    },
    get(id) {
      const entry = lookup(id)
      return entry ? { ...entry } : null
    },
    add(fields) {
      if (!fields || typeof fields !== 'object' || Array.isArray(fields)) return null
      const createdAt = Date.now()
      let id
      do {
        id = 'wish-' + createdAt + '-' + nextId
        nextId += 1
      } while (lookup(id))
      const entry = { ...normalizeFields(fields), id, createdAt, fulfilledAt: null }
      entries.unshift(entry)
      save()
      return { ...entry }
    },
    fulfill(id) {
      return setFulfilled(id, true)
    },
    reopen(id) {
      return setFulfilled(id, false)
    },
    updateText(id, text) {
      const entry = lookup(id)
      if (!entry) return null

      const normalized = normalizeText(text, categoryById.get(entry.category))
      if (entry.text !== normalized) {
        entry.text = normalized
        save()
      }
      return { ...entry }
    }
  }
}

function blessingQuery({ category, color } = {}, now = Date.now()) {
  const safeCategory = categoryById.has(category) ? category : categories[0].id
  const safeColor = colorById.has(color) ? color : colors[0].id
  const stamp = isTimestamp(now) ? now : Date.now()
  return 'blessing=' + safeCategory + '&color=' + safeColor + '&stamp=' + stamp
}

function readBlessing(options) {
  const { blessing: category, color, stamp: rawStamp } = options?.query || {}
  const stamp = typeof rawStamp === 'string' && /^[1-9]\d{0,15}$/.test(rawStamp) ? Number(rawStamp) : rawStamp
  if (!categoryById.has(category) || !colorById.has(color) || !isTimestamp(stamp)) return null
  return { category, color, stamp }
}

module.exports = { categories, colors, makeWishBook, blessingQuery, readBlessing }
