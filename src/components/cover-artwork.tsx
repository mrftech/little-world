import type { ReactNode } from 'react'
import { AnimalArtwork, BearHead, BearPaws, Butterfly, Plant, ShapeArtwork } from './artwork'

/** Puts one of the app's drawings, which fill their parent, at a place in a scene. */
function Place({
  x,
  y,
  width,
  height = width,
  children,
}: {
  x: number
  y: number
  width: number
  height?: number
  children: ReactNode
}) {
  return (
    <svg x={x} y={y} width={width} height={height}>
      {children}
    </svg>
  )
}

const BAR_COLORS = [
  '#d97757',
  '#e2984a',
  '#e6b345',
  '#7ea882',
  '#659eb5',
  '#7e8bc4',
  '#9b84b8',
  '#c97b98',
]

/** A little xylophone, 160 x 100, standing on its bottom edge. */
function Xylophone() {
  return (
    <g>
      <path d="m6 24 148 14M6 82l148-14" stroke="#a9784f" strokeWidth="9" strokeLinecap="round" />
      {BAR_COLORS.map((color, index) => (
        <g key={color}>
          <rect
            x={8 + index * 18.5}
            y={4 + index * 4.2}
            width="15"
            height={96 - index * 8.4}
            rx="7"
            fill={color}
            stroke="#fdf8e8"
            strokeWidth="2.5"
          />
          <circle cx={15.5 + index * 18.5} cy={24 + index * 1.7} r="2.6" fill="#fff" opacity=".7" />
          <circle cx={15.5 + index * 18.5} cy={80 - index * 1.7} r="2.6" fill="#fff" opacity=".7" />
        </g>
      ))}
    </g>
  )
}

