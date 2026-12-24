// Optional independent offline cross-check using PGNs, Lichess puzzle JSON and ECO TSVs.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { Chess } from 'chess.js'
import { units, prepare } from '../src/practice.js'
import { examples } from '../src/examples.js'
import { errors } from '../src/errors.js'
import { linePositions, library, positionKey } from '../src/repertoireIndex.js'

const read = (name) => readFileSync(join(process.argv[2], name), 'utf8')
const eco = new Map()
for (const letter of 'abcde') {
  for (const row of read(letter + '.tsv')
    .trim()
    .split('\n')
    .slice(1)) {
    const [code, , pgn] = row.split('\t')
    const g = new Chess()
    g.loadPgn(pgn)
    eco.set(positionKey(g.fen()), code)
  }
}
for (const { v, id } of library) {
  const codes = linePositions(v)
    .map((p) => eco.get(positionKey(p.fen)))
    .filter(Boolean)
  assert.equal(codes.at(-1), v.eco, id)
}
let sources = 0,
  puzzles = 0
for (const entry of [...Object.values(examples), ...Object.values(errors), ...units.filter((u) => u.game)]) {
  const id = entry.url.match(/org\/(?:game\/)?(\w+)/)[1]
  const g = new Chess()
  g.loadPgn(read(id + '.pgn'))
  sources++
  if (entry.moves) {
    assert.equal(g.history().slice(0, entry.moves.split(' ').length).join(' '), entry.moves, id)
    if (entry.result) {
      assert.equal(g.header().Result, entry.result)
      assert.equal(g.header().WhiteElo, String(entry.white))
      assert.equal(g.header().BlackElo, String(entry.black))
      assert.equal(g.history().join(' '), entry.moves)
    }
    continue
  }
  const move = g.history({ verbose: true })[Number(entry.url.split('#')[1]) - 1]
  assert.equal(move.before, entry.fen, id)
  assert.equal(move.san, entry.start, id)
  const { game, puzzle } = JSON.parse(read('puzzle-' + entry.game + '.json'))
  assert.equal(game.id, id)
  const { main } = prepare(entry)
  const replay = new Chess(main[0].fen)
  const expected = main.slice(1).map((p) => replay.move(p.san).lan)
  assert.deepEqual(puzzle.solution, expected, entry.game)
  puzzles++
}
console.log({ lines: library.length, sources, puzzles })
