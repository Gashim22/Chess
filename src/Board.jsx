import { useRef, useState } from 'react'
import { PieceSVG } from './PieceSVG'
import { getLegalMoves } from './chess'

const square = ([r,c]) => 'abcdefgh'[c]+(8-r)
const eq = (a,b) => !!a && !!b && a[0]===b[0] && a[1]===b[1]
const names = {p:'пешка',k:'король',q:'ферзь',b:'слон',n:'конь',r:'ладья'}

export function Board({position, black, onMove, arrow, marks=[], animate=true}) {
  const [selected, select] = useState(null)
  const drag = useRef(null)
  const side = position.fen.split(' ')[1]
  const legal = selected ? getLegalMoves(position,...selected,side) : []
  const coords = i => black ? [7-Math.floor(i/8),7-i%8] : [Math.floor(i/8),i%8]
  const center = n => ((black ? 7-n : n)+.5)*100
  function tap(cell, from=selected) {
    if (!onMove) return
    const [r,c] = cell
    if (position.board[r][c]?.[0]===side) return select(eq(from,cell) ? null : cell)
    if (!from) return
    select(null)
    onMove(from,cell,getLegalMoves(position,...from,side).some(to=>eq(to,cell)))
  }
  function release(e) {
    const start = drag.current
    drag.current = null
    if (!start) return
    const {left,top,width,height} = e.currentTarget.getBoundingClientRect()
    const c=Math.floor((e.clientX-left)*8/width), r=Math.floor((e.clientY-top)*8/height)
    if (r<0||r>=8||c<0||c>=8) return
    const target=coords(r*8+c)
    if (eq(target,start)) tap(target)
    else if (position.board[start[0]][start[1]][0]===side) tap(target,start)
  }
  return <div className={'board'+(onMove?' active':'')} onPointerUp={release} onPointerCancel={()=>drag.current=null}>
    {Array.from({length:64},(_,i)=>{
      const cell=coords(i),[r,c]=cell, piece=position.board[r][c]
      const flying = animate && eq(cell,position.mt)
      const delta = black ? -100 : 100
      const label=square(cell)
      return <button key={i} className={['sq',(r+c)%2?'dark':'light',position.changed.some(x=>eq(x,cell))?'last':'',eq(cell,selected)?'selected':'',marks.some(x=>eq(x,cell))?'mark':''].join(' ')}
        aria-label={label+(piece?' '+names[piece[1]]+' ('+(piece[0]==='w'?'белые':'чёрные')+')':'')}
        disabled={!onMove}
        onPointerDown={e=>{if(e.button===0 && onMove){drag.current=cell;e.currentTarget.setPointerCapture(e.pointerId)}}}
        onClick={e=>{if(e.detail===0)tap(cell)}}>
        {piece && <span className={flying?'piece slide':'piece'} style={flying?{'--x':delta*(position.mf[1]-c)+'%','--y':delta*(position.mf[0]-r)+'%'}:{}}><PieceSVG type={piece[1]} color={piece[0]}/></span>}
        {legal.some(x=>eq(x,cell)) && <i className={piece?'ring':'dot'}/>}
        {i%8===0 && <small>{label[1]}</small>}{i>=56 && <small className="file">{label[0]}</small>}
      </button>
    })}
    {arrow && <svg className="overlay" viewBox="0 0 800 800" aria-hidden="true">
      <defs><marker id="tip" markerWidth="4" markerHeight="4" refX="3.3" refY="2" orient="auto"><path d="M0 0L4 2L0 4Z" fill="#d96819"/></marker></defs>
      <line x1={center(arrow[0][1])} y1={center(arrow[0][0])} x2={center(arrow[1][1])} y2={center(arrow[1][0])} stroke="#d96819" strokeWidth="13" markerEnd="url(#tip)"/>
    </svg>}
  </div>
}
