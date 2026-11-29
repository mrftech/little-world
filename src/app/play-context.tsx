import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { InputBudget, isWorldPath } from '../domain/rules'
import { PlayAudio } from '../services/audio'
import { connectDesktop, isDesktopHost, setDesktopPlaying, setKidMode } from '../services/desktop'
import {
  bindPlayFullscreen,
  exitPlayFullscreen,
  requestPlayFullscreen,
  releasePlayKeyboard,
} from '../services/fullscreen'
import {
  DEFAULTS,
  loadPreferences,
  resetPreferences,
  savePreferences,
  type Preferences,
} from '../services/preferences'

import { DEFAULT_WIND_DOWN_PROMPT, findWorld } from '../worlds/registry'
import { PlayContext, type PlayContextValue, type PauseReason } from './context'

/** The sunset plays in full; with reduced motion a still dusk scene stays just
 * long enough to read the caregiver prompt. Keep in step with wind-down CSS. */
const WIND_DOWN_MS = 5200
const WIND_DOWN_STILL_MS = 3200

export function PlayProvider({ children }: { children: ReactNode }) {
  const location = useLocation()
  const navigate = useNavigate()
  const activePath =
    (location.state as { backgroundLocation?: { pathname?: string } } | null)?.backgroundLocation
      ?.pathname ?? location.pathname
  const [initial] = useState(loadPreferences)
  const [preferences, updatePreferences] = useState(initial.value)
  const [persistent, setPersistent] = useState(initial.persistent)
  const [started, setStarted] = useState(false)
  const [paused, setPaused] = useState<PauseReason>(null)
  const [ending, setEnding] = useState(false)
  const [endingPrompt, setEndingPrompt] = useState(DEFAULT_WIND_DOWN_PROMPT)
  const [audioUnavailable, setAudioUnavailable] = useState(false)
  const [enteringKids, setEnteringKids] = useState(false)
  const [kidModeError, setKidModeError] = useState('')
  const entry = useRef(0)
  const entryPending = useRef(false)
  const [osReduced, setOsReduced] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const audioRef = useRef<PlayAudio | null>(null)
  const [budget] = useState(() => new InputBudget(performance.now()))
  const endingTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const activeTime = useRef(0)
  const reminderShown = useRef(false)
  const getAudio = useCallback(() => {
    audioRef.current ??= new PlayAudio()
    return audioRef.current
  }, [])
  const unlock = useCallback(() => {
    const audio = getAudio()
    audio.setPreferences(preferences.muted, preferences.volume)
    audio.setLanguage(preferences.nameLanguage)
    void audio.unlockFromGesture().then((success) => setAudioUnavailable(!success))
    audio.setEnabled(true)
  }, [getAudio, preferences.muted, preferences.volume, preferences.nameLanguage])
  const pause = useCallback((reason: Exclude<PauseReason, null> = 'manual') => {
    entry.current++
    entryPending.current = false
    setEnteringKids(false)
    setDesktopPlaying(false)
    releasePlayKeyboard()
    audioRef.current?.setEnabled(false)
    setPaused((current) => current ?? reason)
  }, [])
  const enterKids = useCallback(
    async (newSession: boolean) => {
      if (entryPending.current) return false
      const attempt = ++entry.current
      entryPending.current = true
      setEnteringKids(true)
      setKidModeError('')
      try {
        // Native protection is a consequence of entering Kids, never a second
        // switch. Browser fullscreen/audio still run in the original gesture.
        if (isDesktopHost()) await setKidMode(true)
        if (attempt !== entry.current || document.hidden) return false
        unlock()
        void requestPlayFullscreen({ automatic: true })
        setPaused(null)
        if (newSession) {
          setStarted(true)
          setEnding(false)
          activeTime.current = 0
          reminderShown.current = false
        }
        return true
      } catch (error) {
        if (attempt === entry.current)
          setKidModeError(
            error instanceof Error ? error.message : 'Kid Mode could not start. Try again.',
          )
        return false
      } finally {
        if (attempt === entry.current) {
          entryPending.current = false
          setEnteringKids(false)
        }
      }
    },
    [unlock],
  )
  const resume = useCallback(() => enterKids(false), [enterKids])
  const start = useCallback(() => enterKids(true), [enterKids])
  const end = useCallback(() => {
    entry.current++
    entryPending.current = false
    setEnteringKids(false)
    setKidModeError('')
    setDesktopPlaying(false)
    audioRef.current?.setEnabled(false)
    setEnding(true)
    setEndingPrompt(findWorld(activePath.split('/')[2])?.windDownPrompt ?? DEFAULT_WIND_DOWN_PROMPT)
    setPaused(null)
    navigate('/')
    exitPlayFullscreen()
    endingTimer.current = setTimeout(
      () => {
        setEnding(false)
        setStarted(false)
        activeTime.current = 0
        reminderShown.current = false
      },
      osReduced || preferences.reducedMotion ? WIND_DOWN_STILL_MS : WIND_DOWN_MS,
    )
  }, [activePath, navigate, osReduced, preferences.reducedMotion])
  const setPreferences = useCallback(
    (patch: Partial<Preferences>) => {
      const next = { ...preferences, ...patch, schemaVersion: 1 as const }
      setPersistent(savePreferences(next))
      audioRef.current?.setPreferences(next.muted, next.volume)
      audioRef.current?.setLanguage(next.nameLanguage)
      updatePreferences(next)
    },
    [preferences],
  )
  const reset = useCallback(() => {
    setPersistent(resetPreferences())
    updatePreferences({ ...DEFAULTS })
    audioRef.current?.setPreferences(DEFAULTS.muted, DEFAULTS.volume)
    audioRef.current?.setLanguage(DEFAULTS.nameLanguage)
  }, [])
  const openParents = useCallback(() => {
    pause()
    navigate('/parents', { state: { backgroundLocation: location } })
  }, [location, navigate, pause])

  useEffect(bindPlayFullscreen, [])
  useEffect(connectDesktop, [])
  useEffect(() => {
    // Browser Back or another route change can dismiss the initiating view
    // without using its Close button. A late host reply must not reopen it.
    if (entryPending.current) pause()
  }, [location.key, pause])
  useEffect(() => {
    setDesktopPlaying(started && !paused && !ending && isWorldPath(location.pathname))
    return () => setDesktopPlaying(false)
  }, [started, paused, ending, location.pathname])
  useEffect(() => {
    const suspend = () => pause('away')
    window.addEventListener('littleworld:desktop-suspend', suspend)
    return () => window.removeEventListener('littleworld:desktop-suspend', suspend)
  }, [pause])
  useEffect(() => {
    if (!started || paused || ending || !/^\/play(?:\/|$)/.test(location.pathname)) return
    const escape = (event: KeyboardEvent) => {
      // Scene movement and dialogs get first refusal; toolbar/chooser Escape
      // still pauses when Keyboard Lock delivers the key to the application.
      if (event.key !== 'Escape' || event.repeat || event.defaultPrevented) return
      event.preventDefault()
      pause()
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [started, paused, ending, location.pathname, pause])

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const change = () => setOsReduced(media.matches)
    media.addEventListener('change', change)
    return () => media.removeEventListener('change', change)
  }, [])
  useEffect(() => {
    const lostFocus = () => {
      if ((started || entryPending.current) && !ending) pause('away')
    }
    const hidden = () => {
      if (document.hidden) lostFocus()
    }
    let wasFullscreen = !!document.fullscreenElement
    const fullscreen = () => {
      const current = !!document.fullscreenElement
      if (wasFullscreen && !current) lostFocus()
      wasFullscreen = current
    }
    window.addEventListener('blur', lostFocus)
    document.addEventListener('visibilitychange', hidden)
    document.addEventListener('fullscreenchange', fullscreen)
    return () => {
      window.removeEventListener('blur', lostFocus)
      document.removeEventListener('visibilitychange', hidden)
      document.removeEventListener('fullscreenchange', fullscreen)
    }
  }, [pause, started, ending])
  useEffect(() => {
    audioRef.current?.stopAll()
  }, [location.pathname])
  useEffect(() => {
    activeTime.current = 0
    reminderShown.current = false
  }, [preferences.reminderMinutes])
  useEffect(() => {
    if (
      !started ||
      paused ||
      ending ||
      !location.pathname.startsWith('/play/') ||
      !preferences.reminderMinutes ||
      reminderShown.current
    )
      return
    const began = performance.now()
    const remaining = Math.max(0, preferences.reminderMinutes * 60000 - activeTime.current)
    const timer = setTimeout(() => {
      reminderShown.current = true
      pause('reminder')
    }, remaining)
    return () => {
      clearTimeout(timer)
      activeTime.current += performance.now() - began
    }
  }, [started, paused, ending, location.pathname, preferences.reminderMinutes, pause])
  useEffect(
    () => () => {
      audioRef.current?.dispose()
      entry.current++
      audioRef.current = null
      if (endingTimer.current) clearTimeout(endingTimer.current)
    },
    [],
  )

  const value = useMemo<PlayContextValue>(
    () => ({
      started,
      paused,
      ending,
      endingPrompt,
      preferences,
      persistent,
      reducedMotion: osReduced || preferences.reducedMotion,
      deviceReducedMotion: osReduced,
      audioUnavailable,
      enteringKids,
      kidModeError,
      start,
      pause,
      resume,
      end,
      setPreferences,
      reset,
      openParents,
      admit: () => !paused && !ending && !document.hidden && budget.admit(performance.now()),
      cue: (id) => {
        audioRef.current?.requestCue(id)
      },
      playNote: (frequency, instrument) =>
        audioRef.current?.requestNote(frequency, instrument) ?? 'unavailable',
    }),
    [
      started,
      paused,
      ending,
      endingPrompt,
      preferences,
      persistent,
      osReduced,
      audioUnavailable,
      enteringKids,
      kidModeError,
      start,
      pause,
      resume,
      end,
      setPreferences,
      reset,
      openParents,
      budget,
    ],
  )
  return (
    <PlayContext.Provider value={value}>
      <div
        className={[
          'app',
          osReduced || preferences.reducedMotion ? 'reduce-motion' : '',
          preferences.largeTargets ? 'large-targets' : '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {children}
      </div>
    </PlayContext.Provider>
  )
}
