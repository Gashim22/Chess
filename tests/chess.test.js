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

test('Длинная рокировка переносит обе фигуры, ход через шах запрещён', () => {
  const [,after]=buildPositions(sequence('O-O-O'),'4k3/8/8/8/8/8/8/R3K3 w Q - 0 1')
  assert.deepEqual(after.board[7].slice(0,5),['','','wk','wr',''])
  assert.equal(after.changed.length,4)
  assert.throws(()=>buildPositions(sequence('O-O-O'),'3rk3/8/8/8/8/8/8/R3K3 w Q - 0 1'))
})

test('Взятие на проходе не должно открыть горизонталь на своего короля', () => {
  const [p]=buildPositions([],'4k3/8/8/r4pPK/8/8/8/8 w - f6 0 2')
  assert.equal(hasMove(p,[3,6],[2,5]),false)
})

test('Двойной шах допускает только ходы короля',()=>{
  const fen='4k3/8/8/8/1b6/8/4r3/R3K3 w - - 1 8'
  const [pos]=buildPositions([],fen)
  assert(pos.check)
  assert.equal(new Chess(fen).attackers('e1','b').length,2)
  assert.deepEqual(getLegalMoves(pos,7,0,'w'),[])
  assert(getLegalMoves(pos,7,4,'w').length)
})

test('Пат, мат, недостаток материала, 50 ходов и повторение различаются',()=>{
  const stalemate=new Chess('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1')
  assert(stalemate.isStalemate() && !stalemate.inCheck())
  const mate=buildPositions(sequence('f3 e5 g4 Qh4#')).at(-1)
  assert(mate.check && new Chess(mate.fen).isCheckmate())
  assert(new Chess('7k/8/6K1/8/8/8/8/8 w - - 0 1').isInsufficientMaterial())
  assert(new Chess('7k/8/6K1/8/8/8/R7/8 w - - 100 70').isDrawByFiftyMoves())
  const g=new Chess()
  g.loadPgn('1. Nf3 Nf6 2. Ng1 Ng8 3. Nf3 Nf6 4. Ng1 Ng8')
  assert(g.isThreefoldRepetition())
})
