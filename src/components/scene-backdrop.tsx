export function SceneSky() {
  return (
    <div className="scene-sky" aria-hidden="true">
      <svg className="sky-sun" viewBox="0 0 120 120" fill="none">
        <g stroke="#dcb454" strokeWidth="3" strokeLinecap="round">
          {Array.from({ length: 10 }, (_, index) => (
            <path key={index} d="M60 5v10" transform={`rotate(${index * 36} 60 60)`} />
          ))}
        </g>
        <circle cx="60" cy="60" r="35" fill="#f3d179" />
        <circle cx="49" cy="57" r="2.8" fill="#796738" />
        <circle cx="71" cy="57" r="2.8" fill="#796738" />
        <path d="M52 69q8 9 16 0" stroke="#796738" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
      {[0, 1].map((index) => (
        <svg
          key={index}
          className={`sky-cloud sky-cloud-${index}`}
          viewBox="0 0 180 100"
          fill="none"
        >
          <path
            d="M33 80C4 80 6 38 34 40 41 17 68 15 82 29 96 0 135 7 141 35 176 25 185 78 151 80Z"
            fill="#fffdf5"
            stroke="#c8dfe3"
            strokeWidth="3"
          />
          <circle cx="80" cy="56" r="2.5" fill="#7092a0" />
          <circle cx="104" cy="56" r="2.5" fill="#7092a0" />
          <path d="M87 64q5 5 10 0" stroke="#7092a0" strokeWidth="2" strokeLinecap="round" />
        </svg>
      ))}
    </div>
  )
}
