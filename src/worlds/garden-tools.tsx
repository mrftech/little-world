import { useEffect, useRef, useState, type ComponentType } from 'react'
import {
  Apple,
  Carrot,
  Flower,
  Shovel,
  Sprout,
  TreeDeciduous,
  User,
  Users,
  type LucideProps,
} from 'lucide-react'
import { usePlay } from '../app/context'
import { Button } from '../components/ui/button'
import { ControlLabel } from '../components/ui/control-label'
import { Text } from '../components/ui/typography'
import { findGardenPack, GARDEN_PACKS, type GardenPlaceId } from './garden-packs'

/* The Garden's play-toolbar tools, built like Animal Discovery's: one button names
   where we are, and opens a tray of picture-and-word chips for the place (flowers,
   veg patch...) and for how to look: One, Together, or Plant. While the tray is
   open an invisible layer catches stray taps, and any tap outside closes it. */

type Icon = ComponentType<LucideProps>
type Mode = 'one' | 'together' | 'plant'

const PLACE_ICON: Record<GardenPlaceId, Icon> = {
  flowers: Flower,
  veg: Carrot,
  fruit: Apple,
  trees: TreeDeciduous,
  things: Shovel,
}
/** Shorter names keep every chip to one line. */
const CHIP_NAME: Partial<Record<GardenPlaceId, string>> = { things: 'Things' }
const MODES: { id: Mode; label: string; Icon: Icon }[] = [
  { id: 'one', label: 'One', Icon: User },
  { id: 'together', label: 'Together', Icon: Users },
  { id: 'plant', label: 'Plant', Icon: Sprout },
]

export function GardenTools() {
  const { preferences, setPreferences } = usePlay()
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const firstChip = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (open) firstChip.current?.focus({ preventScroll: true })
  }, [open])
  const close = (refocus: boolean) => {
    setOpen(false)
    if (refocus) requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }))
  }
  const pack = findGardenPack(preferences.gardenPlace)
  const PackIcon = PLACE_ICON[pack.id]
  return (
    <>
      <Button
        ref={trigger}
        variant="outline"
        className="tray-trigger"
        aria-expanded={open}
        aria-controls="garden-tray"
        aria-label={`Garden tools. Now: ${pack.title}`}
        onClick={() => (open ? close(false) : setOpen(true))}
      >
        <PackIcon size={20} aria-hidden="true" />
        <ControlLabel>{CHIP_NAME[pack.id] ?? pack.title}</ControlLabel>
      </Button>
      {open && (
        <>
          <div className="tray-scrim" aria-hidden="true" onPointerDown={() => close(true)} />
          <div id="garden-tray" className="animal-tray" role="group" aria-label="Garden tools">
            <Text as="span" variant="support" className="tray-heading">
              What shall we see?
            </Text>
            <div className="tray-places">
              {GARDEN_PACKS.map((place) => {
                const Icon = PLACE_ICON[place.id]
                return (
                  <Button
                    key={place.id}
                    ref={place.id === pack.id ? firstChip : undefined}
                    variant="outline"
                    className="tray-chip"
                    aria-pressed={place.id === pack.id}
                    onClick={() => {
                      setPreferences({ gardenPlace: place.id })
                      close(true)
                    }}
                  >
                    <Icon size={22} aria-hidden="true" />
                    <ControlLabel>{CHIP_NAME[place.id] ?? place.title}</ControlLabel>
                  </Button>
                )
              })}
            </div>
            <Text as="span" variant="support" className="tray-heading">
              How shall we look?
            </Text>
            <div className="tray-modes">
              {MODES.map(({ id, label, Icon }) => (
                <Button
                  key={id}
                  variant="outline"
                  className="tray-chip"
                  aria-pressed={preferences.gardenView === id}
                  onClick={() => {
                    setPreferences({ gardenView: id })
                    close(true)
                  }}
                >
                  <Icon size={22} aria-hidden="true" />
                  <ControlLabel>{label}</ControlLabel>
                </Button>
              ))}
            </div>
          </div>
        </>
      )}
    </>
  )
}
