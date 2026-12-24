import test from 'node:test'
import assert from 'node:assert/strict'
import {
  library,
  linePositions,
  positionKey,
  preparedReply,
  replyIndex,
  selectedLines,
  toggleLine,
} from '../src/repertoireIndex.js'
import { positions } from '../src/practice.js'
import { plans } from '../src/plans.js'

const row = (id) => library.find((item) => item.id === id)
test('Выбор и замена главной линии независимы для двух цветов', () => {
  let book = {}
  const change = (id) => {
    book = { ...book, ...toggleLine(book, row(id)) }
  }
  change('scotch/classical')
  change('spanish/closed')
  change('sicilian/najdorf')
  assert.equal(selectedLines(book, 'white')[0].id, 'scotch/classical')
  change('scotch/classical')
  assert.equal(selectedLines(book, 'white')[0].id, 'spanish/closed')
  assert.equal(selectedLines(book, 'black')[0].id, 'sicilian/najdorf')
  change('spanish/closed')
  assert.deepEqual(selectedLines(book, 'white'), [])
})
test('Каждая линия легальна, имеет план и все ответы за нужный цвет', () => {
  assert.equal(new Set(library.map((x) => x.id)).size, library.length)
  for (const color of ['white', 'black']) {
    const index = replyIndex(library, color)
    for (const entry of library.filter((x) => x.color === color)) {
      const seq = linePositions(entry.v)
      assert.ok(plans[entry.id], entry.id)
      assert.equal(seq.length, entry.v.moves.length + 1)
      for (let i = 0; i < seq.length - 1; i++) {
        const entries = index.get(positionKey(seq[i].fen)) || []
        assert.equal(
          entries.some((item) => item.row === entry && item.i === i),
          seq[i].fen.split(' ')[1] === color[0],
        )
      }
    }
  }
})
test('Перестановка ходов сохраняет доступ к вариантам при разных счётчиках FEN', () => {
  const seq = positions('Nf3 d5 d4 Nf6')
  const src = linePositions(row('london/classical').v)
  assert.equal(positionKey(seq[4].fen), positionKey(src[4].fen))
  const idx = replyIndex([row('london/classical')], 'white')
  const reply = preparedReply(idx, seq[4], src[5].mf, src[5].mt, seq)
  assert.equal(reply.suffix[0].previousFen, seq[4].fen)
  assert.equal(reply.suffix[0].san, 'Bf4')
  assert.equal(positionKey(reply.suffix.at(-1).fen), positionKey(src.at(-1).fen))
  assert.equal(preparedReply(idx, seq[4], src[5].mf, src[5].mt, [...seq, src[5]]), null)
})
test('Права на рокировку, очередь и допустимое взятие на проходе разделяют позиции', () => {
  const fen = positions('e4 a6 e5 d5').at(-1).fen
  assert.ok(fen.includes(' d6 '))
  for (const changed of [fen.replace(' d6 ', ' - '), fen.replace('KQkq', 'KQ'), fen.replace(' w ', ' b ')])
    assert.notEqual(positionKey(fen), positionKey(changed))
})
test('Из испанской партии можно перейти только в выбранную шотландскую', () => {
  const seq = linePositions(row('spanish/closed').v)
  const target = linePositions(row('scotch/classical').v)[5]
  const pick = (rows) =>
    preparedReply(replyIndex(rows, 'white'), seq[4], target.mf, target.mt, seq.slice(0, 5))
  assert.equal(pick([row('spanish/closed')]), null)
  assert.equal(pick([row('spanish/closed'), row('scotch/classical')]).row.id, 'scotch/classical')
})