function Note({
  x,
  y,
  color,
  pair = false,
}: {
  x: number
  y: number
  color: string
  pair?: boolean
}) {
  return (
    <g transform={`translate(${x} ${y})`} fill={color} stroke={color} strokeWidth="4">
      <ellipse cx="0" cy="26" rx="8" ry="6" stroke="none" />
      <path d="M6 26V0" fill="none" strokeLinecap="round" />
      {pair ? (
        <>
          <ellipse cx="26" cy="22" rx="8" ry="6" stroke="none" />
          <path d="M32 22V-4L6 0" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : (
        <path d="M6 0q14 3 12 15" fill="none" strokeLinecap="round" />
      )}
    </g>
  )
}

function Cloud({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${scale})`}
      d="M14 34C2 34-3 18 12 15c2-14 24-19 32-6 12-8 30-1 28 12 15 0 14 13 1 13Z"
      fill="#fbfcf6"
    />
  )
}

const ARCH = 'M20 262C20 106 150 14 320 14s300 92 300 248v190q0 28-28 28H48q-28 0-28-28Z'

/** The home screen cover: the bear from the app icon, with a friend from each world. */
export function HeroArtwork() {
  return (
    <svg viewBox="0 0 640 490" fill="none" aria-hidden="true" className="hero-art">
      <defs>
        <clipPath id="hero-arch">
          <path d={ARCH} />
        </clipPath>
      </defs>
      <g clipPath="url(#hero-arch)">
        <path d={ARCH} fill="#e3eedd" />
        <circle cx="478" cy="128" r="38" fill="#f2d487" />
        {Array.from({ length: 8 }, (_, i) => (
          <path
            key={i}
            d="M478 78V66"
            stroke="#e3bd6c"
            strokeWidth="5"
            strokeLinecap="round"
            transform={`rotate(${i * 45} 478 128)`}
          />
        ))}
        <g fill="#344b3b">
          <ellipse cx="466" cy="124" rx="3.4" ry="4.6" />
          <ellipse cx="490" cy="124" rx="3.4" ry="4.6" />
          <path
            d="M470 138q8 8 16 0"
            fill="none"
            stroke="#344b3b"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </g>
        <Cloud x={112} y={92} scale={1.25} />
        <Cloud x={282} y={52} />
        <path d="M20 305c90-70 190-74 290-26 110 52 210-30 310-18v229H20Z" fill="#bdd1a8" />
        <g transform="translate(320 262) scale(1.8) translate(-96 -102)">
          <BearHead />
        </g>
        <path d="M20 378c80-36 190-56 300-56s220 20 300 56v112H20Z" fill="#7fa570" />
        <g transform="translate(320 262) scale(1.8) translate(-96 -102)">
          <BearPaws />
        </g>
        <path d="M20 446c110-30 220-22 320-6s190 4 280-22v72H20Z" fill="#63895b" />
        <g transform="translate(42 218) scale(1.42)">
          <Plant color="#e3a07d" />
        </g>
        <g transform="translate(18 368) scale(.66)">
          <Plant variant={1} color="#e6a3a6" />
        </g>
        <Place x={170} y={350} width={118} height={106}>
          <AnimalArtwork animal="duck" />
        </Place>
        <g transform="translate(296 356) scale(.86)">
          <Xylophone />
        </g>
        <g transform="rotate(-4 475 410)">
          <Place x={438} y={375} width={76}>
            <ShapeArtwork kind="square" color="#dd9f8a" />
          </Place>
          <Place x={442} y={321} width={68}>
            <ShapeArtwork kind="triangle" color="#8db7c6" />
          </Place>
        </g>
        <Place x={510} y={376} width={78}>
          <ShapeArtwork color="#ecc668" face />
        </Place>
        <Note x={492} y={232} color="#b18cb4" pair />
        <Note x={556} y={196} color="#7f96c2" />
        <Butterfly x={140} y={192} color="#dca6ae" rotate={14} />
        <Butterfly x={210} y={116} rotate={-18} />
      </g>
    </svg>
  )
}

/** A card cover, cropped evenly if its frame has another shape. */
function Cover({ sky, ground, children }: { sky: string; ground: string; children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 320 200"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      aria-hidden="true"
      className="world-cover"
    >
      <rect x="-40" y="-40" width="400" height="280" fill={sky} />
      <path d="M-40 168Q160 132 360 168v72H-40Z" fill={ground} />
      {children}
    </svg>
  )
}

export function WorldArtwork({ world }: { world: string }) {
  if (world === 'garden')
    return (
      <Cover sky="#e2eed9" ground="#8cb07a">
        <circle cx="266" cy="42" r="20" fill="#f2d487" />
        <Cloud x={34} y={22} scale={0.8} />
        <g transform="translate(40 62) scale(.82)">
          <Plant variant={1} color="#e6a3a6" />
        </g>
        <g transform="translate(94 18) scale(1.12)">
          <Plant color="#e3a07d" />
        </g>
        <g transform="translate(190 62) scale(.82)">
          <Plant variant={1} color="#e8bd62" />
        </g>
        <Butterfly x={286} y={98} color="#dca6ae" rotate={14} />
      </Cover>
    )
  if (world === 'animals')
    return (
      <Cover sky="#f8e5d3" ground="#b9cc9b">
        <Cloud x={226} y={24} scale={0.8} />
        <Place x={50} y={26} width={166} height={150}>
          <AnimalArtwork animal="cow" />
        </Place>
        <Place x={180} y={76} width={112} height={101}>
          <AnimalArtwork animal="duck" />
        </Place>
      </Cover>
    )
  if (world === 'shapes')
    return (
      <Cover sky="#ebe6f4" ground="#c9bfe0">
        <g transform="rotate(-5 112 130)">
          <Place x={68} y={90} width={88}>
            <ShapeArtwork kind="square" color="#dd9f8a" />
          </Place>
          <Place x={72} y={23} width={80}>
            <ShapeArtwork kind="triangle" color="#8fb38a" />
          </Place>
        </g>
        <Place x={152} y={80} width={100}>
          <ShapeArtwork color="#ecc668" face />
        </Place>
        <Place x={222} y={30} width={46}>
          <ShapeArtwork kind="star" color="#8db7c6" />
        </Place>
      </Cover>
    )
  if (world === 'rhythm')
    return (
      <Cover sky="#f8efcd" ground="#e2cd8e">
        <g transform="translate(64 52) scale(1.2)">
          <Xylophone />
        </g>
        <Note x={38} y={30} color="#b18cb4" />
        <Note x={250} y={26} color="#7f96c2" pair />
      </Cover>
    )
  return null
}
