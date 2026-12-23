import assert from 'node:assert/strict';
import test from 'node:test';
import { Chess } from 'chess.js';
import { buildPositions, getLegalMoves } from '../src/chess.js';
import { OPENINGS } from '../src/openings.js';

function sequence(san) {
  return san.split(' ').map((move, i) => ({ san: move, color: i % 2 ? 'b' : 'w' }));
}

function hasMove(position, from, to, color = 'w') {
  const moves = getLegalMoves(position, ...from, color);
  return moves.some(([r, c]) => r === to[0] && c === to[1]);
}

for (const [opening, variation, firstBrokenPly] of [
  ['catalan', 'open', 15],
  ['grunfeld', 'exchange', 18],
  ['kid', 'mar_del_plata', 18],
  ['english', 'symmetric', 14],
]) {
  test(`${opening}/${variation} — легальное продолжение после проблемного хода`, () => {
    const chapter = OPENINGS.find(o => o.id === opening);
    const { moves } = chapter.variations.find(v => v.id === variation);
    assert.ok(moves.length >= firstBrokenPly, 'Вариант обрезан до исправления');
    const positions = buildPositions(moves);
    assert.equal(positions.length, moves.length + 1);
    const game = new Chess();
    for (const [i, move] of moves.entries()) {
      assert.equal(move.color, game.turn());
      const played = game.move(move.san, { strict: true });
      assert.equal(move.san, played.san);
      const current = positions[i + 1];
      assert.equal(current.fen, game.fen());
      assert.ok(hasMove(positions[i], current.mf, current.mt, move.color));
      assert.equal(current.board[current.mt[0]][current.mt[1]], move.color + played.piece);
    }
  });
}

test('Связанный конь не может открыть шах своему королю', () => {
  const pos = buildPositions(sequence('e4 e5 Nf3 Nc6 d3 Bb4')).at(-1);
  // Перекрываем диагональ b4–e1 конём c3 вместо пешки.
  const pinned = buildPositions(sequence('e4 e5 Nc3 Bb4 d3 h6')).at(-1);
  assert.equal(hasMove(pos, [7, 1], [5, 2]), true);
  assert.equal(hasMove(pinned, [5, 2], [3, 3]), false);
});

test('Рокировка недоступна после возвращения короля на e1', () => {
  const positions = buildPositions(sequence('e4 e5 Nf3 Nc6 Bc4 d6 Ke2 h6 Ke1 a6'));
  assert.ok(hasMove(positions[6], [7, 4], [7, 6]));
  assert.equal(hasMove(positions.at(-1), [7, 4], [7, 6]), false);
});

test('Взятие на проходе убирает пешку с d5 и подсвечивает три клетки', () => {
  const positions = buildPositions(sequence('e4 a6 e5 d5 exd6'));
  assert.ok(hasMove(positions[4], [3, 4], [2, 3]));
  const last = positions.at(-1);
  assert.equal(last.board[3][3], '');
  assert.equal(last.board[2][3], 'wp');
  assert.equal(last.changed.length, 3);
  assert.deepEqual(last.mf, [3, 4]);
  assert.deepEqual(last.mt, [2, 3]);
});

test('Невозможный ход и неверная очередь не создают фиктивных позиций', () => {
  assert.throws(() => buildPositions(sequence('e5')));
  assert.throws(() => buildPositions([{ san: 'e4', color: 'b' }]));
});

test('Король не может рокировать через атакованное поле f1', () => {
  const [pos] = buildPositions([], 'k4r2/8/8/8/8/8/8/4K2R w K - 0 1');
  assert.equal(hasMove(pos, [7, 4], [7, 6]), false);
});

test('Все четыре превращения сохраняют выбранную фигуру', () => {
  const fen = '8/P6k/8/8/8/8/8/4K3 w - - 0 1';
  for (const piece of 'QRBN') {
    const [before, after] = buildPositions(sequence('a8=' + piece), fen);
    assert.deepEqual(getLegalMoves(before, 1, 0, 'w'), [[0, 0]]);
    assert.equal(after.board[0][0], 'w' + piece.toLowerCase());
  }
});
