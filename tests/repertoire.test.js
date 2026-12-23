import { branchNotes } from '../src/branchNotes.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Chess } from 'chess.js'
import { OPENINGS } from '../src/openings.js'
import { examples } from '../src/examples.js'
import { guides } from '../src/guides.js'
import { forks } from '../src/forks.js'
import { flex } from '../src/flex.js'
import { decisions } from '../src/decisions.js'
import { units, positions } from '../src/practice.js'
import { origins } from '../src/origins.js'
import { findAnswer } from '../src/repertoire.js'

for (const o of OPENINGS) {
  test(o.id + ' · full PGN and critical positions', () => {
    const g = examples[o.id],
      game = new Chess()
    const seq = positions(g.moves)
    assert.ok(guides[o.id][1][g.ply])
    for (const n of Object.keys(guides[o.id][1])) assert.ok(seq[n], n)
    for (const line of [g.best, g.other]) positions(line, seq[g.ply].fen)
    positions(g.avoid, seq[g.ply - 1].fen)
    game.loadPgn(g.moves + ' ' + g.result, { strict: true })
    assert.equal(game.fen(), seq.at(-1).fen)
    assert.equal(game.header().Result, g.result)
  })
  for (const v of o.variations)
    test(o.id + '/' + v.id + ' · branches and decisions', () => {
      const id = o.id + '/' + v.id,
        d = forks[id]
      assert.equal(decisions[id].length, 5)
      assert.equal(d.branches.length, 3)
      assert.ok(d.branches.reduce((a, b) => a + b.frequency, 0) <= d.total)
      assert.ok(
        v.moves
          .map((x) => x.san)
          .join(' ')
          .startsWith(d.start + ' ' + d.branches[0].move),
      )
      for (const { move, answers } of d.branches) {
        assert.ok(branchNotes[o.id][move])
        const b = positions(d.start + ' ' + move).at(-1)
        assert.equal(b.fen.split(' ')[1], o.playAs[0])
        assert.ok(answers.length)
        for (const line of answers) {
          const target = positions(line, b.fen)[1]
          assert.equal(findAnswer(b.fen, answers, target.mf, target.mt), line)
        }
      }
    })
}
test('flexible answers are legal', () => {
  for (const [fen, lines] of Object.entries(flex)) for (const san of lines) positions(san, fen + ' 0 1')
})
test('opening exercises match original games', () => {
  for (const [game, seq] of Object.entries(origins))
    assert.equal(positions(seq).at(-1).fen, units.find((x) => x.game === game).fen)
})
import { errors } from '../src/errors.js'
import { errorNotes } from '../src/errorNotes.js'
for (const o of OPENINGS)
  test(o.id + ' · early mistake and prevention', () => {
    const g = errors[o.id],
      seq = positions(g.moves)
    assert.equal(seq.length, g.ply + 1)
    assert.ok(errorNotes[o.id].length > 100)
    assert.notEqual(g.url, examples[o.id].url)
    positions(g.best, seq.at(-1).fen)
    positions(g.other, seq.at(-1).fen)
    positions(g.avoid, seq.at(-2).fen)
  })
