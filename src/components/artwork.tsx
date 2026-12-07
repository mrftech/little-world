import type { AnimalId, ShapeKind } from '../domain/rules'

/** The app icon: keep in step with public/icon.svg. */
export function BrandMark() {
  return (
    <svg width="38" height="38" viewBox="0 0 192 192" aria-hidden="true">
      <rect width="192" height="192" rx="42" fill="#bfdde4" />
      <circle cx="58" cy="62" r="23" fill="#b9733f" />
      <circle cx="134" cy="62" r="23" fill="#b9733f" />
      <circle cx="58" cy="62" r="11" fill="#f2c9a0" />
      <circle cx="134" cy="62" r="11" fill="#f2c9a0" />
      <circle cx="96" cy="102" r="52" fill="#d9945a" />
      <ellipse cx="96" cy="119" rx="28" ry="21" fill="#fbefd9" />
      <circle cx="76" cy="95" r="7" fill="#33291f" />
      <circle cx="116" cy="95" r="7" fill="#33291f" />
      <circle cx="78.5" cy="92.5" r="2.5" fill="#fff" />
      <circle cx="118.5" cy="92.5" r="2.5" fill="#fff" />
      <ellipse cx="96" cy="110" rx="10" ry="7" fill="#33291f" />
      <path
        d="M85 125q11 9 22 0"
        fill="none"
        stroke="#33291f"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path d="M0 150Q96 122 192 150c0 23-19 42-42 42H42C19 192 0 173 0 150Z" fill="#5f8a63" />
      <ellipse cx="58" cy="142" rx="17" ry="13" fill="#d9945a" />
      <ellipse cx="134" cy="142" rx="17" ry="13" fill="#d9945a" />
    </svg>
  )
}

function Face({
  x = 100,
  y = 80,
  gap = 14,
  smile = true,
}: {
  x?: number
  y?: number
  gap?: number
  smile?: boolean
}) {
  return (
    <g fill="#344b3b">
      <ellipse cx={x - gap} cy={y} rx="3" ry="4" />
      <ellipse cx={x + gap} cy={y} rx="3" ry="4" />
      {smile && (
        <path
          d={`M${x - 5} ${y + 11}q5 6 10 0`}
          fill="none"
          stroke="#344b3b"
          strokeWidth="2.3"
          strokeLinecap="round"
        />
      )}
    </g>
  )
}

export function Plant({ variant = 0, color = '#e3a07d' }: { variant?: number; color?: string }) {
  return (
    <svg width="120" height="150" viewBox="0 0 120 150" fill="none" aria-hidden="true">
      <path d="M60 139V61" stroke="#4d7750" strokeWidth="5" strokeLinecap="round" />
      <path d="M59 114C36 114 27 102 29 90c18-1 30 8 30 24Z" fill="#86a46f" />
      <path d="M62 125c21-2 31-14 29-26-18 1-28 10-29 26Z" fill="#5d8b5d" />
      {variant % 3 === 0 ? (
        <g>
          <g fill={color}>
            {Array.from({ length: 8 }, (_, i) => (
              <ellipse
                key={i}
                cx="60"
                cy="34"
                rx="12"
                ry="23"
                transform={`rotate(${i * 45} 60 60)`}
              />
            ))}
          </g>
          <circle cx="60" cy="60" r="21" fill="#edc66e" />
          <Face x={60} y={58} gap={8} />
        </g>
      ) : variant % 3 === 1 ? (
        <g>
          <path
            d="M29 35q16-1 22 14l9-24 12 24q8-14 23-14c3 42-13 53-34 53S27 70 29 35Z"
            fill={color}
          />
          <Face x={61} y={61} gap={10} />
          <path d="M60 29v22" stroke="white" strokeOpacity=".25" strokeWidth="2" />
        </g>
      ) : (
        <g>
          <path d="M60 75C22 76 16 44 22 21c33 1 44 28 38 54Z" fill="#91af79" />
          <path d="M61 63c-1-32 17-48 42-44 3 26-14 46-42 44Z" fill="#4f7e52" />
          <path
            d="m29 32 31 43m32-46L62 61"
            stroke="#f4f1d9"
            strokeOpacity=".65"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <Face x={60} y={86} gap={7} />
        </g>
      )}
    </svg>
  )
}

