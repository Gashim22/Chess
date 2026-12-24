import { OPENINGS } from './openings.js'
import { buildPositions } from './chess.js'

export const library = OPENINGS.flatMap((o) =>
  o.variations.map((v) => ({
    o,
    v,
    id: o.id + '/' + v.id,
    color: o.playAs,
  })),
)
export const selectionKey = (id) => 'repertoire_' + id
export const primaryKey = (color) => 'primary_' + color
export function selectedLines(book, color) {
  const lines = library.filter((row) => row.color === color && book[selectionKey(row.id)] === true)
  const primary = book[primaryKey(color)]
  const index = lines.findIndex((row) => row.id === primary)
  if (index > 0) lines.unshift(...lines.splice(index, 1))
  return lines
}
export function toggleLine(book, row) {
  const key = selectionKey(row.id)
  const add = !book[key]
  const patch = { [key]: add }
  const current = selectedLines(book, row.color)
  if (!current.length || (!add && current[0].id === row.id))
    patch[primaryKey(row.color)] = add ? row.id : current[1]?.id || ''
  return patch
}

// chess.js emits the en passant square only if a legal capture exists.
export const positionKey = (fen) => fen.split(' ').slice(0, 4).join(' ')
const cache = new WeakMap()
export function linePositions(v) {
  if (!cache.has(v)) cache.set(v, buildPositions(v.moves))
  return cache.get(v)
}

// A position can have several prepared replies. Each points to a finite
// suffix of the source line, not a recursive walk over a cyclic graph.
export function replyIndex(rows, color) {
  const index = new Map()
  for (const row of rows) {
    if (row.color !== color) continue
    const seq = linePositions(row.v)
    for (let i = 0; i < seq.length - 1; i++) {
      const { fen } = seq[i]
      if (fen.split(' ')[1] !== color[0]) continue
      const key = positionKey(fen)
      if (!index.has(key)) index.set(key, [])
      index.get(key).push({ row, i, next: seq[i + 1] })
    }
  }
  return index
}

export function preparedReply(index, position, from, to, history) {
  const choices = index.get(positionKey(position.fen)) || []
  const match = choices.find(({ next }) => String(next.mf) === String(from) && String(next.mt) === String(to))
  if (!match) return null
  const { row, i } = match
  const source = linePositions(row.v)
  const suffix =
    source[i].fen === position.fen
      ? source.slice(i + 1)
      : buildPositions(row.v.moves.slice(i), position.fen).slice(1)
  const previous = new Set(history.map((p) => positionKey(p.fen)))
  if (suffix.some((p) => previous.has(positionKey(p.fen)))) return null
  return { row, suffix }
}
