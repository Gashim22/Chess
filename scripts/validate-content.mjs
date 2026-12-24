import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { Chess } from 'chess.js'
import { library, linePositions, positionKey } from '../src/repertoireIndex.js'
import { OPENINGS } from '../src/openings.js'
import { units, prepare, positions, sections, tasksFor } from '../src/practice.js'
import { steps, hints, hintArrow } from '../src/intro.js'
import { examples } from '../src/examples.js'
import { errors } from '../src/errors.js'
import { errorNotes } from '../src/errorNotes.js'
import { guides } from '../src/guides.js'
import { plans } from '../src/plans.js'
import { decisions } from '../src/decisions.js'
import { pairs, scenario } from '../src/comparisons.js'
import { forks } from '../src/forks.js'
import { branchNotes } from '../src/branchNotes.js'
import { flex } from '../src/flex.js'
import { origins } from '../src/origins.js'

const square = ([r, c]) => 'abcdefgh'[c] + (8 - r)
const states = new Set(),
  links = new Set(),
  manifest = {}
let moves = 0,
  sequences = 0,
  answers = 0
function bind(id, seq, ...notes) {
  assert(!Object.hasOwn(manifest, id), id)
  for (const text of notes.flat(Infinity)) assert(typeof text === 'string' && text.trim(), id)
  // The ordered position/text pairs are reviewed together. Never rewrite in CI.
  manifest[id] = createHash('sha256')
    .update(JSON.stringify([seq.map((p) => [p.fen, p.san]), notes]))
    .digest('hex')
    .slice(0, 24)
}
function unique(items) {
  assert(items.every((x) => x.id))
  assert.equal(new Set(items.map((x) => x.id)).size, items.length)
}
function link(url) {
  assert.match(url, /^https:\/\/lichess\.org\/(game\/)?[\w]{8}(\/black)?(#\d+)?$/)
  links.add(url)
}
function check(seq, source) {
  const g = new Chess(seq[0].fen)
  assert.equal(g.fen(), seq[0].fen)
  if (source)
    assert.equal(
      seq
        .slice(1)
        .map((p) => p.san)
        .join(' '),
      source,
    )
  sequences++
  for (const [i, p] of seq.entries()) {
    if (i) {
      assert.equal(p.previousFen, g.fen())
      const m = g.move(square(p.mf) + square(p.mt) + (p.san.match(/=([QRBN])/)?.[1].toLowerCase() || ''))
      assert.equal(m.san, p.san)
      assert.equal(m.after, p.fen)
      assert.equal(!!m.captured, p.capture)
      moves++
    }
    assert.equal(g.inCheck(), p.check)
    assert.equal(p.board.fen, p.fen)
    states.add(positionKey(p.fen))
  }
  return seq
}
const line = (san, fen) => check(positions(san, fen), san)
function playable(root, next) {
  const choices = new Chess(root.fen)
    .moves({ square: square(next.mf), verbose: true })
    .filter((m) => m.to === square(next.mt))
  assert.deepEqual(
    choices.map((x) => x.san),
    [next.san],
    root.fen,
  )
  answers++
}
for (const items of [OPENINGS, library, units, pairs]) unique(items)
for (const [i, [p, title, text, arrow]] of steps.entries()) {
  bind('intro/' + i, [p], title, text, JSON.stringify(arrow || []))
  if (p.previousFen) line(p.san, p.previousFen)
  if (arrow) {
    const [from, to] = arrow.map(square)
    const g = new Chess(p.fen)
    assert(g.attackers(to, g.get(from).color).includes(from), title)
  }
}
assert.deepEqual(hintArrow, [steps[7][0].mf, steps[7][0].mt])
bind('intro/hints', [steps[6][0]], hints)
playable(steps[6][0], steps[7][0])
assert.equal(steps[6][0].fen, steps[7][0].previousFen)
const reachable = new Set(sections.flatMap(([, items]) => items))
for (const { o, v, id } of library) {
  assert.match(v.eco, /^[A-E]\d{2}$/)
  const seq = check(linePositions(v), v.moves.map((m) => m.san).join(' '))
  bind(
    id,
    seq,
    o.name,
    o.idea,
    v.name,
    v.eco,
    v.moves.map((m) => m.note),
    plans[id],
    decisions[id],
  )
  for (const u of tasksFor(o.id, v.id)) reachable.add(u)
  for (const p of seq.slice(1))
    if (p.previousFen.split(' ')[1] === o.playAs[0]) playable({ fen: p.previousFen }, p)
  const f = forks[id]
  for (const b of f.branches) {
    const path = line(f.start + ' ' + b.move),
      root = path.at(-1)
    bind('fork/' + id + '/' + b.move, path, branchNotes[o.id][b.move], b.answers)
    for (const answer of b.answers) playable(root, line(answer, root.fen)[1])
  }
}
assert.equal(reachable.size, units.length)
for (const { id } of OPENINGS)
  for (const [kind, g] of [
    ['model', examples[id]],
    ['trap', errors[id]],
  ]) {
    link(g.url)
    const seq = line(g.moves),
      root = seq[g.ply]
    for (const k of ['best', 'other', 'avoid']) {
      const start = k === 'avoid' ? seq[g.ply - 1] : root
      const path = line(g[k], start.fen)
      bind(kind + '/' + id + '/' + k, path)
      if (k === 'best') playable(root, path[1])
    }
    if (kind === 'model') {
      bind(kind + '/' + id, seq, guides[id][0], g.result, g.url)
      for (const [ply, text] of Object.entries(guides[id][1])) bind(id + '@' + ply, [seq[ply]], text)
    } else bind(kind + '/' + id, seq, errorNotes[id], g.url)
  }
for (const u of units) {
  if (u.url) link(u.url)
  if (origins[u.game]) assert.equal(line(origins[u.game]).at(-1).fen, u.fen)
  const start = line(u.start, u.fen),
    { lines, decisions: questions, main } = prepare(u)
  assert.equal(start.at(-1).fen, main[0].fen)
  assert(questions.length)
  bind(
    'task/' + u.id,
    start,
    u.name,
    u.url || 'local',
    u.game || 'local',
    u.prompt || u.prompts,
    u.hint || u.hints,
    u.why,
    u.compare,
  )
  for (const [label, seq] of lines) {
    assert.equal(seq[0].fen, main[0].fen)
    bind(u.id + '/' + label, check(seq))
  }
  for (const [i, { position, target, goal }] of questions.entries()) {
    playable(position, target)
    bind('decision/' + u.id + '/' + i, [position, target], goal || 'default')
  }
}
for (const pair of pairs)
  for (const i of [0, 1]) {
    const { root, item, lines } = scenario(pair, i)
    line(pair.start + ' ' + item.last)
    assert(item.ideas[item.correct])
    bind(
      'compare/' + pair.id + i,
      [root],
      pair.lesson,
      item.question,
      item.ideas,
      item.feedback,
      item.task,
      item.why,
      item.compare,
      item.line,
      item.other,
    )
    for (const seq of lines) check(seq)
    playable(root, lines[0][1])
  }
for (const [fen, choices] of Object.entries(flex)) {
  bind('flex/' + fen, [], choices)
  for (const s of choices) {
    const path = line(s, fen + ' 0 1')
    playable(path[0], path[1])
  }
}
const file = new URL('../tests/content-bindings.json', import.meta.url)
if (process.argv.includes('--record')) writeFileSync(file, JSON.stringify(manifest, null, 2) + '\n')
const expected = JSON.parse(readFileSync(file))
for (const id of new Set([...Object.keys(expected), ...Object.keys(manifest)]))
  assert.equal(manifest[id], expected[id], 'Проверьте текст и позицию ' + id)
console.log({
  units: units.length,
  lines: library.length,
  sequences,
  moves,
  positions: states.size,
  answers,
  links: links.size,
  bindings: Object.keys(manifest).length,
})
