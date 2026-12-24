import test from 'node:test'
import assert from 'node:assert/strict'
import { positions } from '../src/practice.js'
import { controlledByLastMove } from '../src/chess.js'
import { arrange } from '../src/motion.js'

const id = (frame, cell) => frame.pieces.find((p) => p.at === cell)?.id

test('Рокировки обоих цветов перемещают две исходные фигуры, включая возврат', () => {
  const seq = positions('O-O O-O-O', 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1')
  const start = arrange(seq[0])
  const white = arrange(seq[1], start)
  const black = arrange(seq[2], white)
  assert.equal(id(white, 62), id(start, 60))
  assert.equal(id(white, 61), id(start, 63))
  assert.equal(id(black, 2), id(start, 4))
  assert.equal(id(black, 3), id(start, 0))
  const back = arrange(seq[0], arrange(seq[1], black))
  assert.deepEqual(
    back.pieces.map((p) => p.id),
    start.pieces.map((p) => p.id),
  )
})
test('При взятии и взятии на проходе исчезает именно взятая пешка', () => {
  for (const [line, cell] of [
    ['e4 d5 exd5', 27],
    ['e4 a6 e5 d5 exd6', 27],
  ]) {
    const [a, b] = positions(line).slice(-2)
    const before = arrange(a)
    const after = arrange(b, before)
    assert.equal(after.removed.length, 1)
    assert.equal(after.removed[0].at, cell)
    assert.equal(after.capture, true)
    const back = arrange(a, after)
    assert.equal(back.pieces.length, 32)
    assert.equal(new Set(back.pieces.map((p) => p.id)).size, 32)
  }
})
test('Превращение и отмена сохраняют идентичность фигуры', () => {
  for (const type of 'QRBN') {
    const [a, b] = positions('a8=' + type, '8/P6k/8/8/8/8/8/4K3 w - - 0 1')
    const start = arrange(a)
    const end = arrange(b, start)
    assert.equal(id(end, 0), id(start, 8))
    assert.equal(end.pieces[0].promote, 'wp')
    assert.equal(arrange(a, end).pieces[0].promote, 'w' + type.toLowerCase())
  }
})
test('Скачок между вариантами не создаёт вымышленного хода', () => {
  const a = arrange(positions('e4 e5').at(-1))
  const b = arrange(positions('d4 d5').at(-1), a)
  assert.equal(b.pieces.filter((p) => p.moving).length, 0)
  assert.equal(b.removed.length, 4)
})
test('Контроль пешки, защищённые поля коня и шах в исходном FEN', () => {
  assert.deepEqual(controlledByLastMove(positions('e4 e6').at(-1)), [27, 29])
  assert.deepEqual(controlledByLastMove(positions('Nf3').at(-1)), [28, 30, 35, 39, 51, 55, 60, 62])
  assert.ok(positions('Kd2', 'k3r3/8/8/8/8/8/8/4K3 w - - 0 1')[0].check)
})

test('Порядок узлов фигур сохраняется при ходе, взятии, рокировке и отмене', () => {
  const seq = positions('e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 dxc6 O-O')
  let frame = arrange(seq[0])
  for (const position of [...seq.slice(1), ...seq.slice(0, -1).reverse()]) {
    const next = arrange(position, frame)
    const ids = (x) => x.layers.map((p) => p.id)
    const old = ids(frame),
      current = ids(next)
    assert.equal(new Set(current).size, current.length)
    assert.deepEqual(
      current.filter((x) => old.includes(x)),
      old.filter((x) => current.includes(x)),
    )
    frame = next
  }
})
