import { library, linePositions, positionKey, replyIndex, selectedLines } from './repertoireIndex.js'
import { units, prepare, key } from './practice.js'
import { sameMove } from './repertoire.js'

export const durations = [3, 5, 10]
const day = 86400000
const intervals = [1, 3, 7, 14, 30]
const starter = ['scotch/classical', 'scotch/schmidt', 'french/tarrasch', 'french/advance']
const openingId = (pos) => 'o/' + positionKey(pos.fen)
const taskId = (unit, i) => 't/' + unit.id + '/' + i
const prepared = new Map()
function lesson(unit) {
  if (!prepared.has(unit)) prepared.set(unit, prepare(unit))
  return prepared.get(unit)
}

export function selection(book) {
  return ['white', 'black'].flatMap((color) => selectedLines(book, color).map((row) => row.id))
}

// Freeze the repertoire for a session, including after a reload or a change of favourite.
export function makeDeck(ids) {
  const rows = (ids.length ? ids : starter).map((id) => library.find((row) => row.id === id)).filter(Boolean)
  const deck = new Map()
  for (const color of ['white', 'black']) {
    for (const [fen, options] of replyIndex(rows, color)) {
      const { row, i } = options[0]
      deck.set('o/' + fen, { position: linePositions(row.v)[i], options })
    }
  }
  return deck
}

export function cardFor(deck, id) {
  if (deck.has(id)) return deck.get(id)
  if (!id.startsWith('t/')) return null
  const [, name, step] = id.split('/')
  const unit = units.find((item) => item.id === name)
  if (!unit) return null
  const i = Number(step)
  const decision = lesson(unit).decisions[i]
  if (!decision) return null
  return {
    position: decision.position,
    options: [{ next: decision.target, i, unit }],
    prompt:
      decision.goal ||
      unit.prompts?.[i] ||
      (i === 0 ? unit.prompt : 'Найди продолжение после ' + decision.position.san + '.'),
  }
}

function exerciseCards(book, reviews) {
  const tasks = []
  for (const unit of units) {
    const old = book[key(unit.id)] ?? book['course_' + unit.id]
    let i = 0,
      weak = !!old?.assisted
    // Revisit the actual missed decision even when it was several moves into the lesson.
    if (old?.first) {
      const missed = lesson(unit).decisions.findIndex(({ target }, index) => {
        const move = old.first[index + 1]
        return Array.isArray(move) && !sameMove(target, ...move)
      })
      if (missed >= 0) {
        i = missed
        weak = true
      }
    }
    const id = taskId(unit, i)
    tasks.push({ id, due: old?.due, weak })
    for (const prior of Object.keys(reviews)) {
      if (prior !== id && prior.startsWith('t/' + unit.id + '/')) tasks.push({ id: prior })
    }
  }
  return tasks
}

export function dayKey(at) {
  const d = new Date(at)
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
}

function addDay(history, answer, side) {
  if (answer.retry) return history
  const key = dayKey(answer.at)
  // White attempts, white unaided, black attempts, black unaided.
  const counts = [...(history[key] || [0, 0, 0, 0])]
  const i = side === 'w' ? 0 : 2
  counts[i]++
  if (!answer.hint && !answer.wrong) counts[i + 1]++
  return { ...history, [key]: counts }
}

// Older books only retained timestamps for the last session.
export function dailyHistory(daily) {
  if (daily?.history) return daily.history
  let history = {}
  for (const answer of daily?.run.answers || []) {
    const side = answer.id.startsWith('o/')
      ? answer.id.split(' ')[1]
      : cardFor(new Map(), answer.id)?.position.fen.split(' ')[1]
    if (side) history = addDay(history, answer, side)
  }
  return history
}

export function begin(book, minutes, now = Date.now(), random = Math.random) {
  const ids = selection(book)
  const deck = makeDeck(ids)
  const reviews = book.daily?.reviews || {}
  const openings = Array.from(deck, ([id, card]) => ({ id, early: card.options[0].i < 4 }))
  const pool = [...openings, ...exerciseCards(book, reviews)].map((item) => {
    const record = reviews[item.id]
    const due = record?.due ?? item.due
    const weak = record ? record.weak : item.weak
    const priority =
      due <= now ? (weak ? 0 : 1) : due ? 6 : weak ? 2 : item.early ? 4 : item.id.startsWith('o/') ? 3 : 5
    return { ...item, priority, due, rand: random() }
  })
  pool.sort((a, b) => a.priority - b.priority || (a.due || 0) - (b.due || 0) || a.rand - b.rand)
  const queue = pool.slice(0, minutes * 2).map(({ id, priority }) => ({ id, due: priority < 2 }))
  return {
    history: dailyHistory(book.daily),
    reviews,
    run: { minutes, ids, elapsed: 0, queue, answers: [], current: {}, started: now },
  }
}

export function expired(run) {
  return run.elapsed >= run.minutes * 60000
}
export function finished(run) {
  return run.ended !== undefined
}
export function isLast(run) {
  return run.queue.length === 1 || expired(run)
}

export function updateReview(previous, answer, now) {
  const weak = !!(answer.hint || answer.wrong)
  // Rehearsal in the same interval cannot promote a card ahead of schedule.
  if (!weak && previous?.due > now) return { ...previous, last: now }
  const level = weak ? 0 : Math.min((previous?.level ?? -1) + 1, intervals.length - 1)
  return { weak, level, due: now + intervals[level] * day, last: now }
}

