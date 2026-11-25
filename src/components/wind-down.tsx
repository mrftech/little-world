import { Heading, Text } from './ui/typography'

const STARS = [
  { x: 12, y: 16, delay: 2.0 },
  { x: 27, y: 9, delay: 2.5 },
  { x: 41, y: 21, delay: 2.2 },
  { x: 56, y: 8, delay: 2.9 },
  { x: 68, y: 26, delay: 2.4 },
  { x: 88, y: 12, delay: 2.7 },
  { x: 93, y: 31, delay: 3.1 },
  { x: 6, y: 36, delay: 3.0 },
]

/** The shared end-of-play scene: the sun sets on whichever world was open.
 * It knows nothing about individual worlds beyond the prompt it is given, so
 * new worlds get the same goodbye by supplying a prompt in the registry. */
export function WindDown({ prompt }: { prompt: string }) {
  return (
    <main id="main-content" className="wind-down">
      <div className="wind-down-scene" aria-hidden="true">
        <div className="wind-down-dusk" />
        {STARS.map((star) => (
          <span
            key={`${star.x}-${star.y}`}
            className="wind-down-star"
            style={{ left: `${star.x}%`, top: `${star.y}%`, animationDelay: `${star.delay}s` }}
          />
        ))}
        <svg className="wind-down-sun" viewBox="0 0 120 120" fill="none">
          <circle cx="60" cy="60" r="38" fill="#f3c66f" />
          <path
            d="M44 58q5 5 10 0m12 0q5 5 10 0"
            stroke="#796738"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path d="M53 71q7 6 14 0" stroke="#796738" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        <svg className="wind-down-moon" viewBox="0 0 120 120" fill="none">
          <path d="M78 14a48 48 0 1 0 28 76A40 40 0 0 1 78 14Z" fill="#fbf1c9" />
          <path d="M52 62q5 5 10 0" stroke="#a89a62" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M50 78q8 6 16 0" stroke="#a89a62" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        <svg
          className="wind-down-hills"
          viewBox="0 0 1600 400"
          preserveAspectRatio="none"
          fill="none"
        >
          <path d="M0 150Q420 20 860 130T1600 90V400H0Z" fill="#a9c98a" />
          <path d="M0 270Q560 150 1040 250T1600 200V400H0Z" fill="#86b074" />
        </svg>
      </div>
      <div className="wind-down-copy">
        <Heading as="h1">The little world is going to sleep.</Heading>
        <Text>{prompt}</Text>
      </div>
    </main>
  )
}
