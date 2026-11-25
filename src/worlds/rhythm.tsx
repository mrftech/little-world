import { useEffect, useRef, useState } from 'react'
import { Bell, Drum, Sparkles } from 'lucide-react'
import { usePlay } from '../app/context'
import { Button } from '../components/ui/button'
import { ControlLabel } from '../components/ui/control-label'
import { Text } from '../components/ui/typography'
import { WorldSurface } from '../components/world-surface'
import type { RhythmInstrument } from '../services/audio'
import type { Point } from '../domain/rules'

const NOTES = [
  { note: 'C4', frequency: 261.63, color: '#d97757', label: 'Do' },
  { note: 'D4', frequency: 293.66, color: '#e2984a', label: 'Re' },
  { note: 'E4', frequency: 329.63, color: '#e6b345', label: 'Mi' },
  { note: 'G4', frequency: 392, color: '#7ea882', label: 'So' },
  { note: 'A4', frequency: 440, color: '#659eb5', label: 'La' },
  { note: 'C5', frequency: 523.25, color: '#7e8bc4', label: 'Do' },
  { note: 'D5', frequency: 587.33, color: '#9b84b8', label: 'Re' },
  { note: 'E5', frequency: 659.25, color: '#c97b98', label: 'Mi' },
] as const

const INSTRUMENTS: {
  id: RhythmInstrument
  label: string
  Icon: typeof Drum
}[] = [
  { id: 'marimba', label: 'Marimba', Icon: Drum },
  { id: 'kalimba', label: 'Kalimba', Icon: Sparkles },
  { id: 'chimes', label: 'Chimes', Icon: Bell },
]

