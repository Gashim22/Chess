import { useId } from 'react'

const finishes = {
  w: ['#b19b73','#fff6da','#fffef5','#f5e8c9','#ccb991','#f9efd6'],
  b: ['#141915','#38433e','#54605a','#202923','#0a110f','#29332e']
}
const stops = [0, .18, .32, .56, .86, 1]

export function PieceSVG({ type, color }) {
  const id = useId()
  const white = color === 'w'
  const outline = white ? '#483923' : '#0a100e'
  const detail = white ? '#81643f' : '#dfc798'
  const shine = white ? '#fff' : '#89958a'
  const body = 'url(#'+id+'-body)'
  const globe = 'url(#'+id+'-globe)'
  const brass = 'url(#'+id+'-gold)'
  const pawn = type==='p'
  return <svg className="carving" viewBox="0 0 64 64" aria-hidden="true">
    <defs>
      <linearGradient id={id+'-body'}>
        {finishes[color].map((c,i)=><stop key={i} offset={stops[i]} stopColor={c}/>)}
      </linearGradient>
      <radialGradient id={id+'-globe'} cx=".32" cy=".24" r=".8">
        <stop stopColor={white?'#fffef7':'#637168'}/>
        <stop offset=".56" stopColor={white?'#f7edcf':'#222c27'}/>
        <stop offset=".92" stopColor={white?'#c3ab84':'#090e0c'}/>
        <stop offset="1" stopColor={white?'#f0dbad':'#353f39'}/>
      </radialGradient>
      <linearGradient id={id+'-gold'}>
        {['#775029','#f1cd83','#fff0bf','#c59747','#8d5b26','#efcf8e'].map((c,i)=><stop key={i} offset={stops[i]} stopColor={c}/>)}
      </linearGradient>
    </defs>
    <g transform={pawn?'translate(5.12 8.96) scale(.84)':undefined}
      fill={body} stroke={outline} strokeWidth={white?2:1.55} strokeLinejoin="round" strokeLinecap="round">
      {type!=='n'&&<>
        <path d="M22 28Q25 37 16 48H48Q39 37 42 28Z"/>
        <path d="M26 33Q26 40 22 45" stroke={shine} strokeWidth="1.25" fill="none"/>
      </>}
      {pawn&&<>
        <circle cx="32" cy="18" r="11.5" fill={globe}/>
        <path d="M24 15Q26 10 31 10" stroke={shine} fill="none"/>
      </>}
      {type==='r'&&<>
        <path d="M12 9H20V17H27V9H37V17H44V9H52V22L44 29H20L12 22Z"/>
        <path d="M14 22H50" stroke={detail}/>
        <path d="M21 25H43" stroke={shine} strokeWidth="1.2"/>
      </>}
      {type==='b'&&<>
        <circle cx="32" cy="7" r="3.6" fill={brass}/>
        <path d="M22 32C13 23 23 15 32 8L37 13L29 23L32 25L40 16Q49 25 42 32Z" fill={globe}/>
        <path d="M22 25Q22 21 27 17" stroke={shine} fill="none" strokeWidth="1.4"/>
      </>}
      {type==='k'&&<>
        <path d="M32 4V18M25 10H39" strokeWidth="6"/>
        <path d="M32 4V18M25 10H39" stroke={white?'#fff4d8':'#444e47'} strokeWidth="2.5"/>
        <path d="M19 32C3 13 22 12 32 22C42 12 61 13 45 32Z"/>
        <path d="M32 22V28M16 21Q19 18 25 21M39 21Q45 18 48 21" stroke={detail} strokeWidth="1.5" fill="none"/>
      </>}
      {type==='q'&&<>
        <path d="M18 32L8 14L21 23L19 10L28 21L32 6L36 21L45 10L43 23L56 14L46 32Z"/>
        {[[8,14],[19,10],[32,6],[45,10],[56,14]].map(([x,y])=><circle key={x} cx={x} cy={y} r="3" fill={globe} strokeWidth="1.5"/>)}
        <path d="M18 28Q32 24 46 28" stroke={detail} strokeWidth="1.6" fill="none"/>
      </>}
      {type==='n'?<>
        <path d="M16 47C18 40 32 36 31 24L24 28L17 36Q10 38 7 31L17 15L23 12L21 4L30 10L34 5L36 12C51 17 53 33 49 47Z"/>
        <path d="M35 13Q52 21 49 46L42 46Q47 27 35 13Z" fill={white?'#ba9b69':'#101813'} strokeWidth="1"/>
        <path d="M35 17Q48 31 38 44M31 33Q28 38 22 42M10 32L16 32L20 27" fill="none" stroke={detail} strokeWidth="1.7"/>
        <path d="M20 20L26 17L23 21Z" fill={outline} stroke={white?outline:detail} strokeWidth="1.25"/>
        <path d="M12 29L13 27" stroke={detail}/>
        <path d="M15 24L20 16L26 14" stroke={shine} strokeWidth="1.4" fill="none"/>
      </>:<rect x={pawn?19:16} y="29" width={pawn?26:32} height="5" rx="2.5" fill={brass} strokeWidth="1.65"/>}
      <rect x="14" y="46" width="36" height="5" rx="2.5"/>
      <path d="M15 50H49Q55 53 55 59H9Q9 53 15 50Z"/>
      <path d="M13 55H51" stroke={detail} strokeWidth="1.3"/>
      <path d="M14 52H50" stroke={shine} strokeWidth="1"/>
    </g>
  </svg>
}
