import { test } from 'node:test'
import assert from 'node:assert/strict'
import { act, begin, cardFor, currentCard, makeDeck, summary, updateReview } from '../src/daily.js'
import { validDaily } from '../src/dailySchema.js'
import { prepare, units, key } from '../src/practice.js'

const now = 1800000000000
const day = 86400000
const first = () => 0
const initial = () => begin({}, 3, now, first)
const click = (state, deck, random = first) => {
  const { next } = currentCard(deck, state.run).options[0]
  return act(state, deck, { type: 'move', from: next.mf, to: next.mt }, now, random)
}
const next = (state, deck) => act(state, deck, { type: 'next' }, now)

test('Все длительности, стартовый набор и запуск по выбранным линиям', () => {
  for (const minutes of [3, 5, 10]) {
    for (const book of [{}, { 'repertoire_sicilian/dragon': true }]) {
      let d = begin(book, minutes, now, first)
      const deck = makeDeck(d.run.ids)
      assert.equal(d.run.queue.length, minutes * 2)
      if (Object.keys(book).length) assert.deepEqual(d.run.ids, ['sicilian/dragon'])
      else assert.ok(deck.size)
      while (!d.run.ended) {
        assert.ok(validDaily(d))
        const solved = click(d, deck)
        assert.equal(click(solved, deck), solved)
        assert.ok(validDaily(solved))
        d = next(JSON.parse(JSON.stringify(solved)), deck)
        assert.ok(d.run.answers.length <= minutes * 2)
      }
      assert.equal(summary(d).independent, minutes * 2)
    }
  }
})
test('Ошибка и подсказка остаются после паузы, повтор через две позиции не удлиняет интервал', () => {
  let d = initial()
  const deck = makeDeck([])
  const id = d.run.queue[0].id
  const wrong = [
    [0, 0],
    [0, 1],
  ]
  d = act(d, deck, { type: 'move', from: wrong[0], to: wrong[1] }, now)
  d = act(d, deck, { type: 'hint' }, now)
  d = click(JSON.parse(JSON.stringify(d)), deck)
  assert.deepEqual(d.run.answers[0].first, wrong)
  assert.ok(d.run.answers[0].hint)
  assert.equal(d.run.queue[3].id, id)
  while (!d.run.ended) {
    d = next(d, deck)
    if (!d.run.ended) d = click(d, deck)
  }
  assert.equal(summary(d).recovered, 1)
  assert.equal(summary(d).errors, 1)
  assert.equal(summary(d).hints, 1)
  assert.equal(d.reviews[id].due, now + day)
  assert.equal(d.reviews[id].attempts, 2)
  assert.equal(begin({ daily: d }, 3, now + day, first).run.queue[0].id, id)
})
test('Подготовленные ответы принимаются, случайное продолжение сохраняется', () => {
  const deck = makeDeck([])
  const id = [...deck.keys()].find((id) => deck.get(id).options.some(({ next }) => next.san === 'Nxd4'))
  const d = initial()
  d.run.queue[0] = { id }
  const a = click(d, deck, first)
  const b = click(d, deck, () => 0.999)
  assert.notEqual(a.run.queue[1].id, b.run.queue[1].id)
  for (const solved of [a, b]) {
    const after = next(JSON.parse(JSON.stringify(solved)), deck)
    assert.equal(currentCard(deck, after.run).position.previousFen, deck.get(id).options[0].next.fen)
  }
  const white = makeDeck(['spanish/closed', 'london/classical'])
  const start = [...white.entries()].find(([, card]) => card.options.length === 2)
  d.run.queue[0] = { id: start[0] }
  for (const { next: target } of start[1].options) {
    const solved = act(d, white, { type: 'move', from: target.mf, to: target.mt }, now)
    assert.equal(solved.run.current.san, target.san)
  }
})
test('Окончание времени оставляет текущую задачу и не записывает поражение', () => {
  const d = initial(),
    deck = makeDeck([])
  d.run.elapsed = 180001
  assert.equal(next(d, deck), d)
  const final = next(click(d, deck), deck)
  assert.equal(final.run.ended, now)
  assert.equal(summary(final).independent, 1)
  assert.equal(act(final, deck, { type: 'hint' }, now), final)
})
test('Просроченная ошибка Практикума возвращает нужную позицию, не меняя урок', () => {
  const unit = units.find((u) => u.id === 'scotch')
  const book = {
    [key(unit.id)]: {
      due: now - 1,
      assisted: true,
      first: {
        2: [
          [1, 0],
          [2, 0],
        ],
      },
    },
  }
  const d = begin(book, 3, now, first)
  assert.equal(d.run.queue[0].id, 't/scotch/1')
  assert.equal(cardFor(makeDeck([]), 't/scotch/1').position.fen, prepare(unit).decisions[1].position.fen)
  assert.equal(book[key(unit.id)].due, now - 1)
})
test('Интервалы 1, 3, 7, 14, 30 дней и сброс после помощи', () => {
  let r
  let t = now
  for (const interval of [1, 3, 7, 14, 30, 30]) {
    r = updateReview(r, {}, t)
    assert.equal(r.due, t + day * interval)
    t = r.due
  }
  assert.equal(updateReview(r, { hint: true }, t).due, t + day)
})