function Butterfly({
  x,
  y,
  color = '#deaa72',
  rotate = 0,
}: {
  x: number
  y: number
  color?: string
  rotate?: number
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate})`}>
      <path
        d="M0 0C-37-33-40 13-5 12-30 26-5 40 0 14 9 38 31 22 6 10 38 9 29-28 0 0Z"
        fill={color}
      />
      <path d="m0-2 2 20M0-2l-6-8M0-2l6-9" stroke="#5f6646" strokeWidth="2" strokeLinecap="round" />
    </g>
  )
}

export function GardenArtwork({ compact = false }: { compact?: boolean }) {
  return (
    <svg
      viewBox="0 0 620 490"
      fill="none"
      aria-hidden="true"
      className={compact ? 'garden-art compact-art' : 'garden-art'}
    >
      <defs>
        <clipPath id={compact ? 'garden-mini-clip' : 'garden-hero-clip'}>
          <path d="M20 247C20 103 135 10 300 10s302 101 302 258v202H20Z" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${compact ? 'garden-mini-clip' : 'garden-hero-clip'})`}>
        <path d="M20 247C20 103 135 10 300 10s302 101 302 258v202H20Z" fill="#e7eddd" />
        <circle cx="451" cy="111" r="42" fill="#efd28b" />
        <Face x={451} y={111} gap={12} />
        <path
          d="M450 54V43m44 33 9-6m-94 5-9-6m51 88v11m-55-44-11 4m116-5 11 3"
          stroke="#dfbb71"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path d="M82 103c7-20 35-16 39-1 24-8 33 14 22 22H65c-11-10-1-24 17-21Z" fill="#f9faf3" />
        <path d="M273 59c8-15 26-13 32 0 21-7 30 9 24 17h-72c-8-8 0-20 16-17Z" fill="#f9faf3" />
        <path d="M-21 341c99-108 242-131 373-31s253 53 302-10v196H-21Z" fill="#b7caa3" />
        <path d="M-5 406c128-129 284-93 388-13 93 71 185 34 259-26v126H-5Z" fill="#83a274" />
        <path d="M-20 470c140-49 252-25 344-3s214-1 309-35v77H-20Z" fill="#6b8c60" />
        <path d="M208 471c0-33 26-60 64-82 44-27 38-63 4-76" stroke="#e7dfbd" strokeWidth="40" />
        <g transform="translate(55 189) scale(1.55)">
          <Plant color="#e3a07d" />
        </g>
        <g transform="translate(302 238) scale(1.2)">
          <Plant variant={1} color="#e5bc69" />
        </g>
        <g transform="translate(414 286) scale(.87)">
          <Plant variant={2} />
        </g>
        <g transform="translate(9 355) scale(.72)">
          <Plant variant={1} color="#e0a2a1" />
        </g>
        <g transform="translate(494 362) scale(.7)">
          <Plant color="#f1e6bd" />
        </g>
        <Butterfly x={330} y={179} rotate={-20} />
        <Butterfly x={116} y={177} color="#d7aaad" rotate={14} />
        <path
          d="M301 198q-21 26 8 36t-19 36"
          stroke="#b4bb9b"
          strokeWidth="2"
          strokeDasharray="3 7"
          strokeLinecap="round"
        />
        {[
          { x: 40, y: 452 },
          { x: 373, y: 458 },
          { x: 566, y: 390 },
          { x: 287, y: 333 },
        ].map(({ x, y }) => (
          <g key={x} stroke="#dbe5c4" strokeWidth="2.5" strokeLinecap="round">
            <path d={`M${x} ${y}v-12m0 12-7-8m7 8 7-7`} />
          </g>
        ))}
      </g>
      <path
        d="m40 181-12-9m13 23-18 2m22-32-3-16"
        stroke="#ba9769"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {!compact && (
        <>
          <path
            d="m570 258 10-10m-5 24h15m-24-39 1-13"
            stroke="#ba9769"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  )
}