export function Rhythm() {
  const { admit, playNote: playAudioNote, reducedMotion, paused } = usePlay()
  const [instrument, setInstrument] = useState<RhythmInstrument>('marimba')
  const [active, setActive] = useState<{ index: number; id: number } | null>(null)
  const [announcement, setAnnouncement] = useState('')
  const [echoState, setEchoState] = useState<'idle' | 'listening' | 'your-turn'>('idle')
  const noteSequence = useRef(0)
  const keyboardNote = useRef(0)
  const activeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const echoTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const echoResetTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const echoSequence = useRef(0)
  const echoCancelled = useRef(false)

  const playNote = (index: number, selectedInstrument = instrument, fromEcho = false) => {
    if (!admit()) return false
    const note = NOTES[index % NOTES.length]!
    playAudioNote(note.frequency, selectedInstrument)
    const id = ++noteSequence.current
    setActive({ index, id })
    setAnnouncement(
      `${note.note}, ${INSTRUMENTS.find((item) => item.id === selectedInstrument)?.label}`,
    )
    if (!fromEcho && !echoCancelled.current && echoState === 'your-turn') {
      echoCancelled.current = true
      setEchoState('idle')
      setAnnouncement('A tune of your own — lovely. Shall we take turns again?')
    }
    clearTimeout(activeTimer.current)
    activeTimer.current = setTimeout(() => {
      setActive((current) => (current?.id === id ? null : current))
    }, 140)
    return true
  }

  const explore = (point?: Point) => {
    const index = point
      ? Math.min(NOTES.length - 1, Math.floor(point.x * NOTES.length))
      : keyboardNote.current++ % NOTES.length
    playNote(index)
  }

  const selectInstrument = (selected: RhythmInstrument) => {
    clearTimeout(echoTimer.current)
    echoTimer.current = undefined
    echoCancelled.current = true
    setEchoState('idle')
    setInstrument(selected)
    playNote(3, selected, true)
  }

  const startEcho = () => {
    clearTimeout(echoTimer.current)
    echoCancelled.current = false
    setEchoState('listening')
    setAnnouncement('Listen to a little tune, then take a turn.')
    const phrases = [
      [3, 5],
      [5, 4],
      [4, 3],
    ] as const
    const phrase = phrases[echoSequence.current++ % phrases.length]!
    if (!playNote(phrase[0], instrument, true)) {
      setEchoState('idle')
      return
    }
    echoTimer.current = setTimeout(() => {
      playNote(phrase[1], instrument, true)
      echoTimer.current = setTimeout(() => {
        echoTimer.current = undefined
        setEchoState('your-turn')
        setAnnouncement('Your turn. Any notes make a tune.')
      }, 650)
    }, 650)
  }

  useEffect(() => {
    return () => {
      clearTimeout(activeTimer.current)
      clearTimeout(echoTimer.current)
      clearTimeout(echoResetTimer.current)
    }
  }, [])
  useEffect(() => {
    if (!paused) return
    clearTimeout(echoTimer.current)
    echoTimer.current = undefined
    echoCancelled.current = true
    const sequenceAtPause = echoSequence.current
    echoResetTimer.current = setTimeout(() => {
      if (echoSequence.current === sequenceAtPause) setEchoState('idle')
    }, 0)
  }, [paused])
  const visibleEchoState = paused ? 'idle' : echoState

  return (
    <>
      <WorldSurface name="Rhythm Room" className="rhythm-surface" onExplore={explore}>
        <div
          className="rhythm-instruments"
          role="group"
          aria-label="Choose an instrument or take turns making a tune"
        >
          {INSTRUMENTS.map(({ id, label, Icon }) => (
            <Button
              variant="plain"
              key={id}
              className={`rhythm-instrument ${instrument === id ? 'rhythm-instrument-active' : ''}`}
              aria-pressed={instrument === id}
              onPointerUp={(event) => {
                if (event.button === 0) selectInstrument(id)
              }}
              onClick={(event) => {
                if (event.detail === 0) selectInstrument(id)
              }}
            >
              <Icon size={19} aria-hidden="true" />
              <ControlLabel>{label}</ControlLabel>
            </Button>
          ))}
          <Button
            variant="plain"
            className={`rhythm-instrument rhythm-echo-button ${visibleEchoState !== 'idle' ? 'rhythm-instrument-active' : ''}`}
            aria-pressed={visibleEchoState !== 'idle'}
            onPointerUp={(event) => {
              if (event.button === 0) startEcho()
            }}
            onClick={(event) => {
              if (event.detail === 0) startEcho()
            }}
          >
            <Sparkles size={19} aria-hidden="true" />
            <ControlLabel>Take turns</ControlLabel>
          </Button>
        </div>
        {visibleEchoState !== 'idle' && (
          <Text variant="support" className="rhythm-echo-prompt" aria-hidden="true">
            {visibleEchoState === 'listening'
              ? 'Listen, then it’s your turn'
              : 'Your turn — any notes!'}
          </Text>
        )}

        <div className="rhythm-bars" role="group" aria-label="Play a musical note">
          {NOTES.map((note, index) => (
            <Button
              variant="plain"
              key={note.note}
              className={`rhythm-bar ${
                active?.index === index && !reducedMotion
                  ? active.id % 2 === 0
                    ? 'rhythm-bar-pulse-a'
                    : 'rhythm-bar-pulse-b'
                  : ''
              }`}
              style={{ height: `${100 - index * 5.5}%`, backgroundColor: note.color }}
              aria-label={`Play ${note.note}, ${note.label}`}
              onPointerUp={(event) => {
                if (event.button === 0) playNote(index)
              }}
              onClick={(event) => {
                if (event.detail === 0) playNote(index)
              }}
            >
              <span className="rhythm-bar-mark" aria-hidden="true" />
              <ControlLabel>{note.label}</ControlLabel>
            </Button>
          ))}
        </div>
      </WorldSurface>
      <Text
        variant="support"
        className="sr-only"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {announcement ||
          'Tap a colorful note bar, tap an empty spot, or press a key to play a gentle note.'}
      </Text>
    </>
  )
}
