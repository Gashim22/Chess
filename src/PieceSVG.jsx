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