export function AnimalArtwork({ animal }: { animal: AnimalId }) {
  return (
    <svg viewBox="0 0 200 180" fill="none" aria-hidden="true">
      <ellipse cx="100" cy="166" rx="61" ry="7" fill="#3d5030" opacity=".07" />
      {animal === 'cow' && (
        <>
          <path d="m48 48-17-22 28 6m93 16 17-22-28 6" fill="#d3b080" />
          <ellipse cx="40" cy="65" rx="25" ry="14" fill="#e8d6c2" transform="rotate(22 40 65)" />
          <ellipse cx="160" cy="65" rx="25" ry="14" fill="#e8d6c2" transform="rotate(-22 160 65)" />
          <path
            d="M46 75c0-35 24-53 54-53s54 18 54 53v55c0 24-25 35-54 35s-54-11-54-35Z"
            fill="#fffaf0"
          />
          <path d="M52 52c15-17 37-11 33 12s-23 36-38 24Z" fill="#7d8174" />
          <path d="M125 24c17 6 23 16 28 35-23 7-38-10-28-35Z" fill="#7d8174" />
          <rect x="43" y="103" width="114" height="52" rx="25" fill="#e2b8a9" />
          <ellipse cx="75" cy="126" rx="5" ry="7" fill="#ad7d70" />
          <ellipse cx="125" cy="126" rx="5" ry="7" fill="#ad7d70" />
          <Face x={100} y={83} gap={28} smile={false} />
        </>
      )}
      {animal === 'sheep' && (
        <>
          <g fill="#f8f3e4">
            {Array.from({ length: 9 }, (_, i) => (
              <circle
                key={i}
                cx={100 + Math.cos((i * Math.PI * 2) / 9) * 48}
                cy={94 + Math.sin((i * Math.PI * 2) / 9) * 45}
                r="29"
              />
            ))}
          </g>
          <ellipse cx="47" cy="91" rx="22" ry="14" fill="#a79d86" transform="rotate(20 47 91)" />
          <ellipse cx="153" cy="91" rx="22" ry="14" fill="#a79d86" transform="rotate(-20 153 91)" />
          <rect x="65" y="68" width="70" height="81" rx="33" fill="#b7ac91" />
          <circle cx="80" cy="59" r="20" fill="#fffaf0" />
          <circle cx="109" cy="55" r="23" fill="#fffaf0" />
          <circle cx="130" cy="66" r="16" fill="#fffaf0" />
          <Face x={100} y={105} gap={16} />
        </>
      )}
      {animal === 'pig' && (
        <>
          <path d="m46 73-7-44 40 23m75 21 7-44-40 23" fill="#cd928b" />
          <path d="m50 62-4-21 20 14m84 7 4-21-20 14" fill="#a97270" />
          <ellipse cx="100" cy="105" rx="66" ry="58" fill="#e6b1a3" />
          <Face x={100} y={92} gap={26} smile={false} />
          <ellipse cx="100" cy="122" rx="31" ry="23" fill="#d79489" />
          <ellipse cx="89" cy="122" rx="4" ry="7" fill="#a46763" />
          <ellipse cx="111" cy="122" rx="4" ry="7" fill="#a46763" />
          <ellipse cx="54" cy="112" rx="9" ry="5" fill="#d5948a" />
          <ellipse cx="146" cy="112" rx="9" ry="5" fill="#d5948a" />
        </>
      )}
      {animal === 'horse' && (
        <>
          <path d="m65 58-4-38q22 2 25 33m48 5 4-38q-22 2-25 33" fill="#b58665" />
          <path
            d="M61 77c0-27 17-42 39-42s39 15 39 42l10 51c5 25-18 36-49 36s-54-11-49-36Z"
            fill="#c79b75"
          />
          <path
            d="M97 34c-19 3-28 18-30 44 18-5 27-13 36-34 0 25 16 31 36 31-3-25-17-43-42-41Z"
            fill="#715745"
          />
          <path d="M97 62c-7 17-7 38 1 54h10c3-22 0-40-11-54Z" fill="#f0ddbb" />
          <ellipse cx="100" cy="139" rx="48" ry="25" fill="#b78767" />
          <Face x={100} y={95} gap={25} smile={false} />
          <ellipse cx="75" cy="139" rx="4" ry="6" fill="#715745" />
          <ellipse cx="125" cy="139" rx="4" ry="6" fill="#715745" />
        </>
      )}
      {animal === 'duck' && (
        <>
          <ellipse cx="101" cy="132" rx="66" ry="34" fill="#e7bf61" />
          <path d="m45 123-20-15 5 31Z" fill="#d6ac50" />
          <circle cx="110" cy="77" r="43" fill="#f0d17b" />
          <path d="M104 39q-7-21 4-21 7 0 4 17 8-16 14-11 6 7-8 17" fill="#f0d17b" />
          <path d="M127 83c18-13 43-10 43 0s-29 20-43 9Z" fill="#ca8951" />
          <circle cx="117" cy="73" r="4" fill="#344b3b" />
          <path d="M83 128q25-17 38 1-11 25-38-1Z" fill="#d9af53" />
          <path
            d="m83 162-7 8h20m24-8 6 8h-20"
            stroke="#bd8b4c"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </>
      )}
      {animal === 'dog' && (
        <>
          <path
            d="M60 48C35 35 17 54 23 95c4 33 25 37 40 11m77-58c25-13 43 6 37 47-4 33-25 37-40 11"
            fill="#946d4e"
          />
          <rect x="47" y="42" width="106" height="116" rx="47" fill="#cfa679" />
          <path d="M98 43c-16 15-11 44 1 66 14-24 16-47 1-66Z" fill="#f3e8d1" />
          <ellipse cx="100" cy="127" rx="35" ry="26" fill="#f2e3c9" />
          <Face x={100} y={91} gap={25} smile={false} />
          <path d="M91 114q9-7 18 0l-9 10Z" fill="#4c493c" />
          <path
            d="M100 125v7m-12 0q5 8 12 0 7 8 12 0"
            stroke="#685c48"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path d="M94 137h12v10q-6 9-12 0Z" fill="#d7a19a" />
        </>
      )}
    </svg>
  )
}

