import { Chess } from "chess.js";

const files = "abcdefgh";
const coordinates = square => [8 - Number(square[1]), files.indexOf(square[0])];

function snapshot(game) {
  const board = game.board().map(row => row.map(p => p ? p.color + p.type : ""));
  // The legacy matrix alone cannot retain castling or en passant rights.
  return Object.defineProperty(board, "fen", { value: game.fen() });
}

export function initBoard() {
  return snapshot(new Chess());
}

function play(game, san, color) {
  if (game.turn() !== color) throw new Error("Неверная очередь хода: " + san);
  return game.move(san, { strict: true });
}

export function applyMove(board, san, color) {
  if (!board.fen) throw new Error("Для проверки хода требуется позиция FEN");
  const game = new Chess(board.fen);
  play(game, san, color);
  return snapshot(game);
}

export function buildPositions(moves, startFen) {
  const game = new Chess(startFen);
  let board = snapshot(game);
  const positions = [{ board, fen: board.fen, mf: null, mt: null, changed: [] }];
  for (const { san, color } of moves) {
    let move;
    try {
      move = play(game, san, color);
    } catch (cause) {
      throw new Error(`Ошибка на полуходе ${positions.length}: ${san}`, { cause });
    }
    const previous = board;
    board = snapshot(game);
    const changed = [];
    board.forEach((row, r) => row.forEach((piece, c) => {
      if (piece !== previous[r][c]) changed.push([r, c]);
    }));
    positions.push({
      board, fen: board.fen, changed,
      mf: coordinates(move.from), mt: coordinates(move.to),
      san: move.san, capture: Boolean(move.captured), check: game.inCheck(),
    });
  }
  return positions;
}

export function getLegalMoves(position, row, col, color) {
  if (!position.fen || position.board[row]?.[col]?.[0] !== color) return [];
  const game = new Chess(position.fen);
  if (game.turn() !== color) return [];
  const moves = game.moves({ square: files[col] + (8 - row), verbose: true });
  return Array.from(new Set(moves.map(move => move.to)), coordinates);
}
