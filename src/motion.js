export const indexOfCell = ([r, c]) => r * 8 + c

// Only consecutive plies carry piece identity across cells. A jump to a
// different line must never invent a trajectory for a like-looking piece.
export function arrange(position, previous) {
  const prior = previous?.position
  const forward = prior && position.previousFen === prior.fen
  const reverse = prior && prior.previousFen === position.fen
  const ply = forward ? position : reverse ? prior : null
  const moves = new Map()
  function pair(a, b) {
    moves.set(reverse ? a : b, reverse ? b : a)
  }
  if (ply) {
    pair(indexOfCell(ply.mf), indexOfCell(ply.mt))
    if (ply.changed.length === 4) {
      const row = ply.mt[0] * 8
      const short = ply.mt[1] === 6
      pair(row + (short ? 7 : 0), row + (short ? 5 : 3))
    }
  }
  let serial = previous?.serial ?? 0
  const pieces = []
  const occupied = new Set()
  position.board.flat().forEach((type, at) => {
    if (!type) return
    const from = moves.get(at) ?? at
    const old = previous?.pieces.find((p) => p.at === from && (type === p.type || moves.has(at)))
    if (old) occupied.add(old.id)
    pieces.push({
      id: old?.id ?? ++serial,
      at,
      type,
      moving: from !== at,
      promote: old && old.type !== type ? old.type : null,
      appear: !!prior && !old,
    })
  })
  const removed = previous?.pieces.filter((p) => !occupied.has(p.id)) ?? []
  // Keep the DOM in creation order, including the fading captured piece.
  const layers = pieces.concat(removed.map((p) => ({ ...p, gone: true }))).sort((a, b) => a.id - b.id)
  return { position, pieces, serial, removed, layers, capture: !!ply && !!forward && ply.capture }
}
