import { buildPositions } from './chess.js'
import { games } from './practiceGames.js'
import { course, groups } from './course.js'
import { challenges } from './challenges.js'
import { routes } from './routes.js'
import { strategyPractice } from './strategyPractice.js'

function puzzle([id, name, game, prompt, hint, why, compare]) {
  const [fen, sequence, url, other, reply] = games[game]
  const [start, ...moves] = sequence.split(' ')
  return { id, name, game, url, fen, start, line: moves.join(' '), other, reply, prompt, hint, why, compare }
}
const migrated = challenges.map(puzzle)
const lessons = course.map(puzzle)
export const units = [...migrated, ...lessons, ...strategyPractice].map((item) => {
  const route = routes[item.id]
  return route ? { ...item, name: route[2] } : item
})
export const sections = groups.map((label, i) => [
  label,
  units.filter((item) => {
    if (routes[item.id]) return false
    if (migrated.some((x) => x.id === item.id)) return i === 1
    const index = lessons.findIndex((x) => x.id === item.id)
    return (item.group ?? Math.min(2, Math.floor(index / 5))) === i
  }),
])
export function tasksFor(opening, variation) {
  return units.filter(({ id }) => {
    const route = routes[id]
    return route && route[0] === opening && (!route[1] || route[1] === variation)
  })
}

export function positions(sequence, fen) {
  const first = fen?.split(' ')[1] === 'b' ? 1 : 0
  return buildPositions(
    sequence.split(' ').map((san, i) => ({ san, color: (first + i) % 2 ? 'b' : 'w' })),
    fen,
  )
}

// Require another decision only when the alternative defence has a clear response.
const specificGoals = {
  '00MDy': {
    2: 'Продолжи прорыв на королевском фланге. Создай проходную за два хода с учётом ответного взятия.',
  },
  '00Nay': { 1: 'Поставь ферзя и ладью на одну линию с угрозой королю. Рассчитай защиту ладьёй.' },
  '002Uy': { 1: 'Перейди с шахом в выигранное пешечное окончание. Сначала посчитай оппозицию.' },
  '00UI2': { 1: 'Начни с пешечного размена, чтобы открыть линию d с темпом на короля e6.' },
}
const secondDefence = new Set(['04eRe', '0Cvif', '00iQC', '01UPC'])
const resistance = {
  '01UPC': 'Qd5 Qe4 Qxe4 Rxe4 Bxe4 f3 Bh7',
  '0Qgky': 'Nxd4 Qxd4 Bf6 Qd2 Bxa1 Ba3 Bf6 Bxf8 Qxf8',
  '0F0NJ': 'Bxf7+ Kxf7 Ng5+ Kg8 Ne6 Ne5 Nxd8 Rxd8',
  '00UI2': 'fxe4 dxe4 Nxe4 fxe4 Rd6+ Kf5 Rxa6',
  '002Uy': 'Rxc3+ Kxc3 Kxa4 Kc2 Ka3 Kc3 b5',
  '00Ac7': 'a7 Rd8 Re3 Ke8 Rxa3 Ra8 Kc2',
  '00Bg0': 'Rxf5+ Kxf5 a4 f4 a3 Ke4 a2 Ke3 a1=Q',
}
const continuations = {
  '00Ar2': 'Bxf4 Nxf4 Qg5 Nfd5 Nf3+ Kh1 Nxd2',
  '00iQC': 'Rb1 Rb7 Ba7+ Kc8 Qxc6+ Qc7 Qe8+ Qd8 Rc1+ Rc7 Rxc7+ Kxc7',
  '01UPC': 'Qd5 Qh8+ Ke7 f3 Rxh8 Rxd3 Qc5+',
  '00VNr': 'Bxd4 Rxf6 Bxf6 Bxa7 b6 c3 Ra8 Bxb6 cxb6',
  '002Uy': 'Rxc3+ Kxc3 Kxa4 Kb2 Kb4 Kc2 Ka3 Kc3 b5',
  '08dVM': 'Kh5 Kf5 Kxh6 Kf6 Kh5 a6 Kh6',
  '0BDHx': 'Kxg5 Rg2+ Kf5 Kf7 Ke4 Kg6 Kf3 Rb2 Kg3',
}
export function prepare(unit) {
  const initial = positions(unit.start, unit.fen).at(-1)
  const main = positions(unit.line, initial.fen)
  main[0] = initial
  const lines = [
    ['Решение', main],
    ['Другой первый ход', positions(unit.other, initial.fen)],
  ]
  if (unit.reply) lines.push(['Другой ответ', positions(main[1].san + ' ' + unit.reply, initial.fen)])
  if (resistance[unit.game]) lines.push(['Упорная защита', positions(resistance[unit.game], initial.fen)])
  if (continuations[unit.game]) lines.push(['Продолжение', positions(continuations[unit.game], initial.fen)])
  const decisions = []
  for (let i = 1; i < main.length; i += 2)
    decisions.push({ position: main[i - 1], target: main[i], goal: specificGoals[unit.game]?.[(i + 1) / 2] })
  if (secondDefence.has(unit.game)) {
    const alternate = lines[2][1]
    decisions.push({ position: alternate[2], target: alternate[3], branch: true })
  }
  return { main, lines, decisions, count: decisions.length, black: initial.fen.split(' ')[1] === 'b' }
}

export const key = (id) => 'practice_v3_' + id
export function restart(saved) {
  return { step: 0, completed: saved.completed, first: saved.first, interval: saved.interval }
}
export function solvedPatch(saved, step, count, now) {
  if (step !== count) return { done: false }
  const interval = saved.assisted ? 0 : Math.min((saved.interval ?? -1) + 1, 2)
  return { done: true, completed: true, interval, due: now + [1, 3, 7][interval] * 86400000 }
}
