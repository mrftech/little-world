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

export function FarmBackdrop() {
  return (
    <div className="farm-backdrop" aria-hidden="true">
      <SceneSky />
      <svg className="farm-landscape" viewBox="0 0 1600 900" preserveAspectRatio="none" fill="none">
        <path d="M0 460Q500 340 1000 445T1600 430V900H0Z" fill="#b7ce90" />
        <path d="M0 740Q650 650 1050 735T1600 655V900H0Z" fill="#91b77b" />
        <g stroke="#ecddb0" strokeWidth="13" strokeLinecap="square">
          <path d="m-40 735 480 36m-480 15 480 36m740-67 500-42m-500 94 500-42" />
          <path d="m45 705-5 134m94-126-4 132m94-124-3 132m103-123-5 132m900-133 5 133m98-142 5 133m98-141 5 133m98-141 5 133" />
        </g>
      </svg>
      <svg className="farm-barn" viewBox="0 0 240 280" fill="none">
        <path d="M28 112h184v165H28Z" fill="#d89573" />
        <path d="M16 116 120 20l104 96Z" fill="#b96f5f" />
        <path d="M78 277V177q42-50 84 0v100" fill="#f0dcad" />
        <path d="M91 277v-97q29-32 58 0v97" fill="#996b51" />
        <circle cx="120" cy="140" r="16" fill="#ebbb86" />
        <path d="M32 120v153m176-153v153" stroke="#c38365" strokeWidth="7" />
      </svg>
    </div>
  )
}
