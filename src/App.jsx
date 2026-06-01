import { useState, useEffect, useRef, useMemo } from "react";

// ═══════════════ ШАХМАТНЫЙ ДВИЖОК ═══════════════

const FILES = "abcdefgh";
const RANKS = "87654321";

function f2c(f) { return FILES.indexOf(f); }
function r2r(r) { return RANKS.indexOf(r); }
function c2f(c) { return FILES[c]; }
function r2n(r) { return RANKS[r]; }

export function initBoard() {
  return [
    ["br","bn","bb","bq","bk","bb","bn","br"],
    ["bp","bp","bp","bp","bp","bp","bp","bp"],
    ["","","","","","","",""],
    ["","","","","","","",""],
    ["","","","","","","",""],
    ["","","","","","","",""],
    ["wp","wp","wp","wp","wp","wp","wp","wp"],
    ["wr","wn","wb","wq","wk","wb","wn","wr"],
  ];
}

function pathClear(b, fr, fc, tr, tc) {
  const dr = Math.sign(tr - fr);
  const dc = Math.sign(tc - fc);
  let r = fr + dr, c = fc + dc;
  while (r !== tr || c !== tc) {
    if (b[r][c]) return false;
    r += dr; c += dc;
  }
  return true;
}

function canMove(b, fr, fc, tr, tc, col, piece) {
  const dr = tr - fr, dc = tc - fc;
  const target = b[tr][tc];
  if (target && target[0] === col) return false;
  if (piece === "p") {
    const dir = col === "w" ? -1 : 1;
    const start = col === "w" ? 6 : 1;
    if (!dc && dr === dir && !target) return true;
    if (!dc && dr === 2 * dir && fr === start && !target && !b[fr + dir][fc]) return true;
    if (Math.abs(dc) === 1 && dr === dir && target && target[0] !== col) return true;
    return false;
  }
  if (piece === "n") {
    return (Math.abs(dc) === 2 && Math.abs(dr) === 1) ||
           (Math.abs(dc) === 1 && Math.abs(dr) === 2);
  }
  if (piece === "b") {
    return Math.abs(dc) === Math.abs(dr) && dc !== 0 && pathClear(b, fr, fc, tr, tc);
  }
  if (piece === "r") {
    return (dc === 0 || dr === 0) && (dc !== 0 || dr !== 0) && pathClear(b, fr, fc, tr, tc);
  }
  if (piece === "q") {
    return ((dc === 0 || dr === 0) || Math.abs(dc) === Math.abs(dr)) &&
           (dc !== 0 || dr !== 0) && pathClear(b, fr, fc, tr, tc);
  }
  if (piece === "k") {
    return Math.abs(dc) <= 1 && Math.abs(dr) <= 1 && (dc !== 0 || dr !== 0);
  }
  return false;
}

function getLegalMoves(board, row, col, color) {
  const piece = board[row][col];
  if (!piece || piece[0] !== color) return [];
  const type = piece[1];
  const moves = [];
  for (let tr = 0; tr < 8; tr++) {
    for (let tc = 0; tc < 8; tc++) {
      if (tr === row && tc === col) continue;
      if (canMove(board, row, col, tr, tc, color, type)) {
        moves.push([tr, tc]);
      }
    }
  }
  // Рокировка для короля
  if (type === "k") {
    const r = color === "w" ? 7 : 0;
    // Короткая O-O: король на e, ладья на h, f и g пусты
    if (row === r && col === 4 &&
        board[r][7] === color + "r" &&
        !board[r][5] && !board[r][6]) {
      moves.push([r, 6]);
    }
    // Длинная O-O-O: король на e, ладья на a, b/c/d пусты
    if (row === r && col === 4 &&
        board[r][0] === color + "r" &&
        !board[r][1] && !board[r][2] && !board[r][3]) {
      moves.push([r, 2]);
    }
  }
  return moves;
}

export function applyMove(board, san, col) {
  const b = board.map(r => [...r]);
  const m = san.replace(/[+#!?]/g, "");

  // Рокировки
  if (m === "O-O") {
    const row = col === "w" ? 7 : 0;
    b[row][4] = ""; b[row][7] = "";
    b[row][6] = col + "k"; b[row][5] = col + "r";
    return b;
  }
  if (m === "O-O-O") {
    const row = col === "w" ? 7 : 0;
    b[row][4] = ""; b[row][0] = "";
    b[row][2] = col + "k"; b[row][3] = col + "r";
    return b;
  }

  // Определяем тип фигуры
  let piece = "p";
  let rest = m;
  if ("RNBQK".includes(m[0])) { piece = m[0].toLowerCase(); rest = m.slice(1); }

  // Разбор disambiguation и целевой клетки
  let ff = null, fR = null, toSq;
  if (rest.includes("x")) {
    const [from, to] = rest.split("x");
    toSq = to.slice(0, 2);
    if (from.length === 1) { FILES.includes(from) ? (ff = from) : (fR = from); }
    else if (from.length === 2) { ff = from[0]; fR = from[1]; }
  } else {
    toSq = rest.slice(-2);
    const d = rest.slice(0, -2);
    if (d.length === 1) { FILES.includes(d) ? (ff = d) : (fR = d); }
    else if (d.length === 2) { ff = d[0]; fR = d[1]; }
  }

  const tc = f2c(toSq[0]);
  const tr = r2r(toSq[1]);

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = b[r][c];
      if (!p || p[0] !== col || p[1] !== piece) continue;
      if (ff && c2f(c) !== ff) continue;
      if (fR && r2n(r) !== fR) continue;
      if (canMove(b, r, c, tr, tc, col, piece)) {
        // Продвижение пешки — авто-ферзь
        const promoted = piece === "p" && (tr === 0 || tr === 7) ? col + "q" : p;
        b[tr][tc] = promoted;
        b[r][c] = "";
        return b;
      }
    }
  }
  return b;
}

export function buildPositions(moves) {
  const positions = [{ board: initBoard(), mf: null, mt: null, changed: [] }];
  let board = initBoard();
  for (const mv of moves) {
    const nb = applyMove(board, mv.san, mv.color);
    let mf = null, mt = null;
    const changed = [];

    // Собираем все изменённые клетки (для подсветки жёлтым)
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (board[r][c] !== nb[r][c]) changed.push([r, c]);
      }
    }

    // Специальная обработка рокировки: mf/mt — позиции короля
    const cleanSan = mv.san.replace(/[+#!?]/g, "");
    if (cleanSan === "O-O") {
      const row = mv.color === "w" ? 7 : 0;
      mf = [row, 4]; // король e1/e8
      mt = [row, 6]; // король g1/g8
    } else if (cleanSan === "O-O-O") {
      const row = mv.color === "w" ? 7 : 0;
      mf = [row, 4]; // король e1/e8
      mt = [row, 2]; // король c1/c8
    } else {
      // Обычный ход: mf — откуда ушла фигура, mt — куда пришла
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          if (board[r][c] !== nb[r][c]) {
            if (board[r][c] && !nb[r][c] && !mf) mf = [r, c];
            if (nb[r][c] && (!board[r][c] || board[r][c][0] !== nb[r][c][0]) && !mt) mt = [r, c];
          }
        }
      }
    }

    board = nb;
    positions.push({ board: board.map(r => [...r]), mf, mt, changed });
  }
  return positions;
}

// ═══════════════ SVG ФИГУРЫ ═══════════════

