// A badminton court drawn to real proportions (6.1 m x 13.4 m), laid flat with CSS 3D.
export default function Court() {
  return (
    <div className="court" aria-hidden="true">
      <svg viewBox="-60 -60 730 1460" preserveAspectRatio="none">
        <g fill="none" stroke="currentColor" strokeWidth="7">
          <rect x="0" y="0" width="610" height="1340" />
          <path d="M46 0V1340M564 0V1340M0 76H610M0 1264H610M0 472H610M0 868H610M305 0V472M305 868V1340" />
        </g>
      </svg>
    </div>
  )
}
