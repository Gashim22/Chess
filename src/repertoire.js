import { positions } from './practice.js'
import { flex } from './flex.js'

export const sameMove = (p, from, to) => String(p.mf) === String(from) && String(p.mt) === String(to)
export function alternatives(position) {
  return flex[position.fen.split(' ').slice(0, 4).join(' ')] || []
}
export function findAnswer(fen, choices, from, to) {
  return choices.find((s) => sameMove(positions(s.split(' ')[0], fen)[1], from, to))
}
export function sanLabel(i, san) {
  return Math.ceil(i / 2) + (i % 2 ? '. ' : '… ') + san
}
