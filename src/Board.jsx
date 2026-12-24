import { memo, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { PieceSVG } from './PieceSVG'
import { controlledByLastMove, getLegalMoves } from './chess'
import { arrange, indexOfCell } from './motion'

const cells = Array.from({ length: 64 }, (_, i) => [i >> 3, i % 8])
const square = ([r, c]) => 'abcdefgh'[c] + (8 - r)
const eq = (a, b) => !!a && !!b && a[0] === b[0] && a[1] === b[1]
const names = { p: 'пешка', k: 'король', q: 'ферзь', b: 'слон', n: 'конь', r: 'ладья' }

const Carvings = memo(function Carvings({ prefix }) {
  return (
    <svg width="0" height="0" className="engraving" aria-hidden="true">
      <defs>
        {['w', 'b'].flatMap((color) =>
          Object.keys(names).map((type) => (
            <symbol viewBox="0 0 64 64" id={prefix + color + type} key={color + type}>
              <PieceSVG type={type} color={color} />
            </symbol>
          )),
        )}
      </defs>
    </svg>
  )
})

function Figure({ icon, styleName }) {
  return (
    <svg className={styleName} viewBox="0 0 64 64">
      <use href={'#' + icon} />
    </svg>
  )
}

const Sprite = memo(function Sprite({ prefix, type, at, moving, appear, promote, gone, taken }) {
  const [y, x] = cells[at]
  return (
    <span
      data-at={gone ? undefined : at}
      className={
        gone
          ? 'depart ' + (taken ? 'taken' : '')
          : 'piece' + (moving ? ' moving' : '') + (appear ? ' appear' : '')
      }
      style={{ '--col': x, '--row': y }}
    >
      <Figure icon={prefix + type} styleName={promote && !gone ? 'crowned' : ''} />
      {promote && !gone && <Figure icon={prefix + promote} styleName="former" />}
    </span>
  )
})

const Figures = memo(function Figures({ position, prefix }) {
  const [frame, setFrame] = useState(() => arrange(position))
  if (frame.position.fen !== position.fen) {
    setFrame(arrange(position, frame))
    return null
  }
  return (
    <div className="figures" aria-hidden="true">
      {/* Moving a keyed node in the DOM cancels its transform transition in Chrome. */}
      {frame.layers.map(({ id, ...piece }) => (
        <Sprite key={id} {...piece} prefix={prefix} taken={piece.gone && frame.capture} />
      ))}
    </div>
  )
})

function Arrow({ arrow, attack = false }) {
  const [[r, c], [y, x]] = arrow
  const length = Math.hypot(x - c, y - r) * 100
  return (
    <svg className={attack ? 'overlay attack' : 'overlay'} viewBox="0 0 800 800" aria-hidden="true">
      <g
        transform={`translate(${50 + 100 * c} ${50 + 100 * r}) rotate(${(Math.atan2(y - r, x - c) * 180) / Math.PI})`}
      >
        <path
          d={`M18 -7H${length - 39}V-21L${length - 4} 0L${length - 39} 21V7H18Q9 0 18 -7Z`}
          fill={attack ? '#075b4d' : '#cd591d'}
          stroke="#fff1bc"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  )
}

const Square = memo(function Square({
  index,
  piece,
  inverted,
  active,
  last,
  selected,
  mark,
  checked,
  controlled,
  legal,
}) {
  const cell = cells[index],
    [r, c] = cell,
    label = square(cell)
  return (
    <button
      data-square={index}
      disabled={!active}
      aria-pressed={active ? selected : undefined}
      className={[
        'sq',
        (r + c) % 2 ? 'dark' : 'light',
        last ? 'last' : '',
        selected ? 'selected' : '',
        mark ? 'mark' : '',
        checked ? 'check' : '',
        controlled ? 'controlled' : '',
      ].join(' ')}
      aria-label={
        label +
        (piece ? ' ' + names[piece[1]] + ' (' + (piece[0] === 'w' ? 'белые' : 'чёрные') + ')' : '') +
        (checked ? ' шах' : '') +
        (controlled ? ' под контролем' : '') + (legal ? ' доступный ход' : '') + (last ? ' последний ход' : '')
      }
    >
      {legal && <i className={piece ? 'ring' : 'dot'} />}
      {c === (inverted ? 7 : 0) && <small>{label[1]}</small>}
      {r === (inverted ? 0 : 7) && <small className="file">{label[0]}</small>}
    </button>
  )
})

export function Board({ position, black, onMove, arrow, marks = [], animate = true, study = false }) {
  const prefix = useId()
  const [choice, select] = useState(null)
  const [flip, turn] = useState(false)
  const [control, show] = useState(false)
  const inverted = !!black !== flip
  const drag = useRef(null)
  const board = useRef(null)
  const side = position.fen.split(' ')[1]
  if (choice && (choice.fen !== position.fen || !onMove)) select(null)
  const selected = choice?.cell
  const legal = useMemo(
    () => (selected ? getLegalMoves(position, ...selected, side) : []),
    [position, selected, side],
  )
  const attacks = useMemo(
    () => (study && control ? controlledByLastMove(position) : []),
    [study, control, position],
  )
  const active = !!onMove
  useLayoutEffect(() => {
    return () => cancel(drag)
  }, [position.fen, inverted, active])
  function tap(cell, from = selected) {
    if (!onMove) return
    const [r, c] = cell
    if (position.board[r][c]?.[0] === side) return select(eq(from, cell) ? null : { fen: position.fen, cell })
    if (!from) return
    select(null)
    const targets = from === selected ? legal : getLegalMoves(position, ...from, side)
    onMove(
      from,
      cell,
      targets.some((to) => eq(to, cell)),
    )
  }
  function press(e) {
    const cell = cells[e.target.dataset.square]
    if (!cell) return
    if (e.button !== 0 || !onMove || drag.current) return
    const root = board.current
    if (root.getAnimations().length) {
      for (const animation of root.getAnimations({ subtree: true })) {
        if (animation.transitionProperty === 'transform' && !animation.effect.target.matches('.piece'))
          animation.finish()
      }
    }
    const [r, c] = cell
    const node =
      position.board[r][c]?.[0] === side ? root.querySelector('[data-at="' + indexOfCell(cell) + '"]') : null
    drag.current = {
      cell,
      node,
      rect: root.getBoundingClientRect(),
      x: e.clientX,
      y: e.clientY,
      id: e.pointerId,
    }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  function pointer(e, d) {
    const { left, top, width } = d.rect
    const x = ((e.clientX - left) * 8) / width,
      y = ((e.clientY - top) * 8) / width
    return inverted ? [8 - x, 8 - y] : [x, y]
  }
  function move(e) {
    const d = drag.current
    if (!d?.node || e.pointerId !== d.id) return
    if (!d.held) {
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 5) return
      d.held = true
      select({ fen: position.fen, cell: d.cell })
      d.node.classList.add('held')
    }
    // Keep the grab point fixed, including when grabbed near a corner.
    const delta = (inverted ? -800 : 800) / d.rect.width
    const x = d.cell[1] * 100 + (e.clientX - d.x) * delta
    const y = d.cell[0] * 100 + (e.clientY - d.y) * delta
    d.node.style.transform = `translate(${x}%,${y}%)`
  }
  function release(e) {
    const d = drag.current
    if (!d || e.pointerId !== d.id) return
    const [x, y] = pointer(e, d)
    cancel(drag)
    if (x < 0 || x >= 8 || y < 0 || y >= 8) return
    const target = cells[Math.floor(y) * 8 + Math.floor(x)]
    if (eq(target, d.cell)) tap(target)
    else if (d.node) tap(target, d.cell)
  }
  return (
    <>
      <div className={'turntable' + (animate ? '' : ' instant')}>
        <div
          ref={board}
          className={'board' + (active ? ' active' : '') + (inverted ? ' inverted' : '')}
          onPointerDown={press}
          onClick={(e) => {
            if (e.detail === 0 && e.target.dataset.square) tap(cells[e.target.dataset.square])
          }}
          onPointerMove={move}
          onPointerUp={release}
          onPointerCancel={() => cancel(drag)}
          onLostPointerCapture={(e) => {
            if (e.pointerId === drag.current?.id) cancel(drag)
          }}
        >
          <Carvings prefix={prefix} />
          {cells.map((cell, i) => {
            const [r, c] = cell,
              piece = position.board[r][c]
            return (
              <Square
                key={i}
                index={i}
                piece={piece}
                inverted={inverted}
                active={active}
                last={position.changed.some((x) => eq(x, cell))}
                selected={eq(cell, selected)}
                mark={marks.some((x) => eq(x, cell))}
                checked={position.check && piece === side + 'k'}
                controlled={attacks.includes(i)}
                legal={legal.some((x) => eq(x, cell))}
              />
            )
          })}
          <Figures position={position} prefix={prefix} />
          {attacks.length > 0 &&
            position.board[position.mt[0]][position.mt[1]][1] === 'p' &&
            attacks.map((i) => <Arrow attack key={position.fen + i} arrow={[position.mt, cells[i]]} />)}
          {arrow && <Arrow key={String(arrow)} arrow={arrow} />}
        </div>
      </div>
      <div className="board-tools">
        {study && (
          <button aria-pressed={control} disabled={!position.mt} onClick={() => show(!control)}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 9h18M3 15h18M9 3v18M15 3v18" />
              <rect x="3" y="3" width="18" height="18" rx="3" />
              <path fill="currentColor" d="M9 9h6v6H9z" />
            </svg>
            Контроль полей{control && position.mt ? ' · ' + square(position.mt) : ''}
          </button>
        )}
        <button
          onClick={() => {
            select(null)
            turn(!flip)
          }}
          aria-label="Перевернуть доску"
          aria-pressed={flip}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M20 10a8.3 8.3 0 0 0-14-4L3 9m0-5v5h5m-4 5a8.3 8.3 0 0 0 14 4l3-3m0 5v-5h-5" />
          </svg>
        </button>
      </div>
    </>
  )
}

function cancel(drag) {
  const d = drag.current
  if (d?.held) {
    d.node.classList.remove('held')
    d.node.style.removeProperty('transform')
  }
  drag.current = null
}
