export function MoveIcon({ mark }) {
  const backward = mark === '‹' || mark === '«'
  const jump = mark === '«' || mark === '»'
  return (
    <svg
      className="move-icon"
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <g transform={backward ? 'translate(24 0) scale(-1 1)' : undefined}>
        <path d={jump ? 'M6 5l7 7-7 7M18 5v14' : 'M9 5l7 7-7 7'} />
      </g>
    </svg>
  )
}
