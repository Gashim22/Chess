import test from 'node:test'
import assert from 'node:assert/strict'
import { pairs, scenario } from '../src/comparisons.js'
import { positionsFor, stats, trend } from '../src/insights.js'
import { act, begin, makeDeck, currentCard, dailyHistory } from '../src/daily.js'
import { validDaily } from '../src/dailySchema.js'
import { key } from '../src/practice.js'

const now = new Date(2026, 4, 10, 12).getTime()
function solve(state, at = now) {
  const deck = makeDeck(state.run.ids)
  const { next } = currentCard(deck, state.run).options[0]
  return act(state, deck, { type: 'move', from: next.mf, to: next.mt }, at)
}

test('Десять разных позиций, два легальных продолжения и пояснения', () => {
  const seen = new Set()
  for (const pair of pairs) {
    for (const i of [0, 1]) {
      const { item, lines, root } = scenario(pair, i)
      assert.ok(item.ideas[item.correct] && item.feedback && item.why && item.compare)
      assert.ok(!seen.has(root.fen))
      seen.add(root.fen)
      assert.notEqual(lines[0][1].san, lines[1][1].san)
      for (const seq of lines) {
        assert.equal(seq[1].previousFen, root.fen)
        assert.ok(seq.length >= 4)
      }
    }
  }
  assert.equal(seen.size, 10)
})
test('Динамика сохраняется между занятиями, помощь и повтор не повышают процент', () => {
  const book = { 'repertoire_scotch/classical': true }
  const a = solve(begin(book, 3, now))
  const later = now + 86400000
  let b = begin({ daily: a, 'repertoire_french/advance': true }, 5, later)
  b = act(b, makeDeck(b.run.ids), { type: 'hint' }, later)
  b = solve(b, later)
  b.run.queue[0].retry = true
  b.run.current = {}
  b = solve(b, later)
  const rows = positionsFor({ daily: b })
  assert.equal(stats(rows, 'w').hits, 1)
  assert.equal(stats(rows, 'b').total, 1)
  assert.equal(stats(rows).issues.length, 1)
  assert.equal(stats(rows).total, 2)
  assert.deepEqual(
    trend(b, 'all', later)
      .slice(-2)
      .map((t) => [t.hits, t.total]),
    [
      [1, 1],
      [0, 1],
    ],
  )
  assert.ok(validDaily(b))
  assert.equal(trend(b, 'b', later)[5].total, 0)
  assert.ok(!validDaily({ ...b, history: { '2026-05-10': [0, 1, 0, 0] } }))
})
test('Старый профиль восстанавливает только подтверждённые даты', () => {
  const d = solve(begin({}, 3, now))
  delete d.history
  assert.equal(Object.keys(dailyHistory(d)).length, 1)
  assert.deepEqual(dailyHistory(d), dailyHistory(begin({ daily: d }, 5, now)))
  assert.equal(trend(undefined, 'all', now).length, 7)
})
test('Старые общие позиции не приписываются одной из линий', () => {
  const start = makeDeck(['scotch/classical']).keys().next().value
  const list = positionsFor({
    daily: { reviews: { [start]: { attempts: 3, independent: 2, weak: true, last: now } } },
  })
  assert.equal(stats(list).total, 3)
  assert.equal(stats(list).ranking.length, 0)
})
test('Ошибка Практикума восстанавливается отдельно от ежедневной статистики', () => {
  const book = {
    [key('scotch')]: {
      first: {
        2: [
          [0, 0],
          [0, 1],
        ],
      },
    },
  }
  const data = stats(positionsFor(book))
  assert.equal(data.issues.length, 1)
  assert.equal(data.issues[0].id, 't/scotch/1')
  assert.equal(data.total, 0)
  assert.equal(stats(positionsFor({ ...book, 'fixed_t/scotch/1': now })).issues.length, 0)
})