export function PieceSVG({ type, color }) {
  const w = color === "w";
  const fill   = w ? "#FFFFF0" : "#1C1008";
  const stroke = w ? "#806000" : "#D4A857";
  const hi     = w ? "#D4A030" : "#8B6432";   // штрихи / детали

  const svgStyle = {
    width: "100%", height: "100%", display: "block",
    filter: "drop-shadow(0 2px 2px rgba(0,0,0,0.4))",
  };
  const g = {
    fill, stroke, strokeWidth: "1.5",
    strokeLinecap: "round", strokeLinejoin: "round",
  };

  /* ── ПЕШКА ── круглая голова, трапеция, широкое основание */
  if (type === "p") return (
    <svg viewBox="0 0 45 45" style={svgStyle}>
      <g {...g}>
        <circle cx="22.5" cy="10.5" r="5" />
        <path d="M 17,21 C 13,21 11,24 11,27.5 C 11,29 11.5,30.5 12,32 L 33,32 C 33.5,30.5 34,29 34,27.5 C 34,24 32,21 28,21 C 26.5,18 23.5,18 22.5,16 C 21.5,18 18.5,18 17,21 Z" />
        <path d="M 9,39 H 36 L 34,32 H 11 Z" />
      </g>
    </svg>
  );

  /* ── ЛАДЬЯ ── башня с тремя зубцами */
  if (type === "r") return (
    <svg viewBox="0 0 45 45" style={svgStyle}>
      <g {...g}>
        {/* три зубца */}
        <rect x="10" y="9"  width="6" height="8" rx="1"/>
        <rect x="19.5" y="9"  width="6" height="8" rx="1"/>
        <rect x="29" y="9"  width="6" height="8" rx="1"/>
        {/* тело */}
        <path d="M 11,17 H 34 L 34,32 H 11 Z" />
        {/* горизонтальная черта */}
        <line x1="11" y1="24" x2="34" y2="24" stroke={hi} strokeWidth="1" />
        {/* основание */}
        <path d="M 8,39 H 37 L 35,32 H 10 Z" />
      </g>
    </svg>
  );

  /* ── КОНЬ ── силуэт лошадиной головы Staunton */
  if (type === "n") return (
    <svg viewBox="0 0 45 45" style={svgStyle}>
      <defs>
        <filter id={`ns${w?'w':'b'}`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur in="SourceAlpha" stdDeviation="1.5" result="blur"/>
          <feComposite in="SourceGraphic" in2="blur" operator="over"/>
        </filter>
      </defs>
      {/* тело коня */}
      <path
        d="M 22,10 C 32.5,11 38.5,18 38,39 L 15,39 C 15,30 25,32.5 23,18"
        fill={fill} stroke={stroke} strokeWidth="1.5"
        strokeLinecap="round" strokeLinejoin="round"
      />
      {/* голова и грива */}
      <path
        d="M 24,18 C 24.38,20.91 18.45,25.37 16,27 C 13,29 13.18,31.34 11,31
           C 9.958,30.06 12.41,27.96 11,28 C 10,28 11.19,29.23 10,30
           C 9,30 5.997,31 6,26 C 6,24 12,14 12,14
           C 12,14 13.89,12.1 14,10.5 C 13.27,9.506 13.5,8.5 13.5,7.5
           C 14.5,6.5 16.5,10 16.5,10 L 18.5,10
           C 18.5,10 19.28,8.008 21,7 C 22,7 22,10 22,10 Z"
        fill={fill} stroke={stroke} strokeWidth="1.5"
        strokeLinecap="round" strokeLinejoin="round"
      />
      {/* глаз */}
      <circle cx="15" cy="15.5" r="1.35" fill={stroke} stroke="none"/>
      {/* ноздря */}
      <path d="M 12.5,25 C 11.5,25.5 11,26.5 11.5,27"
        fill="none" stroke={stroke} strokeWidth="1"/>
      {/* основание */}
      <path d="M 10,39 H 40 L 37,34 H 13 Z"
        fill={fill} stroke={stroke} strokeWidth="1.5"
        strokeLinecap="round" strokeLinejoin="round"
      />
    </svg>
  );

  /* ── СЛОН ── высокое тело, шар на вершине, диагональная насечка */
  if (type === "b") return (
    <svg viewBox="0 0 45 45" style={svgStyle}>
      <g {...g}>
        {/* шпиль */}
        <circle cx="22.5" cy="7"  r="2.5" />
        <circle cx="22.5" cy="11" r="3.5" />
        {/* тело */}
        <path d="M 22.5,14 C 15,17 13,22 13,28 C 13,32 14,34 16,35 L 29,35 C 31,34 32,32 32,28 C 32,22 30,17 22.5,14 Z" />
        {/* диагональная насечка */}
        <line x1="15" y1="32" x2="30" y2="19" stroke={hi} strokeWidth="1.2"/>
        {/* поясок */}
        <line x1="13" y1="35" x2="32" y2="35" stroke={hi} strokeWidth="1"/>
        {/* основание */}
        <path d="M 9,39 H 36 L 33,35 H 12 Z" />
      </g>
    </svg>
  );

  /* ── ФЕРЗЬ ── 5 шаров короны, широкая юбка */
  if (type === "q") return (
    <svg viewBox="0 0 45 45" style={svgStyle}>
      <g {...g}>
        {/* 5 шаров короны */}
        <circle cx="6"    cy="12" r="2.5" />
        <circle cx="14"   cy="8.5" r="2.5" />
        <circle cx="22.5" cy="7"   r="2.5" />
        <circle cx="31"   cy="8.5" r="2.5" />
        <circle cx="39"   cy="12" r="2.5" />
        {/* тело короны */}
        <path d="M 9,28 C 16,24 29,24 36,28 L 39,12 L 31,23 L 27.5,8.5 L 22.5,24 L 17.5,8.5 L 14,23 L 6,12 Z" />
        {/* поясок */}
        <path d="M 9,28 L 10,33 H 35 L 36,28 Z" />
        {/* основание */}
        <path d="M 8,39 H 37 L 35,33 H 10 Z" />
        {/* горизонталь */}
        <line x1="10" y1="33" x2="35" y2="33" stroke={hi} strokeWidth="1"/>
      </g>
    </svg>
  );

  /* ── КОРОЛЬ ── крест на вершине, чуть ниже ферзя */
  if (type === "k") return (
    <svg viewBox="0 0 45 45" style={svgStyle}>
      <g {...g}>
        {/* вертикаль креста */}
        <line x1="22.5" y1="4"  x2="22.5" y2="15" strokeWidth="2.5" />
        {/* горизонталь креста */}
        <line x1="17"   y1="8.5" x2="28"  y2="8.5" strokeWidth="2.5" />
        {/* тело */}
        <path d="M 22.5,15 C 17,18 13,22 12,27 L 12,35 H 33 L 33,27 C 32,22 28,18 22.5,15 Z" />
        {/* поясок */}
        <line x1="12" y1="30" x2="33" y2="30" stroke={hi} strokeWidth="1"/>
        {/* основание */}
        <path d="M 9,39 H 36 L 33,35 H 12 Z" />
      </g>
    </svg>
  );

  return null;
}

// ═══════════════ КОМПОНЕНТ BOARD ═══════════════

const LIGHT = "#EEEED2";
const DARK  = "#769656";

function cellSize() {
  return Math.min(48, Math.floor((window.innerWidth - 28) / 8));
}

export function Board({ board, flipped, highlights = {}, onSquare, lastMoved, dotHints = [], legalMoves = [], animating = null, landingAt = null }) {
  const [sz, setSz] = useState(cellSize);
  // animActive: false = piece sits at source (no translate), true = piece slides to target
  const [animActive, setAnimActive] = useState(false);
  const animRafRef = useRef(null);

  useEffect(() => {
    const handle = () => setSz(cellSize());
    window.addEventListener("resize", handle);
    return () => window.removeEventListener("resize", handle);
  }, []);

  // Trigger CSS transition: render at source first, then apply target translate
  useEffect(() => {
    if (animRafRef.current) { cancelAnimationFrame(animRafRef.current); animRafRef.current = null; }
    setAnimActive(false);
    if (animating) {
      animRafRef.current = requestAnimationFrame(() => {
        animRafRef.current = requestAnimationFrame(() => {
          setAnimActive(true);
          animRafRef.current = null;
        });
      });
    }
    return () => { if (animRafRef.current) { cancelAnimationFrame(animRafRef.current); animRafRef.current = null; } };
  }, [animating]);

  const rows = flipped ? [7,6,5,4,3,2,1,0] : [0,1,2,3,4,5,6,7];
  const cols = flipped ? [7,6,5,4,3,2,1,0] : [0,1,2,3,4,5,6,7];

  function squareBg(r, c) {
    const key = `${r},${c}`;
    if (highlights[key] === "selected") return "#4A90D9";
    if (highlights[key] === "hint")     return "#E67E22";
    const isLight = (r + c) % 2 === 0;
    if (lastMoved?.changed?.some(([cr, cc]) => cr === r && cc === c)) {
      return isLight ? "#F6F669" : "#BACA44";
    }
    return isLight ? LIGHT : DARK;
  }

  const dotSet   = new Set(dotHints.map(([r,c]) => `${r},${c}`));
  const legalSet = new Set(legalMoves.map(([r,c]) => `${r},${c}`));

  const totalSize = sz * 8;

  return (
    <div style={{ display: "inline-block", userSelect: "none" }}>
      {/* Буквы сверху */}
      <div style={{ display: "flex", paddingLeft: sz + "px" }}>
        {cols.map(c => (
          <div key={c} style={{
            width: sz, textAlign: "center", fontSize: sz * 0.22,
            color: "#888", fontWeight: 600, lineHeight: "1.4"
          }}>
            {FILES[c]}
          </div>
        ))}
      </div>

      <div style={{ display: "flex" }}>
        {/* Цифры слева */}
        <div style={{ display: "flex", flexDirection: "column" }}>
          {rows.map(r => (
            <div key={r} style={{
              width: sz, height: sz, display: "flex", alignItems: "center",
              justifyContent: "center", fontSize: sz * 0.22, color: "#888", fontWeight: 600
            }}>
              {RANKS[r]}
            </div>
          ))}
        </div>

        {/* Клетки доски */}
        <div style={{ position: "relative", width: totalSize, height: totalSize }}>
          {rows.map((r, ri) =>
            cols.map((c, ci) => {
              const piece = board[r][c];
              const bg = squareBg(r, c);
              const isDot    = dotSet.has(`${r},${c}`);
              const isLegal  = legalSet.has(`${r},${c}`);
              return (
                <div
                  key={`${r},${c}`}
                  onClick={() => onSquare && onSquare(r, c)}
                  style={{
                    position: "absolute",
                    left: ci * sz, top: ri * sz,
                    width: sz, height: sz,
                    background: bg,
                    cursor: "pointer",
                    boxSizing: "border-box",
                  }}
                >
                  {/* Все доступные ходы — пустая клетка */}
                  {isLegal && !isDot && !piece && (
                    <div style={{
                      width: "33%", height: "33%", borderRadius: "50%",
                      background: "rgba(0,0,0,0.2)", position: "absolute",
                      top: "50%", left: "50%",
                      transform: "translate(-50%,-50%)",
                      pointerEvents: "none",
                    }} />
                  )}
                  {/* Все доступные ходы — взятие фигуры соперника */}
                  {isLegal && !isDot && piece && (
                    <div style={{
                      position: "absolute", inset: 0, borderRadius: "2px",
                      background: "radial-gradient(transparent 55%, rgba(0,0,0,0.2) 55%)",
                      pointerEvents: "none",
                    }} />
                  )}
                  {/* Точка на пустой клетке */}
                  {isDot && !piece && (
                    <div style={{
                      position: "absolute",
                      top: "50%", left: "50%",
                      transform: "translate(-50%,-50%)",
                      width: sz * 0.32, height: sz * 0.32,
                      borderRadius: "50%",
                      background: "rgba(0,0,0,0.25)",
                      pointerEvents: "none",
                    }} />
                  )}
                  {/* Кольцо на занятой клетке (взятие) */}
                  {isDot && piece && (
                    <div style={{
                      position: "absolute", inset: "3px",
                      border: "4px solid rgba(0,0,0,0.25)",
                      borderRadius: "50%",
                      pointerEvents: "none",
                    }} />
                  )}
                  {/* Фигура (скрываем на клетке-источнике во время анимации) */}
                  {piece && !(animating && r === animating.fromRow && c === animating.fromCol) && (
                    <div
                      style={{ width: "100%", height: "100%", padding: sz * 0.04 + "px", boxSizing: "border-box" }}
                      className={landingAt === `${r},${c}` ? "piece-land" : ""}
                    >
                      <PieceSVG type={piece[1]} color={piece[0]} />
                    </div>
                  )}
                </div>
              );
            })
          )}

          {/* Анимированная фигура — скользит поверх доски */}
          {animating && (() => {
            const vc = (col) => flipped ? (7 - col) : col;
            const vr = (row) => flipped ? (7 - row) : row;
            const fromX = vc(animating.fromCol) * sz;
            const fromY = vr(animating.fromRow) * sz;
            const toX   = vc(animating.toCol)   * sz;
            const toY   = vr(animating.toRow)   * sz;
            const dx = toX - fromX;
            const dy = toY - fromY;
            return (
              <div
                key="anim-piece"
                style={{
                  position: "absolute",
                  left: fromX, top: fromY,
                  width: sz, height: sz,
                  transform: animActive ? `translate(${dx}px,${dy}px)` : "translate(0,0)",
                  transition: animActive ? "transform 180ms ease" : "none",
                  zIndex: 10,
                  pointerEvents: "none",
                }}
              >
                <div style={{ width: "100%", height: "100%", padding: sz * 0.04 + "px", boxSizing: "border-box" }}>
                  <PieceSVG type={animating.piece[1]} color={animating.piece[0]} />
                </div>
              </div>
            );
          })()}
        </div>
      </div>

      {/* Буквы снизу */}
      <div style={{ display: "flex", paddingLeft: sz + "px" }}>
        {cols.map(c => (
          <div key={c} style={{
            width: sz, textAlign: "center", fontSize: sz * 0.22,
            color: "#888", fontWeight: 600, lineHeight: "1.4"
          }}>
            {FILES[c]}
          </div>
        ))}
      </div>
    </div>
  );
}

// ═══════════════ ДАННЫЕ ДЕБЮТОВ ═══════════════

const OPENINGS = [
  {
    id: "sicilian", name: "Сицилианская защита", emoji: "🛡️",
    playAs: "black", color: "#9B59B6",
    desc: "1...c5 — асимметричная борьба за центр.",
    idea: "Чёрные отвечают 1...c5, создавая асимметрию вместо зеркального e5. Борьба ведётся за поле d4 с фланга, а полуоткрытая линия c даёт богатую контригру ладьёй. Это самый популярный и изученный дебютный комплекс в шахматах.",
    variations: [
      {
        id: "najdorf", name: "Вариант Найдорфа", eco: "B90",
        moves: [
          {san:"e4",color:"w",note:"Пешка занимает самый центр доски и контролирует поля d5 и f5. Она открывает дорогу для слонов и ферзя. Все сильнейшие игроки мира начинают именно так."},
          {san:"c5",color:"b",note:"⭐ Чёрные отвечают не зеркально — пешка c5 борется за поле d4 с фланга! Белые не смогут легко поставить свою пешку на d4. Это самый популярный ответ на e4 в мире."},
          {san:"Nf3",color:"w",note:"Конь выходит на f3 — лучшее место в начале партии. Он атакует центральные поля d4 и e5, защищает свои пешки и готовит рокировку короля."},
          {san:"d6",color:"b",note:"Пешка укрепляет поле e5 и не даёт белым поставить туда коня или пешку. Также она открывает путь слону на g4, чтобы связать белого коня f3."},
          {san:"d4",color:"w",note:"Белые вскрывают центр — теперь в середине доски станет горячо! Пешка контролирует e5 и c5, а у чёрных появляется выбор: взять её или нет."},
          {san:"cxd4",color:"b",note:"⭐ Чёрные бьют пешку d4 и открывают линию c для ладьи. Ладья сможет выйти на c8 и стать активной. Это ключевой момент Сицилианской защиты!"},
          {san:"Nxd4",color:"w",note:"Конь берёт пешку d4 и занимает мощный пост в самом центре доски. Отсюда он контролирует шесть полей. Очень сильная позиция!"},
          {san:"Nf6",color:"b",note:"Конь прыгает на f6 и нападает на пешку e4 — белые должны её защищать. Конь также помогает контролировать центр и открывает путь к рокировке."},
          {san:"Nc3",color:"w",note:"Конь защищает пешку e4, которую атакует чёрный конь. Заодно он занимает хорошее центральное поле. Теперь у белых два коня в центре — отличное развитие!"},
          {san:"a6",color:"b",note:"⭐ Найдорф! Маленький ход пешкой, но очень важный. Он не даёт белому коню прыгнуть на b5, откуда тот напал бы на ферзя. Также готовит выход b5 и Bb7."},
          {san:"Be2",color:"w",note:"Слон занимает e2, готовя надёжную рокировку. Классический спокойный план — белые укрепляются перед началом активных действий."},
          {san:"e5",color:"b",note:"⭐ Чёрные бьют в центр! Пешка e5 атакует коня d4, заставляя его уйти. Чёрные захватывают пространство и начинают активную игру."},
          {san:"Nb3",color:"w",note:"Конь отступает с d4 на b3. Отсюда он контролирует поле c5 и готовит поддержку ферзевому флангу. Конь пока пассивен, но скоро станет активнее."},
          {san:"Be7",color:"b",note:"Слон выходит на e7, открывая путь для рокировки. Чёрные завершают развитие лёгких фигур и готовят короля в безопасное место."},
          {san:"Be3",color:"w",note:"Слон занимает e3, контролируя поля d4 и f4. Он защищает центр и готовит координацию всех белых фигур."},
          {san:"O-O",color:"b",note:"⭐ Рокировка — чёрный король в безопасности! Теперь ладья f8 выйдет в игру. Чёрные готовы к активным действиям на обоих флангах."},
          {san:"f3",color:"w",note:"Пешка на f3 укрепляет центр и готовит штурм g4-g5-g6. Это начало Английской атаки — одного из главных оружий против Найдорфа."},
          {san:"Be6",color:"b",note:"Слон активно выходит на e6, угрожая разменять белого слона e3. Чёрные ставят слона на активную позицию и готовят контрудар c5."},
        ],
        quiz: [
          {q:"Цель 5...a6?", opts:["Ошибка","Блокируем Nb5 и готовим b5","Защита","Ладья"], ans:1, exp:"a6 предотвращает Nb5 и готовит b5."},
          {q:"3...cxd4 даёт?", opts:["Ничего","Линию c","Пешку","Слабость"], ans:1, exp:"Полуоткрытая линия c — ключевой актив."},
          {q:"Кто апологет Найдорфа?", opts:["Карпов","Фишер и Каспаров","Таль","Петросян"], ans:1, exp:"Фишер и Каспаров играли Найдорф всю карьеру."},
        ]
      },
      {
        id: "dragon", name: "Вариант Дракона", eco: "B70",
        moves: [
          {san:"e4",color:"w",note:"Пешка занимает центр доски и открывает дорогу для слонов и ферзя. Лучший первый ход в шахматах — сразу борьба за центр!"},
          {san:"c5",color:"b",note:"Чёрные занимают центр с фланга. Пешка c5 борется за поле d4 и не пускает туда белых. Начало Сицилианской защиты."},
          {san:"Nf3",color:"w",note:"Конь выходит на f3 — лучшее место для коня в начале. Он атакует пешку e5 и центральные поля d4. Готовит рокировку."},
          {san:"d6",color:"b",note:"Пешка укрепляет поле e5, не давая белому коню или пешке ворваться туда. Также она открывает диагональ для слона на g7."},
          {san:"d4",color:"w",note:"Пешка атакует c5 и вскрывает центр. Белые захватывают пространство в середине доски. Начнётся борьба за контроль над центром!"},
          {san:"cxd4",color:"b",note:"Чёрные берут пешку, открывая линию c для ладьи. Ладья выйдет на c8 и станет активной. Важный момент Сицилианской защиты."},
          {san:"Nxd4",color:"w",note:"Конь занимает центральный пост d4. Он сильно стоит здесь и контролирует множество полей. Белые готовы к дальнейшему развитию."},
          {san:"Nf6",color:"b",note:"Конь атакует пешку e4 — белые должны её защищать. Конь контролирует центр и помогает подготовить рокировку."},
          {san:"Nc3",color:"w",note:"Конь защищает пешку e4. Оба белых коня занимают отличные позиции в центре. Белые готовы к рокировке."},
          {san:"g6",color:"b",note:"⭐ Дракон! Пешка готовит место для слона на g7. Слон на g7 — одна из мощнейших позиций в шахматах, он будет давить по всей длинной диагонали."},
          {san:"Be3",color:"w",note:"Слон выходит на e3, контролирует поле d4 и не даёт чёрным легко атаковать центр. Белые готовятся к рокировке."},
          {san:"Bg7",color:"b",note:"⭐ Слон встаёт на g7 — это сердце Дракона! Отсюда он давит по длинной диагонали a1-h8 прямо на ферзевый фланг белых. Очень мощная фигура!"},
          {san:"f3",color:"w",note:"Пешка f3 укрепляет центр и готовит атаку g4-g5. Это начало Югославской атаки — самого острого оружия против Дракона. Белые метят в голову чёрного короля!"},
          {san:"O-O",color:"b",note:"⭐ Рокировка! Чёрный король прячется за пешки. Но именно сюда направлена атака белых с g4-g5-h5. Начинается гонка атак — самая захватывающая часть Дракона!"},
          {san:"Qd2",color:"w",note:"Ферзь выходит на d2 и готовит длинную рокировку. После O-O-O белые и чёрные будут атаковать в разных направлениях: белые — на королевском, чёрные — на ферзевом."},
          {san:"Nc6",color:"b",note:"Конь развивается на c6, поддерживая центр и готовя контрудар d5. Чёрные также думают об атаке на ферзевом фланге после a5-a4."},
          {san:"O-O-O",color:"w",note:"⭐ Длинная рокировка! Белые прячут короля на ферзевом фланге. Теперь обе стороны атакуют: белые идут g4-g5-h5 на королевского короля, чёрные — a5-a4 на ферзевого."},
          {san:"d5",color:"b",note:"⭐ Чёрные бьют в центр! Пешка d5 атакует e4 и вскрывает позицию. Чёрные хотят открыть линии для ладей и ускорить контригру до того, как белые успеют атаковать."},
          {san:"Kb1",color:"w",note:"Король уходит с линии c, убирая себя с опасной диагонали. Это важная профилактика — теперь можно спокойно продолжать атаку на королевском фланге с g4-g5."},
        ],
        quiz: [
          {q:"Почему Дракон?", opts:["Агрессивность","Пешки + Bg7 = дракон","Изобретатель","Случайно"], ans:1, exp:"Структура g6,f7,e5,d6 с Bg7 напоминает дракона."},
          {q:"Сила Bg7?", opts:["Защита","Давление по диагонали a1-h8","Нет","f2"], ans:1, exp:"Слон давит на ферзевый фланг белых."},
          {q:"Атака белых в Драконе?", opts:["Ферзевый","Юго-Вест g4-g5-h5","Центр","a4-a5"], ans:1, exp:"Be3, Qd2, 0-0-0, g4-g5-h5 — классика."},
        ]
      },
    ]
  },
  {
    id: "spanish", name: "Испанская партия", emoji: "🏰",
    playAs: "white", color: "#C0392B",
    desc: "3.Bb5 — давление на защитника e5.",
    idea: "Белые на третьем ходу атакуют коня c6, который защищает пешку e5. Угроза Bxc6 с последующим Nxe5 создаёт постоянное давление, вынуждая чёрных к точной игре. Испанская — дебют позиционного превосходства, любимый оружие Карпова и Фишера.",
    variations: [
      {
        id: "closed", name: "Закрытый вариант", eco: "C84",
        moves: [
          {san:"e4",color:"w",note:"⭐ Пешка занимает центр и открывает дороги для слонов и ферзя. Самый популярный первый ход — сразу борьба за центр и начало развития."},
          {san:"e5",color:"b",note:"Чёрные отвечают симметрично и тоже занимают центр. В середине доски стоят по пешке с каждой стороны — классическое начало."},
          {san:"Nf3",color:"w",note:"Конь выходит на f3 и сразу нападает на пешку e5! Чёрные обязаны её защитить. Конь занимает лучшее место в начале партии."},
          {san:"Nc6",color:"b",note:"Конь защищает пешку e5 — теперь её нельзя просто взять. Конь выходит на лучшее поле и помогает контролировать центр."},
          {san:"Bb5",color:"w",note:"⭐ Испанская партия! Слон нападает на коня c6, который защищает пешку e5. Если конь уйдёт, белые смогут взять e5. Постоянное давление!"},
          {san:"a6",color:"b",note:"⭐ Ход Морфи! Маленькая пешка прогоняет белого слона с b5. Слон должен отступить — чёрные выигрывают время и освобождают позицию."},
          {san:"Ba4",color:"w",note:"Слон отступает на a4, но продолжает следить за конём c6. Давление на пешку e5 сохраняется. Слон ждёт момента для решающего удара."},
          {san:"Nf6",color:"b",note:"Конь атакует пешку e4 — теперь белые должны её защищать! Чёрные развивают фигуру и создают угрозу одновременно."},
          {san:"O-O",color:"w",note:"Рокировка! Король переходит на g1 за пешки, а ладья с h1 перепрыгивает на f1. Король в безопасности, ладья готова выйти в центр."},
          {san:"Be7",color:"b",note:"Слон занимает e7, открывая путь для рокировки чёрного короля. После этого хода чёрные тоже спрячут короля за пешки."},
          {san:"Re1",color:"w",note:"⭐ Ладья переходит на e1 и усиливает давление на пешку e5 по линии e! Снова и снова ладья будет нападать на эту важную пешку чёрных."},
          {san:"b5",color:"b",note:"Пешка b5 прогоняет слона с a4. Теперь белый слон должен уйти снова. Чёрные захватывают пространство на ферзевом фланге и ограничивают белого слона."},
          {san:"Bb3",color:"w",note:"Слон отступает на b3, сохраняя давление на позицию чёрных. Отсюда он следит за полем f7 и готовится к манёврам на ферзевом фланге."},
          {san:"d6",color:"b",note:"Пешка d6 укрепляет центр и поддерживает e5. Чёрные строят классическую испанскую крепость. Позиция прочная, но белые продолжают давить."},
          {san:"c3",color:"w",note:"⭐ Белые готовят план d4! Пешка c3 защищает b4 и создаёт базу для продвижения d2-d4, которое взорвёт центр. Это основной план в Испанской партии."},
          {san:"O-O",color:"b",note:"Рокировка — чёрный король прячется. Теперь чёрные могут активизировать ладьи по центральным линиям и продолжить развитие фигур."},
          {san:"h3",color:"w",note:"Профилактический ход! Пешка h3 не даёт чёрным сыграть Bg4 и связать коня f3. Белые предотвращают неприятную связку перед началом d4."},
          {san:"Na5",color:"b",note:"⭐ Конь прыгает на a5 и атакует слона b3! Если белые не уберут слона, конь возьмёт его и разрушит структуру белых. Активный манёвр чёрных на ферзевом фланге."},
        ],
        quiz: [
          {q:"Bb5 — смысл?", opts:["Атака","Давление на Nc6, защищающего e5","Развитие","Рокировка"], ans:1, exp:"Bb5 угрожает взять Nc6 и выиграть e5."},
          {q:"a6 — зачем?", opts:["Ошибка","Прогнать слона b5","Центр","Ладья"], ans:1, exp:"a6 прогоняет слона на a4."},
          {q:"Re1 — цель?", opts:["Защита","Давление на e5 по линии e","Атака f7","Рокировка"], ans:1, exp:"Ладья усиливает давление на e5."},
        ]
      },
      {
        id: "berlin", name: "Берлинская стена", eco: "C65",
        moves: [
          {san:"e4",color:"w",note:"Пешка занимает центр — открытая игра начинается! Она занимает важное пространство и открывает диагонали для слонов."},
          {san:"e5",color:"b",note:"Симметричный ответ — чёрные тоже занимают центр. В середине доски встретились две пешки. Начнётся борьба за e5."},
          {san:"Nf3",color:"w",note:"Конь атакует пешку e5 — чёрные должны её защитить немедленно, иначе потеряют пешку. Конь занимает лучшее место."},
          {san:"Nc6",color:"b",note:"Конь защищает e5 и выходит на хорошее поле. Теперь пешку e5 нельзя взять так просто."},
          {san:"Bb5",color:"w",note:"Испанская! Слон нападает на коня c6, который защищает пешку e5. Создаётся долгосрочное давление на позицию чёрных."},
          {san:"Nf6",color:"b",note:"⭐ Берлин! Вместо a6 конь атакует пешку e4 — смелый ход! Чёрные сами создают угрозу вместо того, чтобы просто защищаться."},
          {san:"O-O",color:"w",note:"Рокировка — король прячется, ладья выходит. Белые готовят ход Re1, чтобы поддержать пешку e4."},
          {san:"Nxe4",color:"b",note:"⭐ Конь берёт пешку e4! Чёрные выигрывают пешку. Но теперь белые серией ходов вернут её обратно с хорошей позицией."},
          {san:"d4",color:"w",note:"Белые атакуют центр и готовятся отыграть пешку e4. Начинается тактическая борьба — чья игра будет быстрее?"},
          {san:"Nd6",color:"b",note:"Конь отступает на d6, освобождая поле e4. Он защищает пешку e5 и занимает неплохую позицию."},
          {san:"Bxc6",color:"w",note:"Слон берёт коня c6 — теперь у чёрных сдвоенные пешки! Пешечная структура чёрных ослабла, но они получают пару слонов."},
          {san:"dxc6",color:"b",note:"Пешка берёт слона — принимаем сдвоенные пешки c6 и c7. Это слабость, но взамен открывается диагональ для слона."},
          {san:"dxe5",color:"w",note:"Белые берут пешку e5 и восстанавливают материальное равенство. Берлинская стена — надёжная и крепкая структура — сложилась."},
          {san:"Nf5",color:"b",note:"Конь прыгает на f5 — отличная позиция! Отсюда он нападает на пешку e3 и контролирует центральные поля d4 и h4. Конь стоит очень активно."},
          {san:"Qxd8",color:"w",note:"⭐ Белые предлагают размен ферзей! Это ведёт к знаменитому Берлинскому эндшпилю. Казалось бы, чёрным выгодно, но этот эндшпиль очень трудно выиграть."},
          {san:"Kxd8",color:"b",note:"⭐ Чёрные вынуждены брать ферзём. Теперь у чёрных нет рокировки и король уязвим, но позиция очень крепкая. Именно этот эндшпиль принёс Крамнику чемпионский титул в 2000 году!"},
          {san:"Nc3",color:"w",note:"Конь развивается и нападает на коня f5. Белые начинают активизировать фигуры в этом сложном эндшпиле. Работа в эндшпиле требует большой точности."},
          {san:"Ke8",color:"b",note:"Чёрный король возвращается на e8, уходя с угроз. В этом эндшпиле король чёрных часто ходит на e7 или d7, активно участвуя в защите и контригре."},
        ],
        quiz: [
          {q:"Почему Берлин — стена?", opts:["Нет смысла","Надёжная структура после размена ферзей","Случайно","Имя"], ans:1, exp:"После Qxd8 позиция черных почти неприступна."},
          {q:"Кто популяризировал Берлин?", opts:["Фишер","Крамник — матч 2000","Таль","Карпов"], ans:1, exp:"Крамник выиграл матч у Каспарова 2000 через Берлин."},
          {q:"Преимущество?", opts:["Острота","Надёжность, лёгкое уравнение","Атака","Мат"], ans:1, exp:"Лёгкое уравнение в надёжном эндшпиле."},
        ]
      },
    ]
  },
  {
    id: "london", name: "Лондонская система", emoji: "🎭",
    playAs: "white", color: "#8E44AD",
    desc: "1.d4 2.Nf3 3.Bf4 — надёжность без теории.",
    idea: "Белые строят надёжную пирамидальную структуру: d4, Nf3, Bf4, e3, Nbd2. Система универсальна — работает против большинства ответов чёрных без глубокого знания теории. Любимый дебют Магнуса Карлсена на быстрых шахматах.",
    variations: [
      {
        id: "classical", name: "Классическая", eco: "D02",
        moves: [
          {san:"d4",color:"w",note:"Пешка d4 занимает центр доски и контролирует поля e5 и c5. Это открывает диагонали для слонов и начинает ферзевый дебют."},
          {san:"d5",color:"b",note:"Чёрные отвечают симметрично — тоже занимают центр. Обе стороны контролируют центральные поля."},
          {san:"Nf3",color:"w",note:"Конь занимает лучшее место в начале. Он контролирует e5 и d4, защищает пешки и готовит рокировку."},
          {san:"Nf6",color:"b",note:"Конь выходит на f6 — атакует центр и готовит рокировку. Оба коня хорошо развиты."},
          {san:"Bf4",color:"w",note:"⭐ Лондонский слон выходит на f4 — ключевой ход системы! Слон занимает отличную диагональ и уже не заперт своими пешками. Это секрет Лондона."},
          {san:"e6",color:"b",note:"Чёрные строят надёжную структуру. Пешка e6 укрепляет d5 и открывает путь для слона f8."},
          {san:"e3",color:"w",note:"Пешка e3 защищает слона f4 и открывает диагональ для слона f1. Лондонская структура строится шаг за шагом."},
          {san:"Bd6",color:"b",note:"Слон атакует белого слона f4, предлагая размен. Чёрные хотят избавиться от важного лондонского слона."},
          {san:"Bg3",color:"w",note:"Слон отступает на g3, избегая размена. Он сохраняет позицию и продолжает контролировать поля e5 и c7."},
          {san:"O-O",color:"b",note:"Рокировка — чёрный король прячется в безопасное место. Фигуры развиты, позиция надёжная."},
          {san:"Nbd2",color:"w",note:"⭐ Конь на d2 — гибкий манёвр Лондонской системы! Отсюда он может пойти на f1 или b3 и не блокирует слона c1. Умное расположение."},
          {san:"c5",color:"b",note:"Чёрные атакуют центр d4 пешкой c5. Это главный способ создать контригру против Лондонской системы. Нужно разрушить стабильный центр белых."},
          {san:"c3",color:"w",note:"Белые укрепляют центр, защищая пешку d4. Пешка c3 создаёт надёжную базу и не даёт чёрным легко разрушить центральную структуру белых."},
          {san:"Nc6",color:"b",note:"Конь занимает c6, добавляя давление на пешку d4. Чёрные сосредотачивают силы для атаки центра белых сразу несколькими фигурами."},
          {san:"h3",color:"w",note:"Профилактика! Пешка h3 не даёт слону выйти на g4 и связать коня f3. Без этого хода слон мог бы сильно затруднить планы белых."},
          {san:"cxd4",color:"b",note:"⭐ Чёрные наконец берут пешку d4! Открывается игра в центре. После этого белые возьмут назад и позиция изменится — у чёрных будет контригра по открытой линии c."},
          {san:"cxd4",color:"w",note:"Пешка c3 берёт назад на d4. Центр восстановлен, но у чёрных теперь открытая линия c для ладьи. Начинается позиционная борьба в равной позиции."},
          {san:"Qc7",color:"b",note:"Ферзь активизируется на c7, давя на центр и готовя выход ладьи на c8. Чёрные завершают развитие и готовы к активным действиям по линии c."},
        ],
        quiz: [
          {q:"Ключевой ход Лондона?", opts:["d4","3.Bf4 — лондонский слон","e3","Nbd2"], ans:1, exp:"Bf4 — основа лондонской системы."},
          {q:"Преимущество?", opts:["Теория","Без зубрёжки — надёжная позиция","Острота","Мат"], ans:1, exp:"Минимум теории, максимум надёжности."},
          {q:"Карлсен играет?", opts:["Нет","Да — регулярно на высшем уровне","Редко","Только блиц"], ans:1, exp:"Карлсен применяет Лондон и побеждает сильнейших."},
        ]
      },
      {
        id: "vs_kid", name: "Против КИЗ", eco: "A45",
        moves: [
          {san:"d4",color:"w",note:"Пешка захватывает центр. Начинается Лондонская система — надёжный выбор против любого ответа чёрных."},
          {san:"Nf6",color:"b",note:"Конь выходит на f6. Чёрные начинают строить Старо-Индийскую структуру с фианкетто слона на g7."},
          {san:"Nf3",color:"w",note:"Конь занимает f3 — лучшее место. Он атакует центр, защищает d4 и готовит рокировку."},
          {san:"g6",color:"b",note:"Чёрные готовят фианкетто слона на g7. Это начало Старо-Индийской структуры — крепкой и опасной системы."},
          {san:"Bf4",color:"w",note:"⭐ Лондонский слон выходит на f4 пораньше. Белые не дают чёрным построить их любимую структуру свободно и избегают острой теории Старо-Индийской."},
          {san:"Bg7",color:"b",note:"⭐ Фианкетто! Слон встаёт на g7 и будет давить по длинной диагонали. Это сердце Старо-Индийской защиты — мощная позиция."},
          {san:"e3",color:"w",note:"Лондонская структура строится: пешка e3 защищает слона f4 и готовит выход слона f1 на d3."},
          {san:"d6",color:"b",note:"Чёрные укрепляют пешку e5 и строят классическую Старо-Индийскую крепость d6-e5."},
          {san:"h3",color:"w",note:"⭐ Важный профилактический ход! Он не даёт чёрному слону выйти на g4 и связать коня f3. Без h3 слон мог бы сильно мешать белым."},
          {san:"O-O",color:"b",note:"Рокировка — чёрные прячут короля. Основная структура Старо-Индийской построена."},
          {san:"Be2",color:"w",note:"Слон занимает e2, освобождая d3 и готовя рокировку. Белые аккуратно завершают развитие всех фигур."},
          {san:"c5",color:"b",note:"Чёрные атакуют пешку d4. Это главный способ создать контригру в позициях с закрытым центром — подорвать базу белого центра."},
          {san:"O-O",color:"w",note:"Рокировка! Белые прячут короля и подключают ладью к игре. Теперь слон e2 и ладья f1 работают в полную силу."},
          {san:"Nc6",color:"b",note:"Конь развивается на c6, поддерживая пешку e5 и усиливая давление на центр белых. Чёрные заканчивают развитие фигур."},
          {san:"c3",color:"w",note:"Белые защищают центр от атаки c5. Пешка c3 надёжно держит структуру, хотя и немного ограничивает манёвренность белых."},
          {san:"e5",color:"b",note:"⭐ Чёрные занимают e5! Эта пешечная цепь d6-e5 — классика Старо-Индийской защиты. Теперь у чёрных крепкий центр и они готовят атаку f5."},
          {san:"Bg3",color:"w",note:"Слон перемещается с f4 на g3, избегая размена. Он продолжает контролировать центральные поля и ждёт удобного момента для активных действий."},
          {san:"Re8",color:"b",note:"Ладья занимает e8 — стратегически важную линию. Она поддерживает пешку e5 и готовит прорыв f5-f4 в стиле Старо-Индийской атаки."},
        ],
        quiz: [
          {q:"h3 зачем?", opts:["Атака","Блокируем Bg4 — не свяжут Nf3","Защита","Ошибка"], ans:1, exp:"h3 предотвращает Bg4 и связку коня f3."},
          {q:"Лондон против КИЗ?", opts:["Плохо","Избегаем острой теории КИЗ","Не работает","Ошибка"], ans:1, exp:"Надёжная позиция без знания теории КИЗ."},
          {q:"Универсальность?", opts:["Только d5","Против d5, Nf6, g6 — одна схема","Только e5","Нет"], ans:1, exp:"Одна система против многих ответов черных."},
        ]
      },
    ]
  },
  {
    id: "catalan", name: "Каталонское начало", emoji: "🏔️",
    playAs: "white", color: "#3498DB",
    desc: "3.g3 Bg2 — Каталонский слон давит на ферзевый фланг.",
    idea: "Белые сочетают Ферзевый гамбит с фианкетто слона на g2. Слон g2 давит по длинной диагонали a8-h1, создавая постоянное давление на ферзевый фланг чёрных. Каталонское начало — любимый дебют Крамника и Карлсена в классических партиях.",
    variations: [
      {
        id: "open", name: "Открытый (dxc4)", eco: "E04",
        moves: [
          {san:"d4",color:"w",note:"Пешка d4 занимает центр доски и контролирует поля e5 и c5. Она открывает диагонали для слонов и начинает ферзевый дебют."},
          {san:"d5",color:"b",note:"Чёрные отвечают симметрично — тоже занимают центр. Обе стороны контролируют центральные поля. Борьба только начинается!"},
          {san:"c4",color:"w",note:"Ферзевый гамбит! Белая пешка нападает на d5. Если чёрные её возьмут, белые потом отыграют назад с хорошей позицией."},
          {san:"e6",color:"b",note:"Чёрные защищают пешку d5 пешкой e6. Строится надёжная крепость. Позиция закрытая и прочная."},
          {san:"Nf3",color:"w",note:"Конь выходит на f3 — лучшее место. Он контролирует центральные поля e5 и d4 и готовит рокировку."},
          {san:"Nf6",color:"b",note:"Конь выходит на f6, борется за центр и готовит выход остальных фигур."},
          {san:"g3",color:"w",note:"⭐ Вот секрет Каталона! Пешка готовит место для слона на g2. Слон встанет там и будет давить по всей длинной диагонали a8-h1."},
          {san:"Be7",color:"b",note:"Слон занимает e7, открывая путь для рокировки. Чёрные строят надёжную оборонительную позицию."},
          {san:"Bg2",color:"w",note:"⭐ Каталонский слон вышел на g2! Теперь он давит по длинной диагонали a8-h1 прямо на ферзевый фланг чёрных. Главное оружие Каталона."},
          {san:"O-O",color:"b",note:"Рокировка — чёрный король прячется в безопасное место. Фигуры завершают развитие."},
          {san:"O-O",color:"w",note:"Рокировка! Теперь каталонский слон g2 полностью активен и давит на ферзевый фланг чёрных. Белые готовы к позиционной борьбе."},
          {san:"dxc4",color:"b",note:"⭐ Открытый вариант! Чёрные берут пешку c4. У них теперь лишняя пешка, но её трудно удержать — белые будут её атаковать снова и снова."},
          {san:"Qc2",color:"w",note:"Ферзь выходит на c2 и нападает на пешку c4. Белые хотят вернуть её обратно. Начинается борьба за эту важную лишнюю пешку."},
          {san:"Nc6",color:"b",note:"Конь занимает c6, помогая удержать пешку c4 и развивая фигуры. Чёрные не торопятся отдавать лишнюю пешку."},
          {san:"Nd2",color:"w",note:"Белый конь идёт на d2, готовясь прыгнуть на c4 и вернуть пешку. Конь на d2 — типичный манёвр в каталонских позициях."},
          {san:"Na5",color:"b",note:"Конь идёт с c6 на a5, атакуя ферзя c2 и готовя защиту пешки c4 через Nc4. Чёрные маневрируют, стремясь сохранить лишний материал."},
          {san:"Nxc4",color:"w",note:"Конь наконец-то берёт пешку c4! Белые восстанавливают материальное равенство. Борьба за эту пешку завершена, начинается позиционная игра."},
          {san:"Nxc4",color:"b",note:"Конь с a5 берёт коня c4 — размен коней в центре. Позиция упрощается, но борьба продолжается по другим направлениям."},
          {san:"Qxc4",color:"w",note:"Ферзь берёт коня c4 и занимает активную позицию в центре. Каталонский слон g2 продолжает давить по длинной диагонали на всю позицию чёрных."},
        ],
        quiz: [
          {q:"Каталонский слон?", opts:["Любой","Слон g2 — давит по a8-h1","c1 слон","Ферзь"], ans:1, exp:"Слон g2 давит на ферзевый фланг по длинной диагонали."},
          {q:"dxc4 для черных?", opts:["Ошибка","Лишняя пешка c4","Слабость","Центр"], ans:1, exp:"Чёрные берут пешку — нужно её точно защищать."},
          {q:"Кто популяризировал Каталон?", opts:["Алёхин","Крамник и Карлсен","Таль","Фишер"], ans:1, exp:"Крамник и Карлсен — главные мастера Каталонского начала."},
        ]
      },
      {
        id: "closed", name: "Закрытый (c6)", eco: "E06",
        moves: [
          {san:"d4",color:"w",note:"Пешка d4 захватывает центр доски. Она контролирует поля e5 и c5 и открывает дорогу для слонов."},
          {san:"d5",color:"b",note:"Чёрные тоже занимают центр. Встреча двух центральных пешек — классика ферзевых дебютов."},
          {san:"c4",color:"w",note:"Ферзевый гамбит! Белая пешка нападает на d5 с фланга. Она предлагает чёрным взять её и выйти вперёд."},
          {san:"e6",color:"b",note:"Чёрные защищают пешку d5 пешкой e6. Строится надёжная крепость. Слон c8 пока заперт, но структура прочная."},
          {san:"Nf3",color:"w",note:"Конь занимает f3 — лучшее поле в начале. Он контролирует центр и готовит будущую рокировку."},
          {san:"Nf6",color:"b",note:"Конь выходит на f6, борется за центральные поля и готовит рокировку."},
          {san:"g3",color:"w",note:"Каталон! Пешка готовит место для слона на g2. Это начало каталонской системы с мощным фианкетто."},
          {san:"Be7",color:"b",note:"Слон занимает e7, готовя рокировку. Чёрные строят надёжную позицию."},
          {san:"Bg2",color:"w",note:"⭐ Каталонский слон встал на g2! Теперь он давит по длинной диагонали на всю позицию чёрных. Мощная фигура!"},
          {san:"O-O",color:"b",note:"Рокировка — чёрный король в безопасности за пешками."},
          {san:"O-O",color:"w",note:"Рокировка — белые тоже прячут короля. Теперь слон g2 полностью активен и давит по длинной диагонали."},
          {san:"c6",color:"b",note:"⭐ Закрытый вариант! Пешка защищает d5, не отдавая пешку c4. Чёрные держат центр закрытым и сохраняют устойчивую, прочную позицию."},
          {san:"Qc2",color:"w",note:"Ферзь давит на пешечный центр чёрных. Белые готовят e4 или Nd2-Nb3, продолжая усиливать давление."},
          {san:"Nbd7",color:"b",note:"Конь выходит на d7 с поля b8 — типичный манёвр в закрытом Каталоне. Он готовится пойти на f8 или e5, поддерживая центральные пешки чёрных."},
          {san:"Nbd2",color:"w",note:"Белый конь идёт на d2, готовясь к манёврам. Он может пойти на b3 или e4, усиливая давление на центр чёрных."},
          {san:"b6",color:"b",note:"Пешка b6 готовит выход слона на b7, откуда он будет давить по длинной диагонали. Чёрные планируют активизировать своего пассивного ферзевого слона."},
          {san:"e4",color:"w",note:"⭐ Белые вскрывают центр! Пешка e4 атакует пешечную цепь чёрных. После этого хода позиция становится острее и слон g2 получает больше простора."},
          {san:"dxe4",color:"b",note:"Чёрные берут пешку e4, открывая центр. Теперь позиция вскрывается и начинается тактическая игра. Каталонский слон g2 становится очень грозным!"},
          {san:"Nxe4",color:"w",note:"Конь берёт пешку e4 и занимает мощный центральный пост. Конь на e4 отлично работает с каталонским слоном g2, создавая сильное давление на позицию чёрных."},
        ],
        quiz: [
          {q:"c6 — идея?", opts:["Ошибка","Надёжная защита без потери пешки","Атака","Ладья"], ans:1, exp:"c6 укрепляет d5, не отдаёт пешку c4."},
          {q:"Закрытый для кого?", opts:["Тактиков","Позиционных — Петросян, Карпов","Всех","Начинающих"], ans:1, exp:"Позиционные игроки предпочитают закрытый Каталон."},
          {q:"Слон g2 в закрытой позиции?", opts:["Бесполезен","Ждёт вскрытия — потом прорывается","Нет роли","Защита"], ans:1, exp:"Слон временно ограничен, но обретает силу при вскрытии."},
        ]
      },
    ]
  },
  {
    id: "grunfeld", name: "Защита Грюнфельда", emoji: "🐉",
    playAs: "black", color: "#27AE60",
    desc: "1...d5 против 1.d4 — отдаём центр и разрушаем его слоном g7.",
    idea: "Чёрные сознательно уступают центр белым, а затем атакуют его гиперсовременными методами. Слон g7 по диагонали a1-h8 давит на центральные пешки, а удары c5 и e5 разрушают позицию белых. Это дебют Каспарова — он использовал его во всех матчах с Карповым.",
    variations: [
      {
        id: "exchange", name: "Разменный вариант", eco: "D85",
        moves: [
          {san:"d4",color:"w",note:"Пешка захватывает центр доски — начало ферзевых дебютов."},
          {san:"Nf6",color:"b",note:"Конь выходит на f6 — лучшее место для коня. Он атакует центр и готовит фианкетто слона на g7."},
          {san:"c4",color:"w",note:"Пешка атакует центр с фланга, строя пространственное преимущество."},
          {san:"g6",color:"b",note:"⭐ Грюнфельд начинается! Пешка g6 готовит место для слона на g7. Слон встанет туда и будет атаковать весь центр белых по длинной диагонали."},
          {san:"Nc3",color:"w",note:"Конь занимает c3 и защищает пешку d4. Центр белых становится крепче."},
          {san:"d5",color:"b",note:"⭐ Ключевой ход! Пешка бросает вызов центру белых. Белые возьмут на d5 и построят огромный центр — но слон g7 его будет разрушать!"},
          {san:"cxd5",color:"w",note:"Белые берут пешку d5, открывая линию c. Они строят большой центральный кулак из пешек."},
          {san:"Nxd5",color:"b",note:"Конь берёт пешку d5 и занимает мощный центральный пост. Белые скоро прогонят его, но чёрные успеют навредить."},
          {san:"e4",color:"w",note:"⭐ Белые строят огромный центр из трёх пешек c3, d4, e4! Они занимают половину доски. Кажется очень мощно — но слон g7 будет их атаковать!"},
          {san:"Nxc3",color:"b",note:"⭐ Конь берёт белого коня c3! Теперь у белых появятся сдвоенные пешки. Чёрные специально создают слабость в структуре белых."},
          {san:"bxc3",color:"w",note:"Пешка берёт коня. Теперь у белых три пешки в центре c3, d4, e4. Мощный центр — и одновременно мишень для атаки слоном g7!"},
          {san:"Bg7",color:"b",note:"⭐ Слон встаёт на g7 — главное оружие Грюнфельда! Отсюда он давит по длинной диагонали прямо на пешки c3, d4, e4. Центр белых под ударом!"},
          {san:"Bc4",color:"w",note:"Слон выходит на c4, занимает активную позицию и защищает центральные пешки. Белые хотят воспользоваться своим пространственным преимуществом."},
          {san:"O-O",color:"b",note:"Рокировка — чёрный король прячется в безопасное место. Теперь слон g7 полностью активен и давит по длинной диагонали на центр белых."},
          {san:"Nf3",color:"w",note:"Конь наконец развивается на f3 — лучшее поле. Он контролирует центральные поля и готовит рокировку. Белые завершают развитие."},
          {san:"c5",color:"b",note:"⭐ Чёрные атакуют центр d4! Пешка c5 — важнейший контрудар в Грюнфельде. Если белые не ответят точно, центр начнёт рушиться под давлением слона g7."},
          {san:"Be3",color:"w",note:"Слон занимает e3, защищает пешку d4 и контролирует важные поля. Белые укрепляют свой большой центр против атак чёрных."},
          {san:"O-O",color:"w",note:"Рокировка — белые прячут короля. Теперь все фигуры развиты и белые готовы использовать своё пространственное преимущество в позиционной борьбе."},
          {san:"Nc6",color:"b",note:"Конь занимает c6 — ещё одна фигура нападает на пешку d4. Чёрные усиливают давление на центр. Слон g7 и оба коня давят на пешку d4 одновременно!"},
        ],
        quiz: [
          {q:"Философия Грюнфельда?", opts:["Держать центр","⭐ Отдать — потом атаковать","Рокировка","Атака фланга"], ans:1, exp:"Чёрные сознательно уступают центр, чтобы атаковать его слоном g7 и ударами c5."},
          {q:"Роль слона g7?", opts:["Защита","⭐ Атакует центр по диагонали h8-a1","Нет роли","Ладья"], ans:1, exp:"Слон g7 — главное оружие Грюнфельда, давит на пешки c3, d4, e4."},
          {q:"После Nxc3 bxc3 у белых?", opts:["Ничего","⭐ Три центральные пешки c3+d4+e4","Слабость","Конь"], ans:1, exp:"Большой центр — и сила, и мишень для атаки черных."},
        ]
      },
      {
        id: "russian", name: "Русская система", eco: "D97",
        moves: [
          {san:"d4",color:"w",note:"Пешка захватывает центр — начало ферзевого дебюта."},
          {san:"Nf6",color:"b",note:"Конь выходит на f6. Он атакует центр и готовит фианкетто слона на g7."},
          {san:"c4",color:"w",note:"Белые добавляют вторую пешку в центр, строя пространственное преимущество."},
          {san:"g6",color:"b",note:"Подготовка фианкетто. Слон встанет на g7 и будет атаковать центр белых."},
          {san:"Nc3",color:"w",note:"Конь защищает пешку d4 и занимает центральное поле."},
          {san:"d5",color:"b",note:"⭐ Грюнфельд! Пешка бросает вызов центру белых. Чёрные предлагают белым построить огромный центр — чтобы потом его разрушить слоном g7."},
          {san:"Nf3",color:"w",note:"⭐ Русская система! Конь идёт на f3 вместо размена на d5. Белые развиваются спокойно и сохраняют больше гибкости в позиции."},
          {san:"Bg7",color:"b",note:"⭐ Слон встаёт на g7 — сердце Грюнфельда! Теперь он давит по длинной диагонали на центр белых. Очень мощная фигура."},
          {san:"Qb3",color:"w",note:"⭐ Ферзь выходит на b3 и создаёт двойную угрозу! Он нападает одновременно на пешку d5 и пешку b7. Чёрные должны решить, что защищать."},
          {san:"dxc4",color:"b",note:"Чёрные берут пешку c4, освобождая d5. Теперь ферзь нападает только на b7, и чёрные готовы защититься."},
          {san:"Qxc4",color:"w",note:"Ферзь берёт пешку c4, возвращаясь в активную игру. Ферзь продолжает давить на позицию чёрных."},
          {san:"O-O",color:"b",note:"Рокировка — чёрный король прячется в безопасность. Теперь ладья h8 сможет выйти в центр."},
          {san:"e4",color:"w",note:"Белые строят большой центр! Пешки d4 и e4 занимают сердце доски. Начинается настоящая борьба за центральные поля."},
          {san:"Nc6",color:"b",note:"Конь занимает c6 с поля b8, атакуя пешку d4. Чёрные наращивают давление на центр белых — именно в этом смысл Грюнфельда!"},
          {san:"Be2",color:"w",note:"Слон занимает e2, готовя рокировку. Белые завершают развитие и не торопятся с активными действиями, укрепляя свою мощную центральную позицию."},
          {san:"e5",color:"b",note:"⭐ Чёрные занимают центр пешкой e5! Теперь пешка d4 под двойным ударом от Nc6 и e5. Слон g7 работает в полную силу по длинной диагонали через весь центр."},
          {san:"d5",color:"w",note:"Белые закрывают центр — пешка d5 убирает давление на d4. Теперь обе стороны будут атаковать на разных флангах. Белые — на ферзевом, чёрные — на королевском."},
          {san:"Na5",color:"b",note:"Конь прыгает на a5 и атакует ферзя c4. Белый ферзь вынужден уйти. Чёрные выигрывают темп и готовят контригру на ферзевом фланге через c5."},
          {san:"Qd3",color:"w",note:"Ферзь уходит на d3, избегая атаки. Отсюда он поддерживает пешку d5 и готовит дальнейшее развитие. Белые сохраняют сильный закрытый центр."},
        ],
        quiz: [
          {q:"Цель Qb3?", opts:["Развитие","⭐ Давление на d5 и b7 одновременно","Защита","Ошибка"], ans:1, exp:"Qb3 атакует пешку d5 и пешку b7 одновременно, создавая двойное давление."},
          {q:"Ответ на Qb3?", opts:["Qxb3","⭐ dxc4 — берём пешку","d4","e6"], ans:1, exp:"dxc4 берёт пешку и вскрывает центр в выгодный момент."},
          {q:"Кто разработал систему?", opts:["Ботвинник","⭐ Советская школа, Каспаров","Фишер","Алёхин"], ans:1, exp:"Русскую систему активно разрабатывала советская школа; Каспаров применял её в матчах с Карповым."},
        ]
      },
    ]
  },
  {
    id: "kid", name: "Старо-Индийская защита", emoji: "⚡",
    playAs: "black", color: "#E67E22",
    desc: "1...g6 2...Bg7 — крепость и атака на королевском фланге.",
    idea: "Чёрные строят крепкую позицию с фианкетто слона g7, а затем начинают штурм королевского фланга. Пока белые атакуют на ферзевом, чёрные бьют по королю: f5-f4, g5-h5. Каспаров, Фишер и Бронштейн сделали СЗИ символом динамичной контригры.",
    variations: [
      {
        id: "classical_kid", name: "Классическая система", eco: "E92",
        moves: [
          {san:"d4",color:"w",note:"Пешка захватывает центр — стандартное начало ферзевых дебютов."},
          {san:"Nf6",color:"b",note:"Конь выходит на f6 — лучшее место для коня. Он атакует центр и готовит фианкетто слона на g7."},
          {san:"c4",color:"w",note:"Белые добавляют вторую пешку в центр, строя пространственное преимущество."},
          {san:"g6",color:"b",note:"Пешка готовит место для слона на g7. Начало фианкетто — основы Старо-Индийской защиты."},
          {san:"Nc3",color:"w",note:"Конь защищает d4 и занимает активное центральное поле."},
          {san:"Bg7",color:"b",note:"⭐ Слон встаёт на g7! Отсюда он контролирует важную диагональ и будет защищать короля после рокировки. Это основа Старо-Индийской защиты."},
          {san:"e4",color:"w",note:"⭐ Белые строят огромный центр — три пешки c4, d4, e4! Они занимают много пространства. Но чёрные будут его атаковать через f5 и e5."},
          {san:"d6",color:"b",note:"⭐ Старо-Индийская структура! Пешка d6 укрепляет поле e5 и не даёт белым пройти туда. Скоро последует ход e5 — важнейший план чёрных."},
          {san:"Nf3",color:"w",note:"Конь занимает f3, контролирует центр и готовит рокировку."},
          {san:"O-O",color:"b",note:"Рокировка — чёрный король в безопасности! Теперь можно начинать активные действия против центра белых."},
          {san:"Be2",color:"w",note:"⭐ Классическая система! Слон занимает e2 — надёжная позиция. Белые завершают развитие и готовятся к рокировке."},
          {san:"e5",color:"b",note:"⭐ Ключевой ход! Пешка e5 захватывает центр и создаёт базу для атаки через f5. Чёрные готовят штурм королевского фланга белых."},
          {san:"O-O",color:"w",note:"Рокировка — белые прячут короля. Но осторожно: чёрные готовят штурм через f5, g5 и h5!"},
          {san:"Nc6",color:"b",note:"Конь выходит на c6 с поля b8, поддерживая пешку e5 и усиливая контроль над центром. Чёрные заканчивают развитие и готовятся к активным действиям."},
          {san:"d5",color:"w",note:"⭐ Белые закрывают центр! После d5 обе стороны атакуют на разных флангах. Белые пойдут c5 на ферзевом, а чёрные — f5-f4 на королевском. Начинается гонка атак!"},
          {san:"Ne7",color:"b",note:"Конь с c6 отступает на e7, готовясь к прыжку на f5 или g6 для поддержки штурма королевского фланга. Манёвр Nc6-Ne7-f5 — классический план Старо-Индийской."},
          {san:"Ne1",color:"w",note:"Конь отступает с f3 на e1! Это удивительный манёвр. Белые убирают коня с атакованного поля f3 и готовят продвижение пешки f3-f4 для контратаки."},
          {san:"Nf5",color:"b",note:"⭐ Конь прыгает на f5 — лучшее поле на доске! Отсюда он атакует пешку h4 (если она там будет), контролирует e3 и готовит штурм g5-h5. Мощная позиция!"},
          {san:"Nd3",color:"w",note:"Конь занимает d3 — активная позиция. Отсюда он атакует коня f5 и поддерживает продвижение c5. Белые готовы к активным действиям на ферзевом фланге."},
        ],
        quiz: [
          {q:"План черных в классике?", opts:["Ждать","⭐ Атака f5-f4 на королевском","Центр","Эндшпиль"], ans:1, exp:"Чёрные атакуют через f5-f4, белые отвечают через c5 на ферзевом фланге."},
          {q:"Зачем e5?", opts:["Атака e4","⭐ Захват центра, база для f5","Слон","Защита"], ans:1, exp:"e5 создаёт форпост и плацдарм для атаки через f5-f4."},
          {q:"Каспаров и СЗИ?", opts:["Редко","⭐ Главное оружие за чёрных","Молодость","Никогда"], ans:1, exp:"Каспаров сделал Старо-Индийскую своим главным оружием за чёрных."},
        ]
      },
      {
        id: "mar_del_plata", name: "Мар-дель-Плата", eco: "E99",
        moves: [
          {san:"d4",color:"w",note:"Пешка захватывает центр — начало ферзевых дебютов."},
          {san:"Nf6",color:"b",note:"Конь выходит на f6, атакует центр и готовит фианкетто слона."},
          {san:"c4",color:"w",note:"Белые строят большой центр двумя пешками."},
          {san:"g6",color:"b",note:"Подготовка фианкетто слона — основа Старо-Индийской."},
          {san:"Nc3",color:"w",note:"Конь защищает d4 и занимает центральное поле."},
          {san:"Bg7",color:"b",note:"Слон встаёт на g7 — мощная позиция по длинной диагонали. Сердце Старо-Индийской."},
          {san:"e4",color:"w",note:"Белые строят огромный центр c4-d4-e4. Много пространства — но это и мишень для атаки."},
          {san:"d6",color:"b",note:"Старо-Индийская структура — d6 укрепляет e5 и готовит штурм через f5."},
          {san:"Nf3",color:"w",note:"Конь занимает f3, завершая развитие белых коней."},
          {san:"O-O",color:"b",note:"Рокировка — чёрные прячут короля и готовятся к атаке на королевский фланг белых."},
          {san:"Be2",color:"w",note:"Классическая система — слон на e2. Белые аккуратно завершают развитие."},
          {san:"e5",color:"b",note:"Пешка захватывает центр и создаёт базу для будущего штурма через f5-f4."},
          {san:"O-O",color:"w",note:"Рокировка. Но скоро начнётся штурм на королевском фланге!"},
          {san:"Nc6",color:"b",note:"Конь занимает c6, усиливая контроль над центром и поддерживая пешку e5."},
          {san:"d5",color:"w",note:"⭐ Белые закрывают центр! Когда центр закрыт, обе стороны атакуют на разных флангах. Белые пойдут на ферзевый, чёрные — на королевский."},
          {san:"Ne7",color:"b",note:"Конь отступает на e7, откуда он готовится прыгнуть на f5 или g6 для поддержки штурма."},
          {san:"Nd2",color:"w",note:"Конь готовится пойти на b3, а потом на c5 — атака белых на ферзевом фланге начинается."},
          {san:"f5",color:"b",note:"⭐ Штурм начинается! Пешка идёт к f4, g5, h5. Чёрные атакуют короля белых. Это самая захватывающая атака в шахматах!"},
          {san:"a4",color:"w",note:"Белые начинают собственный штурм на ферзевом фланге! Пешка a4 готовит a5, которая будет давить на позицию чёрных и создавать проходную пешку. Гонка атак продолжается!"},
          {san:"f4",color:"b",note:"⭐ Штурм продолжается! Пешка f5-f4 продвигается вперёд, ограничивая коня e3 и готовя g5-h5. Чёрные должны атаковать быстро, пока белые не прорвались на ферзевом."},
        ],
        quiz: [
          {q:"Цель f5?", opts:["Ошибка","⭐ Штурм королевского фланга f4-g5","Слон","Защита e5"], ans:1, exp:"f5 начинает штурм: f4, g5, Ng6 с матовыми угрозами на короля белых."},
          {q:"Почему d5 ведёт к Мар-дель-Плата?", opts:["Случайно","⭐ Закрытый центр — атакуй на фланге","Защита","Ферзь"], ans:1, exp:"После d5 центр закрыт, и черные немедленно начинают штурм через f5."},
          {q:"Назван в честь?", opts:["Гроссмейстера","⭐ Аргентинского города, турнир 1953","Испании","Страны"], ans:1, exp:"Вариант получил имя на турнире в Мар-дель-Плата (Аргентина) в 1953 году."},
        ]
      },
    ]
  },
  {
    id: "english", name: "Английское начало", emoji: "🎩",
    playAs: "white", color: "#1ABC9C",
    desc: "1.c4 — фланговый дебют, гибкий контроль центра.",
    idea: "Белые начинают с фланга, избегая прямого столкновения в центре. c4 контролирует d5 косвенно, сохраняя гибкость. Английское часто транспонирует в другие дебюты — Ферзевый гамбит, Нимцович. Ботвинник, Карпов и Крамник применяли его как универсальное оружие.",
    variations: [
      {
        id: "symmetric", name: "Симметричный вариант", eco: "A30",
        moves: [
          {san:"c4",color:"w",note:"⭐ Английское начало! Вместо d4 белые ходят c4. Пешка контролирует поле d5 и создаёт гибкую позицию без прямых столкновений в центре."},
          {san:"c5",color:"b",note:"Симметричный ответ! Чёрные тоже ходят c5, создавая зеркальную позицию. Борьба за центр ведётся с флангов."},
          {san:"Nc3",color:"w",note:"Конь занимает c3 и поддерживает пешку c4. Оба коня будут контролировать центральные поля."},
          {san:"Nf6",color:"b",note:"Конь занимает f6 — лучшее место. Он атакует центр и готовит развитие остальных фигур."},
          {san:"g3",color:"w",note:"⭐ Белые готовят фианкетто! Пешка g3 открывает место для слона на g2. Слон встанет там и будет давить по длинной диагонали на весь центр."},
          {san:"d5",color:"b",note:"Чёрные пробивают центр пешкой d5, пытаясь захватить пространство в середине доски."},
          {san:"cxd5",color:"w",note:"Белые берут пешку d5, открывая линию c. Начинается борьба за центральные поля."},
          {san:"Nxd5",color:"b",note:"Конь берёт d5 — сильная позиция в центре! Конь стоит отлично, но белые могут его атаковать."},
          {san:"Bg2",color:"w",note:"⭐ Слон встаёт на g2 — теперь он давит по диагонали a8-h1 на ферзевый фланг чёрных. Английская идея в действии!"},
          {san:"Nc7",color:"b",note:"Конь отступает с d5 на c7, чтобы не быть атакованным. Он продолжает участвовать в игре с другой позиции."},
          {san:"Nf3",color:"w",note:"Конь занимает f3 — центральное поле. Он поддерживает слона g2 и готовит рокировку."},
          {san:"Nc6",color:"b",note:"Конь занимает c6, помогая контролировать важные центральные поля."},
          {san:"O-O",color:"w",note:"Рокировка — король прячется, а слон g2 становится полностью активным. Белые готовы к позиционной борьбе."},
          {san:"d3",color:"w",note:"Пешка d3 подпирает центр и открывает диагональ для слона c1. Белые строят надёжную позицию, не форсируя события. Типичный план английского начала."},
          {san:"Be7",color:"b",note:"Слон занимает e7, готовя рокировку. Чёрные аккуратно завершают развитие фигур и готовятся к активным действиям в центре."},
          {san:"Be3",color:"w",note:"Слон выходит на e3, контролируя центральные поля d4 и f4. Он защищает пешки и поддерживает готовящееся наступление белых."},
          {san:"d6",color:"b",note:"Пешка d6 укрепляет позицию чёрных и готовит будущий подрыв d5. Чёрные строят прочную пешечную структуру и готовятся к контригре."},
          {san:"Qd2",color:"w",note:"Ферзь занимает d2, готовя рокировку или наступление. Белые координируют все фигуры для планомерного давления на позицию чёрных по всей доске."},
          {san:"O-O",color:"b",note:"Рокировка — чёрный король в безопасности! Теперь обе стороны полностью развиты и начинается основная позиционная борьба. Чёрные готовы защищаться и контратаковать."},
        ],
        quiz: [
          {q:"Идея g3 в английском?", opts:["Атака","⭐ Фианкетто слона, давление на d5","Защита","Пешка"], ans:1, exp:"g3 подготавливает фианкетто Bg2, откуда слон давит на центр и ферзевый фланг."},
          {q:"Стиль английского?", opts:["Острый","⭐ Позиционный, манёвренный","Гамбитный","Атака"], ans:1, exp:"Английское начало — позиционный дебют без ранних острых столкновений."},
          {q:"Кто применяет английское?", opts:["Только начинающие","⭐ Карлсен, Крамник, Ботвинник","Таль","Фишер"], ans:1, exp:"Английское любят позиционные гроссмейстеры: Ботвинник, Крамник, Карлсен."},
        ]
      },
      {
        id: "e5_variation", name: "Вариант с 1...e5", eco: "A22",
        moves: [
          {san:"c4",color:"w",note:"Английское начало. Белые контролируют поле d5 с фланга, избегая прямых столкновений в центре."},
          {san:"e5",color:"b",note:"⭐ Не симметрия! Чёрные идут e5 вместо c5. Пешка сразу занимает центр и не даёт белым поставить туда свои пешки."},
          {san:"Nc3",color:"w",note:"Конь поддерживает пешку c4 и занимает центральное поле c3."},
          {san:"Nf6",color:"b",note:"Конь атакует пешку c4 и занимает лучшее место. Развитие продолжается."},
          {san:"g3",color:"w",note:"Белые готовят фианкетто слона на g2. Слон будет давить по длинной диагонали."},
          {san:"d5",color:"b",note:"Чёрные занимают центр второй пешкой. Теперь у них сильная пешечная цепь e5-d5."},
          {san:"cxd5",color:"w",note:"Белые берут пешку d5, открывая линию c для ладьи."},
          {san:"Nxd5",color:"b",note:"Конь занимает сильный центральный пост d5. Отличная позиция для коня!"},
          {san:"Bg2",color:"w",note:"⭐ Слон встаёт на g2 и давит по всей длинной диагонали. Главное оружие в английском начале — активный слон."},
          {san:"Nb6",color:"b",note:"Конь отступает с d5 на b6, избегая атаки. Он будет помогать на ферзевом фланге."},
          {san:"Nf3",color:"w",note:"Конь занимает f3 — центральное поле. Готовит рокировку и контролирует центр."},
          {san:"Nc6",color:"b",note:"Конь занимает c6, контролируя центральные поля и поддерживая пешку e5."},
          {san:"O-O",color:"w",note:"Рокировка. Слон g2 полностью активен. Белые готовы к позиционной борьбе на длинных диагоналях."},
          {san:"Be7",color:"b",note:"Слон выходит на e7, открывая путь для рокировки. Чёрные строят надёжную позицию и готовятся к активным действиям в центре."},
          {san:"d3",color:"w",note:"Пешка d3 укрепляет центр и открывает диагональ для слона c1. Белые строят надёжную позицию, планируя давление по длинным диагоналям."},
          {san:"O-O",color:"b",note:"⭐ Рокировка — чёрные прячут короля! Теперь обе стороны рокированы и начинается основная борьба. Слон g2 создаёт постоянное давление на позицию чёрных."},
          {san:"Be3",color:"w",note:"Слон выходит на e3, защищая центральные поля. Белые координируют фигуры и готовятся к позиционному наступлению по всей доске."},
          {san:"Be6",color:"b",note:"Слон активизируется на e6, предлагая размен на e3. Чёрные хотят избавиться от важного белого слона и упростить позицию."},
          {san:"Qd2",color:"w",note:"Ферзь выходит на d2, поддерживая слона e3 и готовя рокировку в любую сторону. Белые готовы к основной позиционной борьбе."},
        ],
        quiz: [
          {q:"1...e5 против 1.c4?", opts:["Ошибка","⭐ Контроль центра, асимметрия","Слабость","Нет идеи"], ans:1, exp:"e5 создаёт асимметричный центр и даёт чёрным активную контригру."},
          {q:"Слон g2 давит?", opts:["На f7","⭐ По диагонали a8-h1","На d5","На e5"], ans:1, exp:"Слон g2 давит по длинной диагонали, особенно на d5 и ферзевый фланг."},
          {q:"Минус 1.c4 по сравнению с e4/d4?", opts:["Нет","⭐ Меньше прямого контроля центра","Слабость","Развитие"], ans:1, exp:"c4 контролирует центр косвенно, что даёт чёрным больше гибкости."},
        ]
      },
    ]
  },
  {
    id: "french", name: "Французская защита", emoji: "🥐",
    playAs: "black", color: "#F39C12",
    desc: "1...e6 — надёжная структура с контратакой d5.",
    idea: "Чёрные строят надёжную крепость e6-d5 и ждут момента для контратаки c5. Структура прочна, но ценой ограниченного слона c8. Французская — выбор позиционных игроков, любивших её Петросян, Карпов и Корчной.",
    variations: [
      {
        id: "tarrasch", name: "Тарраш", eco: "C05",
        moves: [
          {san:"e4",color:"w",note:"Пешка занимает центр — открытая игра начинается. Она контролирует поля d5 и f5."},
          {san:"e6",color:"b",note:"⭐ Французская защита! Чёрные готовят d5, чтобы построить крепость в центре. Пока слон c8 будет заперт, но позиция очень прочная."},
          {san:"d4",color:"w",note:"Белые строят мощный центр из двух пешек d4 и e4. Они занимают много пространства в середине доски."},
          {san:"d5",color:"b",note:"Чёрные атакуют центр белых пешкой d5! Пешки столкнулись в центре. Начинается борьба за центральные поля."},
          {san:"Nd2",color:"w",note:"⭐ Тарраш! Конь идёт на d2, а не c3. Зачем? Чтобы не закрывать слона c1. Белые сохраняют гибкость и не создают слабостей."},
          {san:"Nf6",color:"b",note:"Конь выходит на f6, атакует пешку e4 и помогает контролировать центр."},
          {san:"e5",color:"w",note:"Белые закрывают центр и захватывают пространство. Конь f6 вынужден отступить — он атакован пешкой e5."},
          {san:"Nfd7",color:"b",note:"Конь отступает с f6 на d7. Он немного пассивен, но скоро получит активную роль в подрыве центра через c5."},
          {san:"Bd3",color:"w",note:"Слон занимает d3, направляет взгляд на пешку h7 и поддерживает центральную пешку e5."},
          {san:"c5",color:"b",note:"⭐ Подрыв центра! Пешка атакует основу белого центра d4. Это главное оружие чёрных во французской защите."},
          {san:"c3",color:"w",note:"Белые укрепляют центр, защищая пешку d4 от удара c5. Позиция белых крепкая."},
          {san:"Nc6",color:"b",note:"Конь занимает c6, усиливая давление на пешку d4. Ещё одна фигура помогает атаковать центр."},
          {san:"Ne2",color:"w",note:"Конь переходит с d2 на e2, готовясь к манёвру на f4 или g3 для активных действий."},
          {san:"cxd4",color:"b",note:"Чёрные берут пешку d4, разрушая центр белых. Начинается острая открытая игра!"},
          {san:"cxd4",color:"w",note:"Белые берут назад пешку d4. Центр белых остался, но структура изменилась."},
          {san:"f6",color:"b",note:"⭐ Чёрные атакуют пешку e5! Ход f6 — важный подрыв, позволяющий чёрным открыть игру. Пешка e5 или отступит, или будет взята — и позиция вскроется."},
          {san:"exf6",color:"w",note:"Белые берут на f6. Пешка e5 берёт f6, продвигаясь вперёд. Теперь у белых пешка на f6 — но чёрный конь немедленно её возьмёт обратно."},
          {san:"Nxf6",color:"b",note:"Конь d7 берёт пешку f6 — активный конь в центре! Теперь у чёрных хороший конь, линия e открыта, и позиция стала более динамичной."},
          {san:"O-O",color:"w",note:"Рокировка — белые прячут короля! После всех разменов в центре позиция упростилась, и белые готовы к продолжению игры с надёжным королём."},
        ],
        quiz: [
          {q:"Идея Тарраша (Nd2)?", opts:["Ошибка","⭐ Не блокировать слона c1","Защита","Атака"], ans:1, exp:"Nd2 вместо Nc3 не блокирует слона c1, сохраняя гибкость."},
          {q:"Ответ на e5 в Тарраше?", opts:["Просто ждать","⭐ c5 — подрыв пешечного центра","f6","Nc6"], ans:1, exp:"c5 атакует базу центра белых d4, создавая контригру."},
          {q:"Слабость французской структуры?", opts:["Нет","⭐ Слон c8 ограничен пешкой e6","Ферзь","Ладья"], ans:1, exp:"Слон c8 ограничен собственной пешкой e6 — это главная проблема французской."},
        ]
      },
      {
        id: "winawer", name: "Атака Винавера", eco: "C18",
        moves: [
          {san:"e4",color:"w",note:"Пешка в центр — открытый дебют начинается."},
          {san:"e6",color:"b",note:"Французская! Готовим d5 и прочную центральную структуру."},
          {san:"d4",color:"w",note:"Белые строят мощный центр d4-e4 из двух пешек."},
          {san:"d5",color:"b",note:"Чёрные атакуют белый центр пешкой d5. Встреча двух армий в центре!"},
          {san:"Nc3",color:"w",note:"Конь защищает пешку e4 и занимает важное центральное поле."},
          {san:"Bb4",color:"b",note:"⭐ Атака Винавера! Слон пришпиливает коня c3 — тот не может ходить, пока слон следит за ним. Угроза: взять на c3 и создать белым сдвоенные пешки."},
          {san:"e5",color:"w",note:"Белые закрывают центр и захватывают пространство на королевском фланге. Позиция становится очень острой и напряжённой."},
          {san:"c5",color:"b",note:"Чёрные немедленно атакуют основу белого центра d4! Пешка c5 создаёт давление. Нужно разрушить центр белых."},
          {san:"a3",color:"w",note:"Белые прогоняют слона b4. Слон должен уйти или взять коня c3."},
          {san:"Bxc3",color:"b",note:"⭐ Слон берёт коня! Теперь у белых будут сдвоенные пешки c2 и c3. Это стратегическая слабость, которую чёрные будут использовать."},
          {san:"bxc3",color:"w",note:"Пешка берёт слона. Сдвоенные пешки c2 и c3 — слабость белых. Но взамен у них больше пространства после e5."},
          {san:"Qc7",color:"b",note:"Ферзь занимает c7, атакуя пешку e5 и готовя развитие фигур. Активная позиция ферзя!"},
          {san:"Nf3",color:"w",note:"Конь развивается и защищает пешку e5. Белые завершают развитие лёгких фигур."},
          {san:"Ne7",color:"b",note:"Конь занимает e7, готовясь к рокировке и поддерживая контригру в центре."},
          {san:"a4",color:"w",note:"Белые начинают игру на ферзевом фланге, создавая давление и пространство там."},
          {san:"Bd7",color:"b",note:"Слон развивается на d7, освобождая c8 и готовя выход коня b8 на a6 или c6. Чёрные координируют свои фигуры для атаки на сдвоенные пешки белых c2-c3."},
          {san:"Bb5",color:"w",note:"⭐ Слон выходит на b5, нападая на коня e7 и угрожая создать дополнительное давление. Белые активизируют все фигуры для атаки на позицию чёрного короля."},
          {san:"a6",color:"b",note:"Пешка прогоняет белого слона с b5. Чёрные не дают белым установить слона на активной позиции и выигрывают пространство на ферзевом фланге."},
          {san:"Bxd7",color:"w",note:"Слон берёт слона d7. После размена упрощается позиция. Белые избавляются от активного чёрного слона и сохраняют инициативу на ферзевом фланге."},
        ],
        quiz: [
          {q:"Цель Bb4 в Винавере?", opts:["Развитие","⭐ Связка Nc3, сдвоить пешки белых","Защита","Ошибка"], ans:1, exp:"Bb4 связывает коня c3 и угрожает сдвоить пешки белых после Bxc3."},
          {q:"После Bxc3 bxc3 у белых?", opts:["Преимущество","⭐ Сдвоенные пешки, но пространство","Ничего","Мат"], ans:1, exp:"Сдвоенные пешки c3 — слабость, но пространство e5 — компенсация."},
          {q:"Характер Винавера?", opts:["Тихий","⭐ Острый, обоюдный риск","Эндшпиль","Позиционный"], ans:1, exp:"Один из самых острых вариантов французской — обе стороны атакуют."},
        ]
      },
    ]
  },
  {
    id: "nimzo", name: "Защита Нимцовича", emoji: "♝",
    playAs: "black", color: "#2980B9",
    desc: "3...Bb4 — слон берёт коня, стратегическая битва за центр.",
    idea: "Чёрные пришпиливают коня c3 слоном b4, угрожая сдвоить пешки белых после Bxc3. Это чисто стратегический дебют без прямых атак — борьба за слабые поля. Нимцович изобрёл его как часть «гиперсовременной» революции в шахматах 1920-х годов.",
    variations: [
      {
        id: "rubinstein", name: "Система Рубинштейна", eco: "E40",
        moves: [
          {san:"d4",color:"w",note:"Пешка захватывает центр — начало ферзевых дебютов."},
          {san:"Nf6",color:"b",note:"Конь выходит на f6, атакует центр и готовит развитие."},
          {san:"c4",color:"w",note:"Белые строят сильный центр двумя пешками."},
          {san:"e6",color:"b",note:"Чёрные строят структуру e6-d5. Пешка e6 откроет диагональ для слона и поддержит d5."},
          {san:"Nc3",color:"w",note:"Конь занимает c3 и защищает пешку d4 от будущих атак."},
          {san:"Bb4",color:"b",note:"⭐ Нимцович! Слон пришпиливает коня c3. Конь теперь не может свободно ходить, и угроза Bxc3 создаёт серьёзные проблемы для белых."},
          {san:"e3",color:"w",note:"⭐ Система Рубинштейна! Пешка e3 надёжно защищает d4 и не ослабляет позицию. Самый популярный и надёжный ответ на Нимцовича."},
          {san:"O-O",color:"b",note:"Рокировка — чёрный король прячется. Слон b4 остаётся давить на коня c3."},
          {san:"Bd3",color:"w",note:"Слон занимает d3, направляя взгляд на королевский фланг. Он будет участвовать в будущей атаке."},
          {san:"d5",color:"b",note:"Чёрные занимают центр пешкой d5, борясь за пространство. Теперь у чёрных прочная центральная структура."},
          {san:"Nf3",color:"w",note:"Конь занимает f3 — центральное поле. Теперь оба коня белых готовы к игре."},
          {san:"c5",color:"b",note:"⭐ Подрыв центра! Пешка c5 атакует основу белого центра d4. Если белые разменяются, чёрные получат активную игру."},
          {san:"O-O",color:"w",note:"Рокировка — белые прячут короля и готовятся к активной игре."},
          {san:"Nc6",color:"b",note:"Конь занимает c6, поддерживая центральное давление на пешку d4."},
          {san:"a3",color:"w",note:"Белые прогоняют слона b4. Теперь слон должен отступить или взять на c3."},
          {san:"Bxc3",color:"b",note:"⭐ Слон берёт коня c3! Стратегическое решение — разрушить пешечную структуру белых."},
          {san:"bxc3",color:"w",note:"Пешка берёт слона. У белых сдвоенные пешки c2 и c3 — слабость! Но взамен пара слонов и пространство."},
          {san:"Qc7",color:"b",note:"Ферзь выходит на c7, давя на e5 и c3. Он занимает активную позицию и готовит план с Ne4, атакуя слабые пешки белых. Чёрные начинают использовать сдвоенные пешки."},
          {san:"Qc2",color:"w",note:"Ферзь занимает c2, укрепляя пешки c3 и предотвращая Ne4. Белые контролируют центр ферзём и готовятся к развитию оставшихся фигур."},
        ],
        quiz: [
          {q:"Идея Bb4 в нимцовиче?", opts:["Развитие","⭐ Давление на c3, сдвоить пешки","Защита","Атака e4"], ans:1, exp:"Bb4 связывает коня c3, угрожая сдвоить пешки после Bxc3 bxc3."},
          {q:"e3 Рубинштейна — плюс?", opts:["Нет","⭐ Надёжно, не ослабляет d4","Острота","Атака"], ans:1, exp:"e3 — самый надёжный ответ, не создаёт слабостей в центре."},
          {q:"После Bxc3 bxc3 план чёрных?", opts:["Ждать","⭐ Подрывы c5 и e5","Атака f5","Размен"], ans:1, exp:"Чёрные атакуют слабые сдвоенные пешки ударами c5 и e5."},
        ]
      },
      {
        id: "classical_qc2", name: "Классическая 4.Qc2", eco: "E38",
        moves: [
          {san:"d4",color:"w",note:"Пешка захватывает центр — начало ферзевых дебютов."},
          {san:"Nf6",color:"b",note:"Конь на f6 — лучшее место для развития в начале партии."},
          {san:"c4",color:"w",note:"Белые строят центр двумя пешками."},
          {san:"e6",color:"b",note:"Структура e6 готовит d5 и поддерживает развитие слона."},
          {san:"Nc3",color:"w",note:"Конь защищает пешку d4 и занимает центральное поле."},
          {san:"Bb4",color:"b",note:"Нимцович! Слон пришпиливает коня c3, угрожая создать белым сдвоенные пешки после Bxc3."},
          {san:"Qc2",color:"w",note:"⭐ Классический ответ 4.Qc2! Если теперь Bxc3, белые побьют ферзём — никаких сдвоенных пешек. Белые хитро защищают коня c3."},
          {san:"O-O",color:"b",note:"Рокировка — чёрные прячут короля. Слон b4 продолжает давить на коня c3."},
          {san:"a3",color:"w",note:"Белые прогоняют слона b4. Теперь слон должен уйти или взять на c3."},
          {san:"Bxc3",color:"b",note:"⭐ Слон берёт коня! Хотя ферзь возьмёт назад без сдвоенных пешек, чёрные получают пару слонов и разрушают координацию белых."},
          {san:"Qxc3",color:"w",note:"Ферзь берёт на c3 — никаких сдвоенных пешек! Ферзь активен и давит на позицию чёрных."},
          {san:"d5",color:"b",note:"Чёрные занимают центр пешкой d5. Прочная позиция в центре доски."},
          {san:"Nf3",color:"w",note:"Конь завершает развитие и контролирует центральные поля."},
          {san:"dxc4",color:"b",note:"Чёрные берут пешку c4. Теперь у них лишняя пешка, которую надо защитить."},
          {san:"Qxc4",color:"w",note:"Ферзь берёт пешку c4 и восстанавливает материальное равенство. Борьба продолжается!"},
          {san:"b6",color:"b",note:"Пешка b6 готовит выход слона на b7 по длинной диагонали. Чёрные планируют активизировать слона c8 и создать давление по диагонали a8-h1."},
          {san:"Bg5",color:"w",note:"Слон выходит на g5 и пришпиливает коня f6 к ферзю! Если конь уйдёт, ферзь потеряется. Белые создают тактическое давление и вынуждают чёрных решать неприятную задачу."},
          {san:"Bb7",color:"b",note:"⭐ Слон встаёт на b7 — отличная длинная диагональ! Он давит по диагонали g2-a8 на всю позицию белых. Чёрные активизировали всех слонов."},
          {san:"Qb3",color:"w",note:"Ферзь выходит на b3, нападая одновременно на слона b7 и на пешку b6. Создаётся двойная угроза — чёрные должны правильно защититься от этого давления."},
        ],
        quiz: [
          {q:"Зачем 4.Qc2?", opts:["Ошибка","⭐ Избежать сдвоенных пешек после Bxc3","Атака","Ферзь"], ans:1, exp:"Qc2 защищает коня c3: если Bxc3, то Qxc3 — нет сдвоенных пешек."},
          {q:"Ответ чёрных на Qc2?", opts:["Нет идеи","⭐ O-O, затем Bxc3 и d5","e5","c5"], ans:1, exp:"Чёрные рокируются, потом разменивают слона и захватывают центр через d5."},
          {q:"Кто популяризировал Нимцовича?", opts:["Алёхин","⭐ Арон Нимцович, новатор теории","Капабланка","Ботвинник"], ans:1, exp:"Арон Нимцович изобрёл этот дебют как часть гиперсовременной концепции."},
        ]
      },
    ]
  },
  {
    id: "chigorin", name: "Защита Чигорина", emoji: "♞",
    playAs: "black", color: "#E74C3C",
    desc: "1...Nc6 — конь вместо пешки, идеи Михаила Чигорина.",
    idea: "Вместо стандартного d5 чёрные выводят коня c6, создавая нестандартную динамичную игру. Конь давит на d4 и готовит e5, но ограничивает продвижение c5. Михаил Чигорин, предтеча динамических шахмат, разработал этот дебют в конце XIX века.",
    variations: [
      {
        id: "main_bg4", name: "Основной (3.Nf3 Bg4)", eco: "D07",
        moves: [
          {san:"d4",color:"w",note:"Пешка в центр — начало ферзевого дебюта."},
          {san:"d5",color:"b",note:"Чёрные отвечают d5 — симметричная борьба за центр."},
          {san:"c4",color:"w",note:"Ферзевый гамбит! Белая пешка нападает на d5."},
          {san:"Nc6",color:"b",note:"⭐ Чигорин! Конь вместо пешки — необычный ход. Конь нападает на пешку d4 и создаёт нестандартную динамичную позицию."},
          {san:"Nf3",color:"w",note:"Конь занимает f3, защищает d4 и давит на d5. Стандартное хорошее развитие."},
          {san:"Bg4",color:"b",note:"⭐ Слон выходит на g4 и связывает коня f3! Связанный конь не может свободно ходить. Чёрные создают стратегическое давление на центр белых."},
          {san:"e3",color:"w",note:"Пешка e3 укрепляет центр и открывает диагональ для слона f1."},
          {san:"e6",color:"b",note:"Структура e6 укрепляет пешку d5. Чёрные строят надёжную позицию."},
          {san:"Nc3",color:"w",note:"Конь занимает c3, поддерживая d4 и усиливая центральный контроль."},
          {san:"Nf6",color:"b",note:"Конь выходит на f6, добавляя защиту пешке d5 и помогая контролировать центр."},
          {san:"Bd3",color:"w",note:"Слон занимает d3, направляет взгляд на королевский фланг и поддерживает центр."},
          {san:"dxc4",color:"b",note:"⭐ Чёрные берут пешку c4! Теперь у них лишняя пешка. Белые захотят её вернуть — начинается тактическая борьба."},
          {san:"Bxc4",color:"w",note:"Слон берёт пешку c4, восстанавливает материал и занимает активную позицию по диагонали."},
          {san:"Bd6",color:"b",note:"Слон выходит на d6 — активная позиция. Он давит на центр и поддерживает развитие. Чёрные готовятся к рокировке и активной игре в центре."},
          {san:"O-O",color:"w",note:"Рокировка — белые прячут короля! После нескольких ходов развития король теперь в безопасности, а ладья f1 готова выйти в игру по центральным линиям."},
          {san:"O-O",color:"b",note:"Рокировка — чёрные прячут своего короля. Теперь обе стороны рокированы и начинается основная позиционная борьба. Слон g4 продолжает давить на коня f3."},
          {san:"h3",color:"w",note:"⭐ Белые прогоняют слона g4! Пешка h3 говорит слону: уходи или возьми коня. Это важный момент — без этого хода слон будет постоянно угрожать связать Nf3."},
          {san:"Bh5",color:"b",note:"Слон отступает на h5, сохраняя связку коня f3. Он не уходит и продолжает создавать давление. Теперь белые должны решить: разменять слонов g3 или терпеть связку?"},
          {san:"e4",color:"w",note:"⭐ Белые вскрывают центр ходом e4! Пешка атакует структуру чёрных. После e3-e4 позиция оживает и начинается динамичная борьба за центральные поля."},
        ],
        quiz: [
          {q:"Идея 2...Nc6 Чигорина?", opts:["Ошибка","⭐ Конь давит на d4, активная игра","Защита","Ожидание"], ans:1, exp:"Nc6 атакует пешку d4 нестандартным путём, создавая тактическую игру."},
          {q:"Bg4 — зачем?", opts:["Развитие","⭐ Связка Nf3, ограничение белых","Атака","Защита"], ans:1, exp:"Bg4 связывает коня f3, снижая давление на центр чёрных."},
          {q:"Минус защиты Чигорина?", opts:["Нет","⭐ Конь c6 блокирует пешку c7","Слон","Ладья"], ans:1, exp:"Конь на c6 мешает пешечному подрыву c5 и c7 — структурный недостаток."},
        ]
      },
      {
        id: "sharp_qxd5", name: "Острый (3.cxd5 Qxd5)", eco: "D07",
        moves: [
          {san:"d4",color:"w",note:"Пешка захватывает центр — начало ферзевого дебюта."},
          {san:"d5",color:"b",note:"Чёрные тоже занимают центр — симметричная борьба."},
          {san:"c4",color:"w",note:"Ферзевый гамбит — белая пешка нападает на d5."},
          {san:"Nc6",color:"b",note:"⭐ Чигорин снова! Конь атакует d4 с необычной позиции. Нестандартная и творческая игра вместо скучного d5."},
          {san:"cxd5",color:"w",note:"Белые берут пешку d5, открывая линию c. Теперь чёрные возьмут назад ферзём."},
          {san:"Qxd5",color:"b",note:"⭐ Ферзь берёт пешку d5! Ранний выход ферзя — смелое решение. Ферзь очень активен, но может быть атакован конём с c3. Острая игра!"},
          {san:"e3",color:"w",note:"Белые развиваются спокойно. Скоро конь c3 выйдет и атакует ферзя d5."},
          {san:"e5",color:"b",note:"Пешка захватывает центр и укрепляет позицию ферзя на d5. Чёрные не дают белым занять центр."},
          {san:"Nc3",color:"w",note:"Конь атакует ферзя d5! Ферзь должен уйти. Белые выигрывают время на развитие."},
          {san:"Bb4",color:"b",note:"⭐ Слон пришпиливает коня c3! Теперь конь не может ходить. Чёрные создают встречное давление."},
          {san:"Bd2",color:"w",note:"Слон защищает коня c3, разрывая связку. Белые хотят сохранить коня для атаки."},
          {san:"Bxc3",color:"b",note:"⭐ Слон берёт коня c3, создавая белым сдвоенные пешки. Стратегическое улучшение структуры чёрных."},
          {san:"bxc3",color:"w",note:"Пешка берёт слона. У белых сдвоенные пешки c2 и c3 — слабость в структуре, которую чёрные будут использовать."},
          {san:"Qe6",color:"b",note:"Ферзь перемещается с d5 на e6, уходя от возможных атак и занимая более безопасную позицию. Ферзь продолжает контролировать центральные поля."},
          {san:"Nf3",color:"w",note:"Конь наконец развивается на f3 — лучшее место! Он атакует пешку e5 и контролирует центральные поля. Белые завершают развитие лёгких фигур."},
          {san:"Nf6",color:"b",note:"Конь выходит на f6 с поля g8, защищая пешку e5 и готовя рокировку. Оба чёрных коня теперь активно участвуют в защите центра."},
          {san:"Be2",color:"w",note:"Слон занимает e2, освобождая путь для рокировки. Белые методично завершают развитие, готовясь к рокировке и активной игре в центре."},
          {san:"O-O",color:"b",note:"⭐ Рокировка — чёрный король в безопасности! Теперь ладья h8 готова выйти в игру. Чёрные завершили развитие фигур и готовы к позиционной борьбе."},
          {san:"O-O",color:"w",note:"Рокировка — белые также прячут короля. Теперь обе стороны полностью развиты и рокированы. Начинается основная борьба за сдвоенные пешки c2-c3 и центральные поля."},
        ],
        quiz: [
          {q:"3...Qxd5 — риск?", opts:["Нет","⭐ Ферзь выходит рано — могут атаковать","Ничего","Слабость"], ans:1, exp:"Ферзь на d5 может быть атакован темповыми ходами Nc3, потеря времени."},
          {q:"e5 после Qxd5 — зачем?", opts:["Ошибка","⭐ Захватить центр, укрепить позицию","Защита","Рокировка"], ans:1, exp:"e5 захватывает пространство и укрепляет позицию ферзя на d5."},
          {q:"Чигорин — кто?", opts:["Советский","⭐ Русский шахматист XIX века, новатор","Польский","Австрийский"], ans:1, exp:"Михаил Чигорин — выдающийся русский шахматист конца XIX века, создатель романтических систем."},
        ]
      },
    ]
  },
];

// ═══════════════ ХРАНЕНИЕ ПРОГРЕССА ═══════════════

const STORAGE_KEY = "chess_v1";
function loadProg() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}"); } catch { return {}; }
}
function saveProg(p) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(p)); } catch {}
}
function getVP(prog, oid, vid) {
  return prog?.[oid]?.[vid] || { l: false, p: false, q: null };
}
function setVP(prog, oid, vid, upd) {
  const n = { ...prog, [oid]: { ...(prog[oid] || {}), [vid]: { ...getVP(prog, oid, vid), ...upd } } };
  saveProg(n);
  return n;
}

