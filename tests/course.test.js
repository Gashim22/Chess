import test from 'node:test'
import assert from 'node:assert/strict'
import { Chess } from 'chess.js'
import { units, sections, prepare, solvedPatch, restart, key } from '../src/practice.js'
import { OPENINGS } from '../src/openings.js'
import { plans } from '../src/plans.js'
import { buildPositions } from '../src/chess.js'

test('all final diagrams have plans for both sides', () => {
  for (const o of OPENINGS)
    for (const v of o.variations) {
      buildPositions(v.moves)
      assert.equal(plans[o.id + '/' + v.id]?.filter(Boolean).length, 3, v.id)
    }
})
test('practice syllabus and stable chapter links', () => {
  assert.equal(new Set(units.map((u) => u.id)).size, units.length)
  assert.equal(sections[0][1].length, 10)
  for (const name of ['scotch', 'french', 'english', 'pirc']) {
    assert.equal(sections[0][1].filter((x) => x.id.startsWith(name + '-')).length, 2)
  }
  assert.equal(units.filter((u) => u.game).length, 27)
  assert.equal(units.filter((u) => prepare(u).decisions.some((d) => d.branch)).length, 4)
})
for (const item of units)
  test(item.id, () => {
    const { main, decisions, lines, count } = prepare(item)
    assert.ok(count >= 2)
    if (item.game) {
      assert.match(item.url, /^https:\/\/lichess\.org\/game\//)
      const b = new Chess(item.fen)
      b.move(item.start, { strict: true })
      assert.equal(b.fen(), main[0].fen)
    } else {
      assert.equal(item.prompts.length, count)
      assert.equal(item.hints.length, count)
    }
    for (const [, line] of lines) {
      const game = new Chess(main[0].fen)
      assert.equal(line[0].fen, main[0].fen)
      for (const p of line.slice(1)) {
        assert.ok(!game.isGameOver())
        const m = game.move(p.san, { strict: true })
        assert.equal(m.san, p.san)
        assert.equal(game.fen(), p.fen)
      }
    }
    for (const { position, target } of decisions) {
      const game = new Chess(position.fen)
      assert.equal(game.turn(), new Chess(main[0].fen).turn())
      const actions = game
        .moves({ verbose: true })
        .filter(
          (m) =>
            m.from === 'abcdefgh'[target.mf[1]] + (8 - target.mf[0]) &&
            m.to === 'abcdefgh'[target.mt[1]] + (8 - target.mt[0]),
        )
      assert.deepEqual(
        actions.map((m) => m.san),
        [target.san],
      )
    }
  })
test('new positions do not inherit stale solved steps, review intervals remain 1/3/7', () => {
  const old = { course_fork: { done: true, step: 2 } }
  assert.equal(old[key('fork')], undefined)
  const day = 86400000
  let s = { first: { 1: 'x' } }
  for (const n of [1, 3, 7, 7]) {
    s = restart({ ...s, ...solvedPatch(s, 3, 3, 0) })
    assert.equal(s.completed, true)
    assert.equal(s.first[1], 'x')
    assert.equal(solvedPatch({ ...s, assisted: true }, 3, 3, 0).due, day)
    assert.equal(solvedPatch({ interval: s.interval - 1 }, 3, 3, 0).due, n * day)
  }
})
