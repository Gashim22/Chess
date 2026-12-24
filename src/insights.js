import { makeDeck, cardFor, dayKey, dailyHistory, selection } from './daily.js'
import { library } from './repertoireIndex.js'
import { units, key, prepare } from './practice.js'
import { sameMove } from './repertoire.js'

let full
export function positionsFor(book) {
  const daily = book.daily
  const result = []
  const active = makeDeck(selection(book))
  for (const [id, r] of Object.entries(daily?.reviews || {})) {
    if (id.startsWith('o/') && !full) full = makeDeck(library.map((row) => row.id))
    const card = cardFor(full || active, id)
    if (!card) continue
    const source = r.source && card.options.find((o) => o.row?.id === r.source)
    const personal = active.get(id)
    const options = personal?.options || card.options
    const choices = source ? [source, ...options.filter((o) => o.row !== source.row)] : options
    const { row, unit } = source || card.options[0]
    const name =
      unit?.name ||
      (source || card.options.length === 1 ? row.o.name + ' · ' + row.v.name : 'Общая позиция дебютов')
    const total = Math.max(0, (r.attempts || 0) - (r.retries || 0))
    result.push({
      id,
      card: { ...card, options: choices },
      name,
      byLine: unit
        ? {}
        : card.options.length === 1
          ? { [row.id]: [total, r.independent || 0] }
          : r.byLine || {},
      total,
      hits: Math.min(total, r.independent || 0),
      weak: r.weak,
      misses: r.misses || 0,
      hints: r.hints || 0,
      first: r.first,
      last: r.last,
      due: r.due,
      level: r.level,
    })
  }
  // Keep standalone lesson mistakes separate: they have no reliable hint history.
  for (const unit of units) {
    const first = book[key(unit.id)]?.first
    if (!first) continue
    prepare(unit).decisions.forEach(({ target }, i) => {
      const move = first[i + 1]
      const id = 't/' + unit.id + '/' + i
      if (!daily?.reviews[id] && Array.isArray(move) && move.length === 2 && !sameMove(target, ...move)) {
        result.push({
          id,
          card: cardFor(active, id),
          name: unit.name,
          total: 0,
          hits: 0,
          weak: true,
          misses: 1,
          hints: 0,
          first: move,
          last: 0,
        })
      }
    })
  }
  return result.map((p) => ({
    ...p,
    side: p.card.position.fen.split(' ')[1],
    fixed: (book['fixed_' + p.id] || 0) > p.last,
  }))
}

export const percent = (hits, count) => (count ? Math.round((hits * 100) / count) + '%' : '—')
export function stats(entries, side = 'all') {
  const rows = entries.filter((p) => side === 'all' || p.side === side)
  const hits = rows.reduce((acc, p) => acc + p.hits, 0)
  const total = rows.reduce((acc, p) => acc + p.total, 0)
  const issues = rows
    .filter((p) => p.weak && !p.fixed)
    .sort((a, b) => b.misses - a.misses || b.hints - a.hints || a.last - b.last)
  const variants = new Map()
  for (const p of rows) {
    for (const [id, [count, correct]] of Object.entries(p.byLine || {})) {
      const row = library.find((entry) => entry.id === id)
      if (!row || !count) continue
      const group = variants.get(id) || {
        id,
        name: row.o.name + ' · ' + row.v.name,
        total: 0,
        hits: 0,
        rows: [],
      }
      group.total += count
      group.hits += correct
      group.rows.push(p)
      variants.set(id, group)
    }
  }
  const ranking = [...variants.values()].sort(
    (a, b) => b.total - b.hits - (a.total - a.hits) || b.total - a.total,
  )
  return { rows, issues, ranking, total, hits }
}

export function trend(daily, side, now) {
  const history = dailyHistory(daily)
  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(now)
    date.setDate(date.getDate() - 6 + i)
    const key = dayKey(date)
    const [w, wa, b, ba] = history[key] || [0, 0, 0, 0]
    return {
      key,
      total: side === 'w' ? w : side === 'b' ? b : w + b,
      hits: side === 'w' ? wa : side === 'b' ? ba : wa + ba,
    }
  })
}