// ═══════════════ ЗВУКИ ═══════════════

const _ac = { c: null };
function getAC() {
  if (!_ac.c) try { _ac.c = new (window.AudioContext || window.webkitAudioContext)(); } catch {}
  return _ac.c;
}

function playSound(type) {
  const ctx = getAC();
  if (!ctx) return;
  try {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination);
    const t = ctx.currentTime;
    if (type === "move") {
      o.type = "triangle";
      o.frequency.setValueAtTime(880, t);
      o.frequency.exponentialRampToValueAtTime(440, t + 0.08);
      g.gain.setValueAtTime(0.2, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      o.start(t); o.stop(t + 0.2);
    } else if (type === "capture") {
      o.type = "sawtooth";
      o.frequency.setValueAtTime(550, t);
      o.frequency.exponentialRampToValueAtTime(180, t + 0.15);
      g.gain.setValueAtTime(0.3, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      o.start(t); o.stop(t + 0.25);
    } else if (type === "wrong") {
      o.type = "sine";
      o.frequency.setValueAtTime(280, t);
      g.gain.setValueAtTime(0.15, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      o.start(t); o.stop(t + 0.3);
    } else if (type === "correct") {
      o.type = "sine";
      o.frequency.setValueAtTime(660, t);
      o.frequency.setValueAtTime(880, t + 0.1);
      g.gain.setValueAtTime(0.15, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      o.start(t); o.stop(t + 0.3);
    }
  } catch {}
}

// ═══════════════ ТЕМЫ ═══════════════

const THEMES = {
  dark: {
    bg: "#0f0e13",
    card: "#1a1825",
    card2: "#221f30",
    border: "#2e2a3e",
    text: "#e8e6f0",
    sub: "#a09ab8",
    accent: "#7c6fcd",
    accentHover: "#9b8fe0",
    btn: "#2e2a3e",
    btnHover: "#3d3857",
    correct: "#27ae60",
    wrong: "#e74c3c",
    tag: "#2e2a3e",
  },
  light: {
    bg: "#f0efe8",
    card: "#ffffff",
    card2: "#f5f4ee",
    border: "#ddd9cc",
    text: "#1a1825",
    sub: "#5a5570",
    accent: "#5a4fad",
    accentHover: "#7c6fcd",
    btn: "#e8e6df",
    btnHover: "#d8d5cc",
    correct: "#27ae60",
    wrong: "#e74c3c",
    tag: "#e8e6df",
  },
};

// ═══════════════ LearnMode ═══════════════

function LearnMode({ opening, variation, positions, onComplete, theme: T }) {
  const [step, setStep] = useState(0);
  const [animating, setAnimating] = useState(null);
  const [landingAt, setLandingAt] = useState(null);
  const animTimerRef = useRef(null);

  const total = positions.length - 1;
  const pct = total > 0 ? Math.round((step / total) * 100) : 100;
  const pos = positions[step];
  const move = step > 0 ? variation.moves[step - 1] : null;
  const flipped = opening.playAs === "black";

  // Animate a single forward step; for jumps use setStep directly
  function doMove(nextStep) {
    if (nextStep < 0 || nextStep > total) return;
    // Cancel in-flight animation immediately
    if (animTimerRef.current) { clearTimeout(animTimerRef.current); animTimerRef.current = null; setAnimating(null); }
    // Only animate single forward steps
    if (nextStep === step + 1) {
      const npos = positions[nextStep];
      const ppos = positions[nextStep - 1];
      if (npos?.mf && npos?.mt && ppos) {
        const piece = ppos.board[npos.mf[0]][npos.mf[1]];
        if (piece) {
          setAnimating({ piece, fromRow: npos.mf[0], fromCol: npos.mf[1], toRow: npos.mt[0], toCol: npos.mt[1] });
          animTimerRef.current = setTimeout(() => {
            setAnimating(null);
            setStep(nextStep);
            setLandingAt(`${npos.mt[0]},${npos.mt[1]}`);
            setTimeout(() => setLandingAt(null), 200);
            animTimerRef.current = null;
          }, 160);
          return;
        }
      }
    }
    setStep(nextStep);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Прогресс */}
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ flex: 1, height: 6, background: T.border, borderRadius: 3, overflow: "hidden" }}>
          <div style={{ width: pct + "%", height: "100%", background: T.accent, borderRadius: 3, transition: "width .3s" }} />
        </div>
        <span style={{ color: T.sub, fontSize: 13 }}>{step}/{total}</span>
      </div>

      {/* Доска */}
      <div className="board-center">
        <Board
          board={pos.board}
          flipped={flipped}
          lastMoved={pos}
          highlights={{}}
          onSquare={null}
          dotHints={[]}
          animating={animating}
          landingAt={landingAt}
        />
      </div>

      {/* Текущий ход */}
      <div style={{ background: T.card2, borderRadius: 10, padding: "12px 16px", minHeight: 56 }}>
        {move ? (
          <>
            <span style={{ fontWeight: 700, color: T.accent, marginRight: 8, fontSize: 16 }}>
              {step}. {move.color === "w" ? "⬜" : "⬛"} {move.san}
            </span>
            <span style={{ color: T.text, fontSize: 15 }}>{move.note}</span>
          </>
        ) : (
          <span style={{ color: T.sub, fontSize: 14 }}>Начальная позиция</span>
        )}
      </div>

      {/* Кнопки навигации */}
      <div className="nav-btns">
        {[
          { label: "⏮", action: () => { if (animTimerRef.current) { clearTimeout(animTimerRef.current); animTimerRef.current = null; setAnimating(null); } setStep(0); }, disabled: step === 0 },
          { label: "◀", action: () => { if (animTimerRef.current) { clearTimeout(animTimerRef.current); animTimerRef.current = null; setAnimating(null); } setStep(s => Math.max(0, s - 1)); }, disabled: step === 0 },
          { label: "▶", action: () => doMove(Math.min(total, step + 1)), disabled: step === total },
          { label: "⏭", action: () => { if (animTimerRef.current) { clearTimeout(animTimerRef.current); animTimerRef.current = null; setAnimating(null); } setStep(total); }, disabled: step === total },
        ].map(({ label, action, disabled }) => (
          <button key={label} onClick={action} disabled={disabled} style={{
            width: 48, height: 40, borderRadius: 8, border: "none",
            background: disabled ? T.border : T.btn,
            color: disabled ? T.sub : T.text,
            cursor: disabled ? "default" : "pointer", fontSize: 16,
            transition: "background .15s",
          }}>{label}</button>
        ))}
      </div>

      {/* Список ходов */}
      <div style={{ background: T.card2, borderRadius: 10, padding: "10px 12px", maxHeight: 160, overflowY: "auto" }}>
        <div className="move-list">
          {variation.moves.map((m, i) => (
            <button key={i} onClick={() => { if (animTimerRef.current) { clearTimeout(animTimerRef.current); animTimerRef.current = null; setAnimating(null); } setStep(i + 1); }} style={{
              padding: "3px 8px", borderRadius: 6, border: "none",
              background: step === i + 1 ? T.accent : T.btn,
              color: step === i + 1 ? "#fff" : T.sub,
              cursor: "pointer", fontSize: 13, fontWeight: step === i + 1 ? 700 : 400,
            }}>
              {m.color === "w" ? `${Math.ceil((i+1)/2)}.` : ""}{m.san}
            </button>
          ))}
        </div>
      </div>

      {/* Завершить */}
      {step === total && (
        <button onClick={onComplete} style={{
          padding: "12px 24px", borderRadius: 10, border: "none",
          background: T.correct, color: "#fff", fontSize: 16,
          fontWeight: 700, cursor: "pointer",
        }}>Завершить ✓</button>
      )}
    </div>
  );
}