function continuation(matches, run, deck, random) {
  if (
    run.queue.length < 2 ||
    run.queue[0].retry ||
    run.queue[0].follow ||
    run.queue[1].due ||
    run.queue[1].retry
  )
    return
  const replies = new Map()
  for (const { row, i } of matches) {
    if (!row || !row.v.moves[i + 2]) continue
    const position = linePositions(row.v)[i + 2]
    const id = openingId(position)
    if (!deck.has(id) || run.answers.some((a) => a.id === id)) continue
    replies.set(id, { id, follow: true, source: row.id, ply: i + 2 })
  }
  return [...replies.values()][Math.floor(random() * replies.size)]
}

export function currentCard(deck, run) {
  const item = run.queue[0]
  const card = cardFor(deck, item.id)
  if (!card || !item.follow) return card
  const row = library.find((r) => r.id === item.source)
  const pos = row && linePositions(row.v)[item.ply]
  return pos && openingId(pos) === item.id ? { ...card, position: pos } : card
}

// One action yields one snapshot. Moving the cursor and recording the review
// never require two separate writes.
export function act(daily, deck, action, now, random = Math.random) {
  const { run, reviews } = daily
  if (finished(run)) return daily
  const item = run.queue[0]
  const current = run.current
  const change = (patch) => ({ ...daily, run: { ...run, ...patch } })
  if (action.type === 'end') {
    const result = change({ ended: now })
    if (!current.solved && (current.wrong || current.hint)) {
      result.reviews = {
        ...reviews,
        [item.id]: {
          ...reviews[item.id],
          weak: true,
          level: 0,
          due: now,
          last: now,
          first: current.first,
          hint: !!current.hint,
        },
      }
    }
    return result
  }
  if (action.type === 'next') {
    if (!current.solved) return daily
    return isLast(run) ? change({ ended: now }) : change({ queue: run.queue.slice(1), current: {} })
  }
  if (current.solved) return daily
  if (action.type === 'hint') return change({ current: { ...current, hint: true } })
  if (action.type !== 'move') return daily
  const { from, to } = action
  const first = current.first || [from, to]
  const card = currentCard(deck, run)
  const matches = card.options.filter(({ next }) => sameMove(next, from, to))
  if (!matches.length) return change({ current: { ...current, first, wrong: (current.wrong || 0) + 1 } })
  const follow = expired(run) ? undefined : continuation(matches, run, deck, random)
  const chosen = matches.find((m) => m.row?.id === follow?.source) || matches[0]
  const solved = {
    ...current,
    first,
    solved: true,
    san: chosen.next.san,
    option: card.options.indexOf(chosen),
  }
  const answer = { ...solved, id: item.id, retry: !!item.retry, at: now, elapsed: run.elapsed }
  const queue = [...run.queue]
  if (follow) {
    const idx = queue.findIndex((q) => q.id === follow.id)
    if (idx > 0) queue.splice(idx, 1)
    else if (!queue.at(-1).retry && !queue.at(-1).due) queue.pop()

    queue.splice(1, 0, follow)
  }
  if (!expired(run) && !item.retry && queue.length >= 3 && (current.wrong || current.hint)) {
    // Two intervening positions where possible. Never recurse on a retry.
    queue.splice(3, 0, { id: item.id, retry: true })
  }
  const previous = reviews[item.id]
  const byLine = { ...previous?.byLine }
  if (chosen.row && !item.retry && (matches.length === 1 || follow)) {
    const [count, hits] = byLine[chosen.row.id] || [0, 0]
    byLine[chosen.row.id] = [count + 1, hits + Number(!answer.hint && !answer.wrong)]
  }
  const review = {
    ...(chosen.row ? { byLine } : {}),
    ...updateReview(previous, answer, now),
    ...(chosen.row ? { source: chosen.row.id } : {}),
    first: item.retry && previous?.first ? previous.first : answer.first,
    hint: item.retry ? !!(previous?.hint || answer.hint) : !!answer.hint,
    attempts: (previous?.attempts || 0) + 1,
    misses: (previous?.misses || 0) + Number(!!answer.wrong),
    hints: (previous?.hints || 0) + Number(!!answer.hint),
    independent: (previous?.independent || 0) + Number(!item.retry && !answer.hint && !answer.wrong),
    retries: (previous?.retries || 0) + Number(!!item.retry),
  }
  return {
    history: addDay(dailyHistory(daily), answer, card.position.fen.split(' ')[1]),
    reviews: { ...reviews, [item.id]: review },
    run: { ...run, current: solved, answers: [...run.answers, answer], queue },
  }
}

export function summary(daily) {
  const answers = daily.run.answers
  const unique = answers.filter((a) => !a.retry)
  const clean = (a) => !a.hint && !a.wrong
  const next = Math.min(...unique.map((a) => daily.reviews[a.id]?.due || Infinity))
  return {
    total: unique.length,
    independent: unique.filter(clean).length,
    hints: unique.filter((a) => a.hint).length,
    errors: unique.filter((a) => a.wrong).length,
    recovered: answers.filter((a) => a.retry && clean(a)).length,
    next: Number.isFinite(next) ? next : null,
  }
}
