import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Chess } from 'chess.js'
import { library, linePositions } from '../src/repertoireIndex.js'
import { positions, units, prepare } from '../src/practice.js'
import { forks } from '../src/forks.js'
import { examples } from '../src/examples.js'

const at = (id, ply = -1) => new Chess(linePositions(library.find((r) => r.id === id).v).at(ply).fen)
const file = (g, x) =>
  g
    .board()
    .flat()
    .filter((p) => p?.type === 'p' && p.square[0] === x)
    .map((p) => p.square)

test('Тарраш и Винавер — полуоткрытые линии и препятствия', () => {
  const t = at('french/tarrasch')
  assert.deepEqual(file(t, 'e'), ['e6'])
  assert.deepEqual(file(t, 'f'), ['f2'])
  assert.deepEqual(file(t, 'd'), ['d5', 'd4'])
  assert(t.attackers('e4', 'b').includes('f6'))
  const w = at('french/winawer')
  assert.deepEqual(file(w, 'c'), ['c2'])
  assert.equal(w.get('c7').type, 'q')
  assert.equal(w.get('c6').type, 'n')
  assert(!w.attackers('c2', 'b').includes('c7'))
})

test('Лондон — слон уже вышел за цепь, второй слон получает диагональ', () => {
  const g = new Chess(positions(forks['london/vs_kid'].start + ' c6 e3').at(-1).fen)
  assert.deepEqual(g.get('f4'), { type: 'b', color: 'w' })
  assert(g.attackers('d3', 'w').includes('f1'))
  assert(g.attackers('d4', 'w').includes('e3'))
})

test('Каталонское начало — после размена на e4 доступно взятие ферзём', () => {
  const g = at('catalan/closed')
  g.move('Nxe4', { strict: true })
  assert.equal(g.move('Qxe4', { strict: true }).from, 'c2')
})

test('Пирц — шах при превращении, текущая и будущая позиции различаются', () => {
  const seq = positions(examples.pirc.moves)
  assert.equal(seq[63].board[5][4], 'bp')
  assert.equal(seq[67].san, 'g3')
  assert.equal(seq[68].san, 'e1=Q+')
  assert(seq[68].check)
})

test('Эталонные окончания — ответ совпадает с единственным сохраняющим оценку ходом таблиц', () => {
  const expected = {
    opposition: ['Rxc3+', 'Kxa4', 'Kb4'],
    queen: ['Rxf5+', 'a4', 'a3', 'a2'],
    'rook-draw': ['Kxg5', 'Kf5'],
  }
  for (const [id, moves] of Object.entries(expected)) {
    const { decisions } = prepare(units.find((u) => u.id === id))
    assert.deepEqual(
      decisions.map((q) => q.target.san),
      moves,
    )
  }
})