// ═══════════════ PracticeMode ═══════════════

function PracticeMode({ opening, variation, positions, onComplete, theme: T }) {
  const flipped = opening.playAs === "black";
  const playerColor = opening.playAs === "black" ? "b" : "w";
  const total = positions.length - 1;

  const [step, setStep] = useState(0);
  const [selected, setSelected] = useState(null);
  const [msg, setMsg] = useState("");
  const [hint, setHint] = useState(false);
  const [done, setDone] = useState(false);
  const [autoRunning, setAutoRunning] = useState(false);
  // { san, note, byPlayer } — объяснение последнего хода
  const [lastNote, setLastNote] = useState(null);
  // показывать ли note ожидаемого хода до его совершения
  const [showNote, setShowNote] = useState(false);
  // все доступные ходы выбранной фигуры
  const [availableMoves, setAvailableMoves] = useState([]);
  // анимация скольжения фигуры
  const [animating, setAnimating] = useState(null);
  const [landingAt, setLandingAt] = useState(null);
  const animTimerRef = useRef(null);

  // Запустить анимацию перемещения, затем обновить step и вызвать callback
  function doMove(nextStep, duration, onDone) {
    if (animTimerRef.current) { clearTimeout(animTimerRef.current); animTimerRef.current = null; }
    const npos = positions[nextStep];
    const ppos = positions[nextStep - 1];
    if (npos?.mf && npos?.mt && ppos) {
      const piece = ppos.board[npos.mf[0]][npos.mf[1]];
      if (piece) {
        setAnimating({ piece, fromRow: npos.mf[0], fromCol: npos.mf[1], toRow: npos.mt[0], toCol: npos.mt[1] });
        animTimerRef.current = setTimeout(() => {
          setAnimating(null);
          setStep(nextStep);
          setLandingAt(`${npos.mt[0]},${npos.mt[1]}`);
          setTimeout(() => setLandingAt(null), 200);
          animTimerRef.current = null;
          if (onDone) onDone(nextStep);
        }, duration);
        return;
      }
    }
    setStep(nextStep);
    if (onDone) onDone(nextStep);
  }

  function pieceName(piece) {
    if (!piece) return "Фигура";
    return { p: "Пешка", r: "Ладья", n: "Конь", b: "Слон", q: "Ферзь", k: "Король" }[piece[1]] || "Фигура";
  }

  const pos = positions[step];

  // Чей ход сейчас
  const currentColor = step < total ? variation.moves[step].color : null;
  const isPlayerTurn = currentColor === playerColor;

  // Автоход соперника
  useEffect(() => {
    if (done || isPlayerTurn || step >= total) return;
    setAutoRunning(true);
    const mv = variation.moves[step];
    const nextStep = step + 1;
    const id = setTimeout(() => {
      setLastNote({ san: mv?.san || "", note: mv?.note || "", byPlayer: false });
      playSound("move");
      doMove(nextStep, 200, () => { setAutoRunning(false); setHint(false); });
    }, 900);
    return () => { clearTimeout(id); if (animTimerRef.current) { clearTimeout(animTimerRef.current); animTimerRef.current = null; setAnimating(null); } };
  }, [step, isPlayerTurn, done, total]);

  function reset() {
    if (animTimerRef.current) { clearTimeout(animTimerRef.current); animTimerRef.current = null; }
    setAnimating(null); setLandingAt(null);
    setStep(0); setSelected(null); setMsg(""); setHint(false);
    setDone(false); setLastNote(null); setShowNote(false); setAvailableMoves([]);
  }

  function handleSquare(r, c) {
    if (!isPlayerTurn || done || autoRunning || animTimerRef.current) return;
    setHint(false); // любой клик по доске сбрасывает подсказку
    const piece = pos.board[r][c];

    if (selected) {
      const next = positions[step + 1];
      const mf = next?.mf, mt = next?.mt;

      if (mf && mt &&
          selected[0] === mf[0] && selected[1] === mf[1] &&
          r === mt[0] && c === mt[1]) {
        // ✅ Верный ход по теории
        const wasCapture = positions[step].board[r][c] !== "";
        playSound(wasCapture ? "capture" : "move");
        const mv = variation.moves[step];
        setLastNote({ san: mv?.san || "", note: mv?.note || "", byPlayer: true });
        setShowNote(false);
        setSelected(null); setHint(false); setMsg(""); setAvailableMoves([]);
        const nextStep = step + 1;
        doMove(nextStep, 160, (ns) => { if (ns >= total) setDone(true); });
      } else if (piece && piece[0] === playerColor) {
        // Выбрали другую свою фигуру — обновляем доступные ходы
        const moves = getLegalMoves(pos.board, r, c, playerColor);
        setSelected([r, c]); setAvailableMoves(moves); setMsg("");
      } else if (availableMoves.some(([mr, mc]) => mr === r && mc === c)) {
        // ⚠️ Ход по правилам, но не по теории дебюта
        playSound("wrong");
        setMsg("Ход возможен по правилам, но не по теории дебюта! Нажми «💡 Подсказка» чтобы увидеть правильный ход.");
        setSelected(null); setAvailableMoves([]);
      } else {
        // ❌ Ход невозможен
        playSound("wrong");
        setMsg("Неверно! Попробуй ещё раз.");
        setSelected(null); setAvailableMoves([]);
      }
    } else {
      if (piece && piece[0] === playerColor) {
        const moves = getLegalMoves(pos.board, r, c, playerColor);
        setSelected([r, c]); setAvailableMoves(moves); setMsg("");
      }
    }
  }

  function showHint() {
    if (!isPlayerTurn || done) return;
    setHint(true);
  }

  // Подсветка: оранжевый на правильной фигуре — только при hint===true
  const highlights = {};
  if (selected) highlights[`${selected[0]},${selected[1]}`] = "selected";
  if (hint && step + 1 <= total) {
    const next = positions[step + 1];
    if (next?.mf) highlights[`${next.mf[0]},${next.mf[1]}`] = "hint";
  }

  // Точки на целевую клетку — только при hint===true И правильная фигура выбрана
  const dotHints = (() => {
    if (!isPlayerTurn || done || !hint) return [];
    const next = positions[step + 1];
    if (!next?.mf || !next?.mt) return [];
    if (!selected) return [];
    const [sr, sc] = selected;
    const [mfr, mfc] = next.mf;
    if (sr === mfr && sc === mfc) {
      // Правильная фигура выбрана — показываем куда идти
      return [next.mt];
    }
    return [];
  })();

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {/* Прогресс */}
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ flex: 1, height: 6, background: T.border, borderRadius: 3, overflow: "hidden" }}>
          <div style={{ width: (step / total * 100) + "%", height: "100%", background: T.accent, borderRadius: 3, transition: "width .3s" }} />
        </div>
        <span style={{ color: T.sub, fontSize: 13 }}>{step}/{total}</span>
      </div>

      {/* Статус */}
      <div style={{
        background: T.card2, borderRadius: 8, padding: "10px 14px",
        fontSize: 14, minHeight: 44,
      }}>
        {done ? (
          /* Вариант завершён */
          <span style={{ color: T.correct, fontWeight: 700 }}>🎉 Отлично! Вариант пройден!</span>
        ) : msg ? (
          /* Сообщение об ошибке */
          <span style={{ color: T.wrong }}>{msg}</span>
        ) : lastNote?.byPlayer ? (
          /* Игрок только что сделал правильный ход */
          <div>
            <div style={{ color: opening.color, fontWeight: 700, fontSize: 15 }}>
              ✅ {lastNote.san}
            </div>
            {lastNote.note && (
              <div style={{ color: T.text, fontSize: 13, marginTop: 4, lineHeight: 1.5 }}>
                {lastNote.note}
              </div>
            )}
          </div>
        ) : !isPlayerTurn ? (
          /* Ход соперника — блок пустой */
          null
        ) : showNote ? (
          /* Объяснение теоретического хода (кнопка «📖 Объяснение») */
          <div>
            <div style={{ color: opening.color, fontWeight: 700, fontSize: 13, marginBottom: 3 }}>
              📖 {variation.moves[step]?.san}
            </div>
            <div style={{ color: T.text, fontSize: 13, lineHeight: 1.5 }}>
              {variation.moves[step]?.note || "Нет примечания."}
            </div>
          </div>
        ) : hint ? (
          /* Подсказка — только после нажатия кнопки «💡 Подсказка» */
          <span style={{ color: T.sub }}>
            {(() => {
              const next = positions[step + 1];
              if (next?.mf) {
                const piece = pos.board[next.mf[0]][next.mf[1]];
                return `💡 ${pieceName(piece)} должна сделать ход`;
              }
              return "💡 Ваш ход";
            })()}
          </span>
        ) : null /* Пусто — ждём хода игрока без подсказок */}
      </div>

      {/* Доска */}
      <div className="board-center">
        <Board
          board={pos.board}
          flipped={flipped}
          highlights={highlights}
          onSquare={handleSquare}
          lastMoved={pos}
          dotHints={dotHints}
          legalMoves={availableMoves}
          animating={animating}
          landingAt={landingAt}
        />
      </div>

      {/* Кнопки */}
      <div className="practice-btns">
        <button onClick={showHint} disabled={done || !isPlayerTurn} style={{
          flex: 1, padding: "10px 0", borderRadius: 8, border: "none",
          background: T.btn, color: T.text, cursor: "pointer", fontSize: 13,
        }}>💡 Подсказка</button>
        <button
          onClick={() => setShowNote(v => !v)}
          disabled={done || !isPlayerTurn}
          style={{
            flex: 1, padding: "10px 0", borderRadius: 8, border: "none",
            background: showNote ? opening.color + "33" : T.btn,
            color: showNote ? opening.color : T.text,
            cursor: "pointer", fontSize: 13, fontWeight: showNote ? 600 : 400,
          }}
        >📖 Объяснение</button>
        <button onClick={reset} style={{
          flex: 1, padding: "10px 0", borderRadius: 8, border: "none",
          background: T.btn, color: T.text, cursor: "pointer", fontSize: 13,
        }}>🔄 Сначала</button>
      </div>

      {/* Финал */}
      {done && (
        <div className="practice-final-btns">
          <button onClick={reset} style={{
            flex: 1, padding: "12px 0", borderRadius: 10, border: "none",
            background: T.btn, color: T.text, fontSize: 15, cursor: "pointer",
          }}>Повтор</button>
          <button onClick={onComplete} style={{
            flex: 1, padding: "12px 0", borderRadius: 10, border: "none",
            background: T.correct, color: "#fff", fontSize: 15,
            fontWeight: 700, cursor: "pointer",
          }}>Далее →</button>
        </div>
      )}
    </div>
  );
}

