import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { ChevronRight } from 'lucide-react'
import { usePlay } from '../app/context'
import { Button } from '../components/ui/button'
import { ControlLabel } from '../components/ui/control-label'
import { Text } from '../components/ui/typography'
import { WorldSurface } from '../components/world-surface'
import { CALL_VISIBLE_MS } from './animal-data'
import type { Friend, Group } from './animal-packs'

/* The meadow view, for older children and brothers and sisters sharing one screen.
   A small named group of friends (the furry pets, the big swimmers) stands together,
   all in view at once with nothing to scroll, so two children can point and take
   turns with a grown-up. It stays calm: nothing moves on its own, only one friend
   speaks at a time. One clearly
   labelled button brings the next group; the groups come round again. */

type Calling = { id: number; animal: Friend }

/** Names this long (Hippopotamus, Caterpillar) get a wider cell on a phone. */
const LONG_WORD = 10
const isLong = (friends: readonly Friend[], garden: boolean) =>
  friends.some(
    (friend) =>
      friend.name.split(' ').some((word) => word.length >= (garden ? LONG_WORD - 1 : LONG_WORD)) ||
      // Garden pictures such as Seed packet are as wide as one long word.
      (garden && friend.name.length >= LONG_WORD + 1),
  )

/** `garden` swaps the wording for the Garden's pictures, which are things, not animals. */
export function AnimalMeadow({
  pack,
  garden = false,
}: {
  pack: { friends: readonly Friend[]; groups: readonly Group[] }
  garden?: boolean
}) {
  const { admit, cue } = usePlay()
  const [groupIndex, setGroupIndex] = useState(0)
  const [calling, setCalling] = useState<Calling | null>(null)
  const sequence = useRef(0)
  const cursor = useRef(0)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const groups = pack.groups
  const group = groups[groupIndex % groups.length]
  const friends = group.friends
  const next = groups[(groupIndex + 1) % groups.length]
  const twoLine = friends.some((friend) => friend.name.includes(' '))

  const call = (animal: Friend) => {
    if (!admit()) return
    const id = ++sequence.current
    setCalling({ id, animal })
    cue(animal.id)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      setCalling((current) => (current?.id === id ? null : current))
    }, CALL_VISIBLE_MS)
  }
  // A key press or a tap on open meadow calls the next friend in turn.
  const callNext = () => {
    call(friends[cursor.current % friends.length])
    cursor.current += 1
  }
  const nextGroup = () => {
    setGroupIndex((value) => (value + 1) % groups.length)
    cursor.current = 0
    setCalling(null)
  }

  useEffect(() => {
    for (const friend of pack.friends) new Image().src = `/animals/${friend.id}.webp`
    return () => clearTimeout(timer.current)
  }, [pack])

  // Three or fewer friends stand in one row; more go in two rows (three across).
  const style = {
    '--count': friends.length,
    '--cols-land': friends.length,
    ...(friends.length <= 3 ? { '--meadow-rows': 1 } : {}),
    // On a phone a long name makes the group two across, so six need three rows.
    '--rows-long': Math.ceil(friends.length / 2),
  } as CSSProperties
  return (
    <>
      <WorldSurface
        name={garden ? 'Magic Garden' : 'Animal Discovery'}
        className={`animals-surface animals-meadow meadow-grouped ${twoLine ? 'meadow-two-line' : ''}`}
        onExplore={callNext}
      >
        <div
          className={`meadow-field ${isLong(friends, garden) ? 'meadow-long' : ''}`}
          style={style}
          key={group.title}
        >
          {friends.map((animal, index) => (
            <Button
              key={animal.id}
              variant="plain"
              className={`meadow-friend ${calling?.animal.id === animal.id ? 'meadow-calling' : ''}`}
              style={{ '--i': index } as CSSProperties}
              aria-label={animal.greeting}
              onPointerUp={(event) => {
                if (event.button === 0) call(animal)
              }}
              onClick={(event) => {
                if (event.detail === 0) call(animal)
              }}
            >
              <span className="meadow-pic">
                <span
                  className="animal-bob"
                  key={calling?.animal.id === animal.id ? calling.id : 0}
                >
                  <img
                    src={`/animals/${animal.id}.webp`}
                    alt=""
                    width={560}
                    height={500}
                    draggable={false}
                  />
                </span>
              </span>
              <Text as="span" variant="child-word" className="animal-name">
                {animal.name}
              </Text>
            </Button>
          ))}
        </div>
        {groups.length > 1 && (
          <div className="meadow-groupbar">
            <Text as="span" variant="support" className="meadow-group-title">
              {group.title}
            </Text>
            <div className="meadow-dots" aria-hidden="true">
              {groups.map((other, index) => (
                <span
                  key={other.title}
                  className={
                    index === groupIndex % groups.length
                      ? 'animal-dot animal-dot-current'
                      : 'animal-dot'
                  }
                />
              ))}
            </div>
            <Button
              variant="outline"
              className="meadow-next"
              aria-label={`${garden ? 'Next group' : 'Next friends'}: ${next.title}`}
              onClick={nextGroup}
            >
              <ControlLabel>Next</ControlLabel>
              <ChevronRight size={18} aria-hidden="true" />
            </Button>
          </div>
        )}
        {calling && (
          <Text
            as="span"
            key={calling.id}
            variant="feedback"
            className="animal-feedback"
            aria-hidden="true"
          >
            {calling.animal.greeting}
          </Text>
        )}
      </WorldSurface>
      <Text
        variant="support"
        className="sr-only"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {calling
          ? `${calling.animal.greeting}`
          : `${group.title}: ${friends.length} ${garden ? 'pictures' : 'animal friends'} are here${groups.length > 1 ? `, group ${(groupIndex % groups.length) + 1} of ${groups.length}. Use Next for the next group` : ''}. Tap one to hear it, or press a key for the next one.`}
      </Text>
    </>
  )
}
