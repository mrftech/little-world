import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Ear } from 'lucide-react'
import { usePlay } from '../app/context'
import { Button } from '../components/ui/button'
import { Text } from '../components/ui/typography'
import { WorldSurface } from '../components/world-surface'
import { pickRound, ROUND_COUNT, type ChoiceCount, type Round } from '../domain/find'
import { ANIMAL_NAMES, type AnimalId } from '../domain/rules'
import { CALL_VISIBLE_MS, callCue, greeting } from './animal-data'
import { stopFind } from './find'

/* Find the animal: a mystery call plays on its own and the child finds who
   made it among a few friends. It is an optional, untimed layer: there is no
   score and no wrong answer. Tapping any friend plays that friend's own clip,
   so a mistaken tap is just another hello, and the mystery call then plays
   again. After five rounds it ends on a calm card. */

/** A short breath before the mystery call, so it is not lost in the tap. */
const START_DELAY_MS = 450
/** Long enough for the friend's own clip to finish before the call repeats. */
const RETRY_DELAY_MS = 2600

type Game = {
  id: number
  round: Round
  /** Mystery animals already used, so none repeats before all six are heard. */
  heard: AnimalId[]
  completed: number
  found: boolean
}
type Calling = { id: number; animal: AnimalId }

function begin(choiceCount: ChoiceCount, id: number): Game {
  const round = pickRound(Math.random, [], choiceCount)
  return { id, round, heard: [round.target], completed: 0, found: false }
}
function advance(game: Game, choiceCount: ChoiceCount): Game {
  const round = pickRound(Math.random, game.heard, choiceCount)
  return {
    id: game.id + 1,
    round,
    heard: [...game.heard, round.target],
    completed: game.completed,
    found: false,
  }
}

export function AnimalFind() {
  const { admit, cue, paused, preferences } = usePlay()
  const choiceCount = preferences.findChoices
  const [game, setGame] = useState<Game>(() => begin(choiceCount, 1))
  const [calling, setCalling] = useState<Calling | null>(null)
  const sequence = useRef(0)
  const captionTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const retryTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const { round, found } = game
  const finished = found && game.completed >= ROUND_COUNT

  const latestCue = useRef(cue)
  useEffect(() => {
    latestCue.current = cue
  })
  // Every round opens with the mystery call.
  useEffect(() => {
    if (paused) return
    const start = setTimeout(() => latestCue.current(callCue(round.target)), START_DELAY_MS)
    return () => clearTimeout(start)
  }, [game.id, round.target, paused])
  // Pausing, or Parents opening, ends the game.
  useEffect(() => {
    if (paused) stopFind()
  }, [paused])
  useEffect(
    () => () => {
      clearTimeout(captionTimer.current)
      clearTimeout(retryTimer.current)
    },
    [],
  )

  const hearAgain = () => {
    if (admit()) cue(callCue(round.target))
  }
  const pick = (animal: AnimalId) => {
    if (!admit()) return
    const id = ++sequence.current
    setCalling({ id, animal })
    // The friend's own clip plays whether or not it is the one being sought.
    cue(animal)
    clearTimeout(captionTimer.current)
    captionTimer.current = setTimeout(() => {
      setCalling((current) => (current?.id === id ? null : current))
    }, CALL_VISIBLE_MS)
    if (found) return
    clearTimeout(retryTimer.current)
    if (animal === round.target) {
      setGame({ ...game, found: true, completed: game.completed + 1 })
    } else {
      retryTimer.current = setTimeout(
        () => latestCue.current(callCue(round.target)),
        RETRY_DELAY_MS,
      )
    }
  }
  const next = () => {
    clearTimeout(retryTimer.current)
    setGame(finished ? begin(choiceCount, game.id + 1) : advance(game, choiceCount))
  }

  return (
    <>
      <WorldSurface
        name="Animal Discovery"
        className="animals-surface animals-meadow"
        // A tap on open ground or a key press plays the mystery call again.
        onExplore={hearAgain}
      >
        <div
          className="meadow-field"
          data-find=""
          data-found={found ? '' : undefined}
          data-target={round.target}
          style={
            choiceCount < 6
              ? ({ '--cols': choiceCount, '--meadow-rows': 1 } as CSSProperties)
              : undefined
          }
        >
          {round.choices.map((animal, index) => (
            <Button
              key={animal}
              variant="plain"
              className={[
                'meadow-friend',
                calling?.animal === animal ? 'meadow-calling' : '',
                found && animal === round.target ? 'meadow-found' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              style={{ '--i': index } as CSSProperties}
              aria-label={greeting(animal)}
              onPointerUp={(event) => {
                if (event.button === 0) pick(animal)
              }}
              onClick={(event) => {
                if (event.detail === 0) pick(animal)
              }}
            >
              <span className="meadow-pic">
                <span className="animal-bob" key={calling?.animal === animal ? calling.id : 0}>
                  <img
                    src={`/animals/${animal}.webp`}
                    alt=""
                    width={560}
                    height={500}
                    draggable={false}
                  />
                </span>
              </span>
              <Text as="span" variant="child-word" className="animal-name">
                {ANIMAL_NAMES[animal]}
              </Text>
            </Button>
          ))}
        </div>
        {calling && (
          <Text
            as="span"
            key={calling.id}
            variant="feedback"
            className="animal-feedback"
            aria-hidden="true"
          >
            {greeting(calling.animal)}
          </Text>
        )}
        <div className="scene-card find-prompt">
          {found ? (
            <>
              <Text as="span" variant="feedback">
                {finished ? 'Great listening!' : 'Found it!'}
              </Text>
              <Button
                variant="soft"
                onPointerUp={(event) => {
                  if (event.button === 0) next()
                }}
                onClick={(event) => {
                  if (event.detail === 0) next()
                }}
              >
                {finished ? 'Again' : 'Next'}
              </Button>
            </>
          ) : (
            <>
              <Text as="span" variant="feedback">
                Who says this?
              </Text>
              <Button
                variant="soft"
                size="icon"
                aria-label="Hear it again"
                onPointerUp={(event) => {
                  if (event.button === 0) hearAgain()
                }}
                onClick={(event) => {
                  if (event.detail === 0) hearAgain()
                }}
              >
                <Ear size={22} aria-hidden="true" />
              </Button>
            </>
          )}
        </div>
      </WorldSurface>
      <Text
        variant="support"
        className="sr-only"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {calling
          ? greeting(calling.animal)
          : found
            ? finished
              ? 'Great listening! Choose Again to play another set.'
              : 'Found it! Choose Next for another.'
            : 'Listen. Who says this? Tap the friend you think made the sound, or tap the ear to hear it again.'}
      </Text>
    </>
  )
}
