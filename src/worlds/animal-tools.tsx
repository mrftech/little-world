import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentType,
  type CSSProperties,
} from 'react'
import {
  Bird,
  Bug,
  Cat,
  Ear,
  Eye,
  Fish,
  Mountain,
  Palmtree,
  Tractor,
  TreePine,
  Turtle,
  User,
  Users,
  type LucideProps,
} from 'lucide-react'
import { usePlay } from '../app/context'
import { Button } from '../components/ui/button'
import { ControlLabel } from '../components/ui/control-label'
import { Text } from '../components/ui/typography'
import type { HabitatId } from '../domain/animal-catalogue'
import { findPack, packHasCalls, PACKS } from './animal-packs'
import { getFindSnapshot, startFind, stopFind, subscribeFind } from './find'
import { getParadeSnapshot, startParade, stopParade, subscribeParade } from './parade'

/* Animal Discovery's play-toolbar tools, in one place. The toolbar itself only
   shows a single button naming where we are (a picture and a word); tapping it
   opens a small tray of picture-and-word chips for the place and for how to
   look: one friend, together, a watch-along, or finding a sound. The chips are
   large and read by their picture first, so a child who cannot read yet can
   still choose a place. While the tray is open, an invisible layer catches
   stray taps so the scene is not poked by accident, and any tap outside closes
   it. */

type Icon = ComponentType<LucideProps>
type Mode = 'one' | 'together' | 'watch'

const PLACE_ICON: Record<HabitatId, Icon> = {
  farm: Tractor,
  pets: Cat,
  safari: Mountain,
  forest: TreePine,
  jungle: Palmtree,
  birds: Bird,
  sea: Fish,
  bugs: Bug,
  reptiles: Turtle,
}
/** Shorter names keep every chip to one line. */
const CHIP_NAME: Partial<Record<HabitatId, string>> = { jungle: 'Jungle', reptiles: 'Reptiles' }
const chipName = (id: HabitatId, title: string) => CHIP_NAME[id] ?? title

export function AnimalTools() {
  const { preferences, setPreferences, reducedMotion } = usePlay()
  const { running } = useSyncExternalStore(subscribeParade, getParadeSnapshot)
  const { active: finding } = useSyncExternalStore(subscribeFind, getFindSnapshot)
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const firstChip = useRef<HTMLButtonElement>(null)

  // Leaving Animals takes these tools away; a parade or game must not carry on unseen.
  useEffect(
    () => () => {
      stopParade()
      stopFind()
    },
    [],
  )
  // Keyboard users land on the place they are in; closing returns to the trigger.
  useEffect(() => {
    if (open) firstChip.current?.focus({ preventScroll: true })
  }, [open])
  const close = (refocus: boolean) => {
    setOpen(false)
    if (refocus) requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }))
  }

  const pack = findPack(preferences.animalPack)
  const canFind = packHasCalls(pack)
  const mode: Mode = running ? 'watch' : preferences.animalView === 'meadow' ? 'together' : 'one'
  const PackIcon = PLACE_ICON[pack.id]
  const modes: { id: Mode; label: string; Icon: Icon }[] = [
    { id: 'one', label: 'One', Icon: User },
    { id: 'together', label: 'Together', Icon: Users },
    ...(reducedMotion ? [] : [{ id: 'watch' as const, label: 'Watch', Icon: Eye }]),
  ]

  const choosePack = (id: HabitatId) => {
    stopFind()
    stopParade()
    setPreferences({ animalPack: id })
    close(true)
  }
  const chooseMode = (next: Mode) => {
    stopFind()
    if (next === 'watch') {
      // Choosing Watch again ends it.
      if (running) stopParade()
      else {
        // The watch-along shows one friend at a time.
        if (preferences.animalView !== 'one') setPreferences({ animalView: 'one' })
        startParade()
      }
    } else {
      stopParade()
      setPreferences({ animalView: next === 'together' ? 'meadow' : 'one' })
    }
    close(true)
  }
  const chooseFind = () => {
    if (finding) stopFind()
    else {
      stopParade()
      startFind()
    }
    close(true)
  }

  return (
    <>
      <Button
        ref={trigger}
        variant="outline"
        className="tray-trigger"
        aria-expanded={open}
        aria-controls="animal-tray"
        data-parade-toggle=""
        aria-label={`Animal tools. Now: ${pack.title}`}
        onClick={() => (open ? close(false) : setOpen(true))}
      >
        <PackIcon size={20} aria-hidden="true" />
        <ControlLabel>{pack.title}</ControlLabel>
      </Button>
      {open && (
        <>
          <div
            className="tray-scrim"
            aria-hidden="true"
            data-parade-toggle=""
            onPointerDown={() => close(true)}
          />
          <div
            id="animal-tray"
            className="animal-tray"
            role="group"
            aria-label="Animal tools"
            data-parade-toggle=""
          >
            <Text as="span" variant="support" className="tray-heading">
              Where shall we go?
            </Text>
            <div className="tray-places">
              {PACKS.map((place) => {
                const Icon = PLACE_ICON[place.id]
                return (
                  <Button
                    key={place.id}
                    ref={place.id === pack.id ? firstChip : undefined}
                    variant="outline"
                    className="tray-chip"
                    aria-pressed={place.id === pack.id}
                    onClick={() => choosePack(place.id)}
                  >
                    <Icon size={22} aria-hidden="true" />
                    <ControlLabel>{chipName(place.id, place.title)}</ControlLabel>
                  </Button>
                )
              })}
            </div>
            <Text as="span" variant="support" className="tray-heading">
              How shall we look?
            </Text>
            <div
              className="tray-modes"
              style={
                { '--mode-cols': modes.length + (canFind ? 1 : 0) === 3 ? 3 : 2 } as CSSProperties
              }
            >
              {modes.map(({ id, label, Icon }) => (
                <Button
                  key={id}
                  variant="outline"
                  className="tray-chip"
                  aria-pressed={mode === id && !finding}
                  onClick={() => chooseMode(id)}
                >
                  <Icon size={22} aria-hidden="true" />
                  <ControlLabel>{label}</ControlLabel>
                </Button>
              ))}
              {canFind && (
                <Button
                  variant="outline"
                  className="tray-chip"
                  aria-pressed={finding}
                  onClick={chooseFind}
                >
                  <Ear size={22} aria-hidden="true" />
                  <ControlLabel>Find</ControlLabel>
                </Button>
              )}
            </div>
          </div>
        </>
      )}
    </>
  )
}