// ═══════════════ QuizMode ═══════════════

function QuizMode({ variation, opening, onComplete, theme: T }) {
  const questions = variation.quiz;
  const [qi, setQi] = useState(0);
  const [chosen, setChosen] = useState(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  function reset() {
    setQi(0); setChosen(null); setScore(0); setFinished(false);
  }

  function pick(idx) {
    if (chosen !== null) return;
    const correct = questions[qi].ans === idx;
    if (correct) { playSound("correct"); setScore(s => s + 1); }
    else playSound("wrong");
    setChosen(idx);
  }

  function next() {
    if (qi + 1 >= questions.length) { setFinished(true); }
    else { setQi(q => q + 1); setChosen(null); }
  }

  if (finished) {
    const s = score, total = questions.length;
    const emoji = s === total ? "🏆" : s >= 2 ? "🎓" : "📚";
    return (
      <div className="quiz-finals">
        <div style={{ fontSize: 64 }}>{emoji}</div>
        <div style={{ fontSize: 28, fontWeight: 700, color: T.text }}>{s}/{total}</div>
        <div style={{ color: T.sub, fontSize: 16 }}>
          {s === total ? "Идеально!" : s >= 2 ? "Хорошо, повтори ещё раз" : "Нужно повторить теорию"}
        </div>
        <div className="quiz-final-btns">
          <button onClick={reset} style={{
            padding: "11px 24px", borderRadius: 10, border: "none",
            background: T.btn, color: T.text, fontSize: 15, cursor: "pointer",
          }}>Снова</button>
          <button onClick={onComplete} style={{
            padding: "11px 24px", borderRadius: 10, border: "none",
            background: T.accent, color: "#fff", fontSize: 15,
            fontWeight: 700, cursor: "pointer",
          }}>Завершить ✓</button>
        </div>
      </div>
    );
  }

  const q = questions[qi];
  const LETTERS = ["A","B","C","D"];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {/* Прогресс */}
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ flex: 1, height: 6, background: T.border, borderRadius: 3, overflow: "hidden" }}>
          <div style={{ width: ((qi / questions.length) * 100) + "%", height: "100%", background: T.accent, borderRadius: 3, transition: "width .3s" }} />
        </div>
        <span style={{ color: T.sub, fontSize: 13 }}>{qi + 1}/{questions.length}</span>
      </div>

      {/* Вопрос */}
      <div style={{
        background: T.card2, borderRadius: 12, padding: "18px 16px",
        fontSize: 17, fontWeight: 600, color: T.text, lineHeight: 1.5,
      }}>{q.q}</div>

      {/* Варианты */}
      <div className="quiz-opts">
        {q.opts.map((opt, i) => {
          const isCorrect = i === q.ans;
          const isPicked  = i === chosen;
          let bg = T.btn;
          if (chosen !== null && isCorrect) bg = T.correct;
          else if (isPicked && !isCorrect) bg = T.wrong;
          return (
            <button key={i} onClick={() => pick(i)} style={{
              padding: "12px 16px", borderRadius: 10, border: "none",
              background: bg, color: chosen !== null && (isCorrect || isPicked) ? "#fff" : T.text,
              cursor: chosen !== null ? "default" : "pointer",
              textAlign: "left", fontSize: 15, fontWeight: 500,
              display: "flex", alignItems: "center", gap: 12,
              transition: "background .2s",
            }}>
              <span style={{
                width: 28, height: 28, borderRadius: 6, background: "rgba(255,255,255,0.12)",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontWeight: 700, fontSize: 13, flexShrink: 0,
              }}>{LETTERS[i]}</span>
              {opt}
            </button>
          );
        })}
      </div>

      {/* Объяснение */}
      {chosen !== null && (
        <div style={{
          background: chosen === q.ans ? "rgba(39,174,96,0.12)" : "rgba(231,76,60,0.12)",
          border: `1px solid ${chosen === q.ans ? T.correct : T.wrong}`,
          borderRadius: 10, padding: "12px 16px", color: T.text, fontSize: 14,
        }}>
          {q.exp}
        </div>
      )}

      {chosen !== null && (
        <button onClick={next} style={{
          padding: "12px 0", borderRadius: 10, border: "none",
          background: T.accent, color: "#fff", fontSize: 15,
          fontWeight: 700, cursor: "pointer",
        }}>{qi + 1 >= questions.length ? "Результат" : "Следующий →"}</button>
      )}
    </div>
  );
}

