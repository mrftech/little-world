import { useEffect, useRef, useState, type ComponentType } from 'react'
import {
  Hash,
  House,
  Palette,
  Puzzle,
  Repeat,
  Shapes as ShapesIcon,
  type LucideProps,
} from 'lucide-react'
import { usePlay } from '../app/context'
import { Button } from '../components/ui/button'
import { ControlLabel } from '../components/ui/control-label'
import { Text } from '../components/ui/typography'
import type { ShapeMode, ShapePlace } from '../domain/shapes'

/* The Shape Playground's play-toolbar tool, built like the Garden's and Animals': one
   button names what we are doing, and opens a tray of picture-and-word chips for the
   mode (Play, Match, Build, Count, Pattern) and, in Play, whether the palette offers
   shapes or colours. Any tap outside closes it. */

type Icon = ComponentType<LucideProps>
const MODES: { id: ShapeMode; label: string; bn: string; Icon: Icon }[] = [
  { id: 'play', label: 'Play', bn: 'খেলা', Icon: ShapesIcon },
  { id: 'match', label: 'Match', bn: 'মেলাও', Icon: Puzzle },
  { id: 'build', label: 'Build', bn: 'বানাও', Icon: House },
  { id: 'count', label: 'Count', bn: 'গোনো', Icon: Hash },
  { id: 'pattern', label: 'Pattern', bn: 'নকশা', Icon: Repeat },
]
const PLACES: { id: ShapePlace; label: string; bn: string; Icon: Icon }[] = [
  { id: 'shapes', label: 'Shapes', bn: 'আকার', Icon: ShapesIcon },
  { id: 'colours', label: 'Colours', bn: 'রং', Icon: Palette },
]

export function ShapeTools() {
  const { preferences, setPreferences } = usePlay()
  const bangla = preferences.nameLanguage === 'bn'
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
  const mode = MODES.find((item) => item.id === preferences.shapeMode) ?? MODES[0]
  const ModeIcon = mode.Icon
  return (
    <>
      <Button
        ref={trigger}
        variant="outline"
        className="tray-trigger"
        aria-expanded={open}
        aria-controls="shape-tray"
        aria-label={`Shape tools. Now: ${mode.label}`}
        onClick={() => (open ? close(false) : setOpen(true))}
      >
        <ModeIcon size={20} aria-hidden="true" />
        <ControlLabel>{bangla ? mode.bn : mode.label}</ControlLabel>
      </Button>
      {open && (
        <>
          <div className="tray-scrim" aria-hidden="true" onPointerDown={() => close(true)} />
          <div id="shape-tray" className="animal-tray" role="group" aria-label="Shape tools">
            <Text as="span" variant="support" className="tray-heading">
              What shall we do?
            </Text>
            <div className="tray-places">
              {MODES.map(({ id, label, bn, Icon }) => (
                <Button
                  key={id}
                  ref={id === mode.id ? firstChip : undefined}
                  variant="outline"
                  className="tray-chip"
                  aria-pressed={id === mode.id}
                  onClick={() => {
                    setPreferences({ shapeMode: id })
                    close(true)
                  }}
                >
                  <Icon size={22} aria-hidden="true" />
                  <ControlLabel>{bangla ? bn : label}</ControlLabel>
                </Button>
              ))}
            </div>
            {mode.id === 'play' && (
              <>
                <Text as="span" variant="support" className="tray-heading">
                  What shall we pick from?
                </Text>
                <div className="tray-modes">
                  {PLACES.map(({ id, label, bn, Icon }) => (
                    <Button
                      key={id}
                      variant="outline"
                      className="tray-chip"
                      aria-pressed={preferences.shapePlace === id}
                      onClick={() => {
                        setPreferences({ shapePlace: id })
                        close(true)
                      }}
                    >
                      <Icon size={22} aria-hidden="true" />
                      <ControlLabel>{bangla ? bn : label}</ControlLabel>
                    </Button>
                  ))}
                </div>
              </>
            )}
          </div>
        </>
      )}
    </>
  )
}