/** A leafy bush a friend pops up from, like the flap in a peekaboo book. */
export function MeadowBush() {
  return (
    <svg viewBox="0 0 240 150" preserveAspectRatio="xMidYMax meet" fill="none" aria-hidden="true">
      <path
        d="M10 150C-8 112 14 78 46 82 44 44 86 26 112 50c18-34 72-28 78 10 34-10 58 26 40 90Z"
        fill="#7fae6d"
        stroke="#3f6a3a"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path
        d="M34 150c-10-26 6-48 30-44 2-28 34-38 52-18 16-22 52-14 54 14 24-4 38 20 28 48Z"
        fill="#95c07f"
      />
      <circle cx="70" cy="112" r="6" fill="#ea957d" />
      <circle cx="150" cy="100" r="6" fill="#fff3c9" />
      <circle cx="188" cy="126" r="5" fill="#ea957d" />
    </svg>
  )
}

/** The paths for each shape, in a 100 x 100 box. */
const SHAPE_PATHS: Record<ShapeKind, string> = {
  circle: 'M50 7a43 43 0 1 1 0 86 43 43 0 1 1 0-86Z',
  square: 'M22 8h56q14 0 14 14v56q0 14-14 14H22Q8 92 8 78V22Q8 8 22 8Z',
  triangle: 'M43 10q7-12 14 0l39 70q7 12-8 12H12Q-3 92 4 80Z',
  star: 'm50 7 11 29 31 2-24 20 8 31-26-18-26 18 8-31L8 38l31-2Z',
  heart:
    'M50 90C20 66 6 48 6 30 6 16 17 7 29 7c9 0 17 5 21 13 4-8 12-13 21-13 12 0 23 9 23 23 0 18-14 36-44 60Z',
  oval: 'M50 20c26 0 44 13 44 30S76 80 50 80 6 67 6 50 24 20 50 20Z',
  diamond: 'M44 9q6-5 12 0l36 35q5 6 0 12L56 91q-6 5-12 0L8 56q-5-6 0-12Z',
  rectangle: 'M20 24h60q14 0 14 14v24q0 14-14 14H20Q6 76 6 62V38q0-14 14-14Z',
}

export function ShapeArtwork({
  kind = 'circle',
  color = '#d8886e',
  face = false,
  ghost = false,
}: {
  kind?: ShapeKind
  color?: string
  face?: boolean
  /** A dashed outline with no fill, for a place a shape can go. */
  ghost?: boolean
}) {
  return (
    <svg viewBox="0 0 100 100" fill="none" aria-hidden="true">
      <path
        d={SHAPE_PATHS[kind]}
        fill={ghost ? 'none' : color}
        stroke={ghost ? color : 'none'}
        strokeWidth={ghost ? 3.5 : 0}
        strokeDasharray={ghost ? '7 6' : undefined}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {face && !ghost && <Face x={50} y={kind === 'triangle' ? 61 : 48} gap={13} />}
    </svg>
  )
}

export function WorldArtwork({ world }: { world: string }) {
  if (world === 'garden') return <GardenArtwork compact />
  if (world === 'rhythm')
    return (
      <div className="rhythm-preview" aria-hidden="true">
        {[
          '#d97757',
          '#e2984a',
          '#e6b345',
          '#7ea882',
          '#659eb5',
          '#7e8bc4',
          '#9b84b8',
          '#c97b98',
        ].map((color, index) => (
          <span key={color} style={{ height: `${100 - index * 5.5}%`, backgroundColor: color }} />
        ))}
      </div>
    )
  if (world === 'animals')
    return (
      <div className="animal-preview">
        <div className="preview-cow">
          <AnimalArtwork animal="cow" />
        </div>
        <div className="preview-duck">
          <AnimalArtwork animal="duck" />
        </div>
        <span className="preview-grass" />
      </div>
    )
  if (world === 'shapes')
    return (
      <div className="shape-preview">
        <div className="preview-triangle">
          <ShapeArtwork kind="triangle" color="#93aa88" />
        </div>
        <div className="preview-square">
          <ShapeArtwork kind="square" color="#d7b0a2" />
        </div>
        <div className="preview-circle">
          <ShapeArtwork color="#e0bd68" face />
        </div>
      </div>
    )
  return null
}