// ═══════════════ OpeningDetail ═══════════════

function OpeningDetail({ opening, progress, onProgress, onBack, theme: T }) {
  const [selVar, setSelVar] = useState(opening.variations[0].id);
  const [tab, setTab] = useState("learn");

  const variation = opening.variations.find(v => v.id === selVar);
  const positions = useMemo(() => buildPositions(variation.moves), [variation]);

  const vp = getVP(progress, opening.id, variation.id);

  function handleComplete(type) {
    const upd = type === "learn" ? { l: true } : type === "practice" ? { p: true } : { q: true };
    onProgress(setVP(progress, opening.id, variation.id, upd));
  }

  const TABS = [
    { id: "learn",    label: "📚 Изучение" },
    { id: "practice", label: "♟ Практика" },
  ];

  return (
    <div className="detail-wrap">
      {/* Шапка — полная ширина */}
      <div className="detail-header">
        <button onClick={onBack} style={{
          background: T.btn, border: "none", borderRadius: 8,
          padding: "8px 12px", color: T.text, cursor: "pointer", fontSize: 15, flexShrink: 0,
        }}>← Назад</button>
        <div>
          <div style={{ fontSize: 22, fontWeight: 700, color: T.text }}>
            {opening.emoji} {opening.name}
          </div>
          <div style={{ color: T.sub, fontSize: 13, marginTop: 2 }}>{opening.desc}</div>
          <div style={{
            display: "inline-block", marginTop: 6, padding: "2px 10px", borderRadius: 12,
            background: opening.color + "22", color: opening.color, fontSize: 12, fontWeight: 600,
          }}>
            За {opening.playAs === "white" ? "белых ⬜" : "чёрных ⬛"}
          </div>
        </div>
      </div>

      {/* Двухколоночный макет на десктопе */}
      <div className="detail-body">

        {/* ── Левая колонка: идея + варианты ── */}
        <div className="detail-sidebar">
          {opening.idea && (
            <div style={{
              background: T.card2, borderRadius: 10, padding: "12px 14px",
              marginBottom: 14, borderLeft: `3px solid ${opening.color}`,
            }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: opening.color, marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.5px" }}>Главная идея</div>
              <div style={{ color: T.text, fontSize: 13, lineHeight: 1.6 }}>{opening.idea}</div>
            </div>
          )}

          <div className="var-list">
            {opening.variations.map(v => {
              const vvp = getVP(progress, opening.id, v.id);
              const stars = [vvp.l, vvp.p, vvp.q].filter(Boolean).length;
              return (
                <button key={v.id} onClick={() => { setSelVar(v.id); setTab("learn"); }} style={{
                  background: selVar === v.id ? T.accent + "22" : T.card2,
                  border: `1.5px solid ${selVar === v.id ? T.accent : T.border}`,
                  borderRadius: 10, padding: "10px 14px",
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                  cursor: "pointer", color: T.text, width: "100%",
                }}>
                  <div style={{ textAlign: "left" }}>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{v.name}</div>
                    <div style={{ color: T.sub, fontSize: 12 }}>{v.eco}</div>
                  </div>
                  <div style={{ fontSize: 16 }}>{"⭐".repeat(stars)}{"☆".repeat(3 - stars)}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Правая колонка: табы + контент ── */}
        <div className="detail-main">
          <div className="detail-tabs">
            {TABS.map(tb => (
              <button key={tb.id} onClick={() => setTab(tb.id)} style={{
                flex: 1, padding: "9px 4px", borderRadius: 8, border: "none",
                background: tab === tb.id ? T.accent : T.btn,
                color: tab === tb.id ? "#fff" : T.sub,
                cursor: "pointer", fontSize: 13, fontWeight: tab === tb.id ? 700 : 400,
              }}>{tb.label}</button>
            ))}
          </div>

          <div key={selVar + tab}>
            {tab === "learn" && (
              <LearnMode
                opening={opening} variation={variation} positions={positions}
                onComplete={() => handleComplete("learn")} theme={T}
              />
            )}
            {tab === "practice" && (
              <PracticeMode
                opening={opening} variation={variation} positions={positions}
                onComplete={() => handleComplete("practice")} theme={T}
              />
            )}
            {/* QuizMode intentionally hidden */}
          </div>
        </div>

      </div>
    </div>
  );
}

// ═══════════════ Home ═══════════════

function Home({ progress, onSelect, theme: T }) {
  const totalVars  = OPENINGS.reduce((s, o) => s + o.variations.length, 0);
  const doneVars   = OPENINGS.reduce((s, o) =>
    s + o.variations.filter(v => {
      const vp = getVP(progress, o.id, v.id);
      return vp.l && vp.p && vp.q;
    }).length, 0);
  const pct = totalVars > 0 ? Math.round((doneVars / totalVars) * 100) : 0;

  return (
    <div style={{ maxWidth: 980, margin: "0 auto", padding: "0 14px 32px" }}>
      {/* Заголовок */}
      <div style={{ padding: "24px 0 18px", textAlign: "center" }}>
        <div style={{ fontSize: 32, fontWeight: 800, color: T.text }}>♟ Шахматные дебюты</div>
        <div style={{ color: T.sub, fontSize: 14, marginTop: 6 }}>
          {doneVars} из {totalVars} вариантов пройдено
        </div>
        <div style={{ margin: "10px auto 0", maxWidth: 300, height: 6, background: T.border, borderRadius: 3, overflow: "hidden" }}>
          <div style={{ width: pct + "%", height: "100%", background: T.accent, borderRadius: 3, transition: "width .4s" }} />
        </div>
      </div>

      {/* Сетка карточек — CSS-класс управляет колонками */}
      <div className="opening-grid">
        {OPENINGS.map(o => {
          const varDone = o.variations.filter(v => {
            const vp = getVP(progress, o.id, v.id);
            return vp.l && vp.p && vp.q;
          }).length;
          const varPct = Math.round((varDone / o.variations.length) * 100);
          return (
            <button key={o.id} onClick={() => onSelect(o)} className="opening-card">
              <div style={{ fontSize: 36 }}>{o.emoji}</div>
              <div style={{ fontWeight: 700, fontSize: 13, color: T.text, lineHeight: 1.3 }}>{o.name}</div>
              <div style={{
                padding: "2px 7px", borderRadius: 8,
                background: o.color + "22", color: o.color, fontSize: 11, fontWeight: 600,
              }}>
                {o.playAs === "white" ? "♔ Белые" : "♚ Чёрные"}
              </div>
              <div className="opening-card__progress">
                <div className="opening-card__bar-track">
                  <div style={{ width: varPct + "%", height: "100%", background: o.color, borderRadius: 2, transition: "width .4s" }} />
                </div>
                <div style={{ color: T.sub, fontSize: 11, marginTop: 3 }}>
                  {varDone}/{o.variations.length} вар.
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ═══════════════ CSS ═══════════════

const APP_CSS = `
  /* ── Утилиты ── */
  *, *::before, *::after { box-sizing: border-box; -webkit-font-smoothing: antialiased; }
  .app-root { min-height: 100vh; font-family: 'Inter', system-ui, sans-serif; }

  /* ── Анимация приземления фигуры ── */
  @keyframes pieceLand {
    0%   { transform: scale(1.18); }
    60%  { transform: scale(0.97); }
    100% { transform: scale(1); }
  }
  .piece-land { animation: pieceLand 180ms ease-out; }

  /* ── Home: сетка дебютов ── */
  .opening-grid {
    display: grid;
    grid-template-columns: 1fr;
    gap: 10px;
  }
  .opening-card {
    border-radius: 14px;
    padding: 12px 10px;
    cursor: pointer;
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    min-height: 150px;
    width: 100%;
    box-shadow: 0 1px 4px rgba(0,0,0,.10);
    transition: border-color .15s, box-shadow .15s;
    background: var(--card);
    border: 1px solid var(--border);
  }
  .opening-card:hover {
    border-color: var(--accent);
    box-shadow: 0 3px 10px rgba(0,0,0,.18);
  }
  .opening-card__progress {
    width: 100%;
    margin-top: auto;
  }
  .opening-card__bar-track {
    height: 3px;
    background: var(--border);
    border-radius: 2px;
    overflow: hidden;
  }

  /* ── OpeningDetail ── */
  .detail-wrap {
    max-width: 540px;
    margin: 0 auto;
    padding: 0 14px 32px;
  }
  .detail-header {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding: 16px 0 12px;
  }
  .detail-body {
    display: flex;
    flex-direction: column;
  }
  .detail-sidebar {
    display: flex;
    flex-direction: column;
  }
  .detail-main {
    display: flex;
    flex-direction: column;
  }
  .var-list {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin-bottom: 16px;
  }
  .detail-tabs {
    display: flex;
    gap: 4px;
    margin-bottom: 16px;
  }

  /* ── LearnMode ── */
  .nav-btns {
    display: flex;
    gap: 8px;
    justify-content: center;
  }
  .move-list {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }

  /* ── QuizMode ── */
  .quiz-opts {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .quiz-finals {
    display: flex;
    flex-direction: column;
    gap: 16px;
    align-items: center;
    padding: 20px 0;
  }
  .quiz-final-btns {
    display: flex;
    gap: 10px;
    margin-top: 8px;
  }

  /* ── PracticeMode ── */
  .practice-btns {
    display: flex;
    gap: 8px;
  }
  .practice-final-btns {
    display: flex;
    gap: 8px;
  }

  /* ── Board wrapper ── */
  .board-center {
    display: flex;
    justify-content: center;
  }

  /* ════════════════════════════════
     ТЕЛЕФОН  ≤ 768px  — вертикально
     ════════════════════════════════ */
  @media (max-width: 768px) {
    .opening-grid { grid-template-columns: 1fr; }
    .detail-body  { flex-direction: column; gap: 0; }
  }

  /* ════════════════════════════════
     ДЕСКТОП  ≥ 769px  — 2 колонки
     ════════════════════════════════ */
  @media (min-width: 769px) {
    .opening-grid {
      grid-template-columns: 1fr 1fr;
      gap: 14px;
    }
    .opening-card { min-height: 170px; }

    .detail-wrap { max-width: 980px; }
    .detail-body {
      display: grid;
      grid-template-columns: 300px 1fr;
      gap: 28px;
      align-items: start;
    }
    .detail-sidebar { position: sticky; top: 16px; }
  }
`;

// ═══════════════ App ═══════════════

export default function App() {
  const [themeKey, setThemeKey]       = useState("dark");
  const [selected, setSelected]       = useState(null);
  const [progress, setProgress]       = useState(loadProg);

  const T = THEMES[themeKey];

  const cssVars = {
    "--bg": T.bg, "--card": T.card, "--card2": T.card2,
    "--border": T.border, "--text": T.text, "--sub": T.sub,
    "--accent": T.accent, "--btn": T.btn,
    background: T.bg,
  };

  return (
    <>
      <style>{APP_CSS}</style>
      <div className="app-root" style={cssVars}>
      {/* Кнопка темы */}
      <div style={{ position: "fixed", top: 12, right: 14, zIndex: 100 }}>
        <button onClick={() => setThemeKey(k => k === "dark" ? "light" : "dark")} style={{
          background: T.card, border: `1px solid ${T.border}`, borderRadius: 8,
          padding: "7px 11px", cursor: "pointer", fontSize: 18, color: T.text,
        }}>
          {themeKey === "dark" ? "☀️" : "🌙"}
        </button>
      </div>

      {selected ? (
        <OpeningDetail
          opening={selected}
          progress={progress}
          onProgress={setProgress}
          onBack={() => setSelected(null)}
          theme={T}
        />
      ) : (
        <Home progress={progress} onSelect={setSelected} theme={T} />
      )}
      </div>
    </>
  );
}
