import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { ArrowUpRight, Download, Maximize, Minimize, RefreshCw, Volume2 } from 'lucide-react'
import { useNavigate } from 'react-router'
import { usePlay } from '../app/context'
import {
  closeDesktop,
  isDesktopHost,
  onWindowsBrowser,
  RELEASES_URL,
  WINDOWS_INSTALLER_URL,
} from '../services/desktop'
import { requestPlayFullscreen } from '../services/fullscreen'
import {
  applyOfflineUpdate,
  getOfflineSnapshot,
  retryOffline,
  subscribeOffline,
} from '../services/offline'
import { CaregiverGuide } from './caregiver-guide'
import { KeyboardStatus } from './keyboard-status'
import { ModeControl } from './mode-control'
import { SoundPreview } from './sound-preview'
import { OfflineBadge } from './offline-badge'
import { Button } from './ui/button'
import { ConfirmPanel } from './ui/confirm-panel'
import { Dialog } from './ui/dialog'
import { Field } from './ui/field'
import { findPack, isPackId, PACKS } from '../worlds/animal-packs'
import { Select } from './ui/select'
import { SegmentedControl } from './ui/segmented-control'
import { SettingsSection } from './ui/settings-section'
import { Link } from './ui/link'
import { Slider } from './ui/slider'
import { Switch } from './ui/switch'
import { Tabs } from './ui/tabs'
import { Text } from './ui/typography'

function ScreenMode() {
  const [fullscreen, setFullscreen] = useState(!!document.fullscreenElement)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    const update = () => setFullscreen(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', update)
    return () => document.removeEventListener('fullscreenchange', update)
  }, [])
  if (isDesktopHost() || (!fullscreen && window.matchMedia('(display-mode: fullscreen)').matches))
    return (
      <Text variant="support" className="parent-device-note">
        This app window already fills the screen.
      </Text>
    )
  if (!document.fullscreenEnabled)
    return (
      <Text variant="support" className="parent-device-note">
        Fullscreen is unavailable here. Play still fills the browser window.
      </Text>
    )
  return (
    <>
      <Field
        id="screen-mode"
        label="Screen mode"
        description={
          fullscreen
            ? 'Fullscreen is on. Browser exit controls remain available.'
            : 'Use more screen space for play.'
        }
      >
        <Button
          variant="outline"
          id="screen-mode"
          aria-label={fullscreen ? 'Exit fullscreen' : 'Fullscreen'}
          aria-describedby="screen-mode-description"
          disabled={pending}
          onClick={() => {
            setPending(true)
            setError('')
            const request = fullscreen
              ? document
                  .exitFullscreen()
                  .then(() => true)
                  .catch(() => false)
              : requestPlayFullscreen({ lockKeyboard: false })
            void request
              .then((success) => {
                if (!success)
                  setError('Screen mode could not change. You can keep playing in this window.')
              })
              .finally(() => setPending(false))
          }}
        >
          {fullscreen ? <Minimize size={18} /> : <Maximize size={18} />}
          {pending ? 'Changing…' : fullscreen ? 'Exit fullscreen' : 'Fullscreen'}
        </Button>
      </Field>
      {error && (
        <Text variant="support" role="status">
          {error}
        </Text>
      )}
    </>
  )
}

/** Which build this device is running, so a grown-up can tell whether it is current. */
const VERSION_LABEL = `Version ${__APP_VERSION__}, built ${new Date(
  `${__BUILD_DATE__}T00:00:00`,
).toLocaleDateString('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})} (${__BUILD_ID__})`

function OfflineReadiness() {
  const { state, updateReady, updating } = useSyncExternalStore(
    subscribeOffline,
    getOfflineSnapshot,
  )
  const native = isDesktopHost()
  return (
    <div className="offline-setting">
      <div>
        <OfflineBadge />
        <Text variant="support" role="status">
          {state === 'ready'
            ? native
              ? 'All worlds, sounds and fonts are included with this Windows app.'
              : 'All worlds, sounds and fonts are saved here. Clearing browser data may remove them.'
            : state === 'preparing'
              ? 'Keep this window open while the worlds and sounds are saved.'
              : state === 'unsupported'
                ? import.meta.env.DEV
                  ? 'Offline saving is disabled in this development preview.'
                  : 'This browser cannot prepare offline play. Keep an internet connection.'
                : 'Offline play could not be prepared. Connect to the internet and try again.'}
        </Text>
        {updateReady && (
          <Text variant="support">
            A new version is ready. Update now to reload (this ends the current play), or leave it:
            it applies on the welcome screen once play has ended.
          </Text>
        )}
        <Text variant="support">{VERSION_LABEL}</Text>
      </div>
      {updateReady && (
        <Button variant="soft" disabled={updating} onClick={applyOfflineUpdate}>
          <RefreshCw size={17} aria-hidden="true" />
          {updating ? 'Updating…' : 'Update now'}
        </Button>
      )}
      {state === 'failed' && (
        <Button
          variant="outline"
          onClick={() => {
            void retryOffline()
          }}
        >
          <RefreshCw size={17} />
          Retry
        </Button>
      )}
    </div>
  )
}

/** Offers the installer itself on Windows; elsewhere an .exe is no use, so only the page. */
function WindowsApp() {
  const windows = onWindowsBrowser()
  return (
    <SettingsSection title="Windows app">
      <Text variant="support">
        {windows
          ? 'Adds a stronger keyboard guard. This is an unsigned preview, so Windows may warn you before it installs. It does not update itself.'
          : 'LittleWorld also has an app for Windows computers.'}
      </Text>
      {windows && (
        <Link className="desktop-download-link" href={WINDOWS_INSTALLER_URL}>
          Download for Windows <Download size={17} aria-hidden="true" />
        </Link>
      )}
      <Link className="desktop-download-link" href={RELEASES_URL} target="_blank" rel="noreferrer">
        Versions and install steps <ArrowUpRight size={17} aria-hidden="true" />
      </Link>
    </SettingsSection>
  )
}

export function ParentPanel({ onClose }: { onClose: () => void }) {
  const {
    preferences,
    setPreferences,
    persistent,
    reset,
    end,
    started,
    pause,
    deviceReducedMotion,
    audioUnavailable,
  } = usePlay()
  const [section, setSection] = useState('settings')
  const [confirmReset, setConfirmReset] = useState(false)
  const [feedback, setFeedback] = useState('')
  const resetTrigger = useRef<HTMLButtonElement>(null)
  const focusReset = () => requestAnimationFrame(() => resetTrigger.current?.focus())
  const native = isDesktopHost()
  const navigate = useNavigate()
  return (
    <Dialog
      open
      onClose={() => {
        pause()
        onClose()
      }}
      title="Parent settings"
      onEscapeKeyDown={(event) => {
        if (confirmReset) {
          event.preventDefault()
          setConfirmReset(false)
          focusReset()
        }
      }}
      wide
      description={
        started
          ? 'Parents mode. Play is paused. Changes apply immediately.'
          : 'Parents mode. Changes apply immediately.'
      }
      floatingControl={
        <ModeControl
          onKids={() => {
            if (started) onClose()
            else navigate('/play', { replace: true })
          }}
        />
      }
      footer={
        started || !persistent ? (
          <>
            {!persistent && (
              <Text variant="support" className="storage-warning" role="alert">
                Changes work for now, but this device could not save them. They may be lost when you
                close the app.
              </Text>
            )}
            <div className="parent-panel-footer">
              {started && (
                <Button variant="ghost" onClick={end}>
                  End play
                </Button>
              )}
            </div>
          </>
        ) : undefined
      }
    >
      <Tabs
        label="Parent panel sections"
        value={section}
        onValueChange={(next) => {
          setSection(next)
          setConfirmReset(false)
        }}
        items={[
          {
            value: 'settings',
            label: 'Settings',
            content: (
              <>
                <KeyboardStatus />
                <SettingsSection title="Sound">
                  <Field
                    id="Gentle-sounds"
                    label="Gentle sounds"
                    description="Animal hellos and soft play sounds. No background music."
                  >
                    <Switch
                      id="Gentle-sounds"
                      checked={!preferences.muted}
                      aria-labelledby="Gentle-sounds-label"
                      aria-describedby="Gentle-sounds-description"
                      onCheckedChange={(enabled) => setPreferences({ muted: !enabled })}
                    />
                  </Field>
                  <Field
                    id="volume"
                    label="Sound level"
                    className="volume-setting"
                    description={
                      preferences.muted
                        ? 'Sounds are off. This level will apply when you turn them on.'
                        : 'Adjust play sounds. Your device volume still applies.'
                    }
                  >
                    <div className="volume-control">
                      <Volume2 size={18} aria-hidden="true" />
                      <Slider
                        id="volume"
                        value={Math.round(preferences.volume * 200)}
                        labelledBy="volume-label"
                        describedBy="volume-description"
                        onValueChange={(value) => setPreferences({ volume: value / 200 })}
                      />
                      <Text as="output" variant="support" htmlFor="volume">
                        {Math.round(preferences.volume * 200)}%
                      </Text>
                    </div>
                  </Field>
                  <SoundPreview muted={preferences.muted} volume={preferences.volume} />
                  <Field
                    id="name-language"
                    label="Spoken names"
                    description="Say and show the names in English or Bangla. You can also switch with the EN/BN button at the top of play."
                  >
                    <SegmentedControl
                      id="name-language"
                      label="Spoken names"
                      labelledBy="name-language-label"
                      describedBy="name-language-description"
                      value={preferences.nameLanguage}
                      options={[
                        { value: 'en', label: 'English' },
                        { value: 'bn', label: 'Bangla' },
                      ]}
                      onValueChange={(value) =>
                        setPreferences({ nameLanguage: value === 'bn' ? 'bn' : 'en' })
                      }
                    />
                  </Field>
                  {audioUnavailable && (
                    <Text variant="support" role="status">
                      Sound could not start. You can keep playing quietly; Resume Kid Mode will try
                      again.
                    </Text>
                  )}
                </SettingsSection>
                <SettingsSection title="Animal world">
                  <Field
                    id="animal-place"
                    label="Place to visit"
                    description="Which animal friends are here. The farm has animals with recorded sounds; other places say each animal's name. The Visit button on the play screen moves to the next place."
                  >
                    <Select
                      id="animal-place"
                      value={findPack(preferences.animalPack).id}
                      labelledBy="animal-place-label"
                      describedBy="animal-place-description"
                      options={PACKS.map((pack) => ({
                        value: pack.id,
                        label: `${pack.title} (${pack.friends.length})`,
                      }))}
                      onValueChange={(value) => {
                        if (isPackId(value)) setPreferences({ animalPack: value })
                      }}
                    />
                  </Field>
                  <Field
                    id="animal-view"
                    label="Animals on screen"
                    className="animal-view-setting"
                    description="One friend at a time is calmest and best for the youngest. Together shows up to six friends at once, so older children or brothers and sisters can explore side by side."
                  >
                    <SegmentedControl
                      id="animal-view"
                      label="Animals on screen"
                      labelledBy="animal-view-label"
                      describedBy="animal-view-description"
                      value={preferences.animalView}
                      options={[
                        { value: 'one', label: 'One friend' },
                        { value: 'meadow', label: 'Together' },
                      ]}
                      onValueChange={(value) =>
                        setPreferences({ animalView: value === 'meadow' ? 'meadow' : 'one' })
                      }
                    />
                  </Field>
                </SettingsSection>
                <SettingsSection title="Movement & breaks">
                  <Field
                    id="Bigger-targets"
                    label="Bigger touch targets"
                    description="Give little hands roomier buttons and play pieces across the worlds."
                  >
                    <Switch
                      id="Bigger-targets"
                      checked={preferences.largeTargets}
                      aria-labelledby="Bigger-targets-label"
                      aria-describedby="Bigger-targets-description"
                      onCheckedChange={(value) => setPreferences({ largeTargets: value })}
                    />
                  </Field>
                  <Field
                    id="Less-movement"
                    label="Less movement"
                    description={
                      deviceReducedMotion
                        ? 'Your device already asks for reduced motion. We honor that.'
                        : 'Use quiet, static responses instead of growing and swaying.'
                    }
                  >
                    <Switch
                      id="Less-movement"
                      checked={deviceReducedMotion || preferences.reducedMotion}
                      disabled={deviceReducedMotion}
                      aria-labelledby="Less-movement-label"
                      aria-describedby="Less-movement-description"
                      onCheckedChange={(value) => setPreferences({ reducedMotion: value })}
                    />
                  </Field>
                  <Field
                    id="reminder"
                    label="A gentle break reminder"
                    description="Counts active play only. The reminder pauses play; you decide when to finish."
                  >
                    <Select
                      id="reminder"
                      value={String(preferences.reminderMinutes)}
                      labelledBy="reminder-label"
                      describedBy="reminder-description"
                      options={[
                        { value: '0', label: 'Off' },
                        { value: '10', label: '10 minutes' },
                        { value: '15', label: '15 minutes' },
                        { value: '20', label: '20 minutes' },
                      ]}
                      onValueChange={(value) =>
                        setPreferences({ reminderMinutes: Number(value) as 0 | 10 | 15 | 20 })
                      }
                    />
                  </Field>
                </SettingsSection>
                <SettingsSection title="Device & app">
                  <ScreenMode />
                  <OfflineReadiness />
                  <div className="settings-utility">
                    <Button
                      ref={resetTrigger}
                      variant="ghost"
                      disabled={confirmReset}
                      aria-expanded={confirmReset}
                      onClick={() => {
                        setFeedback('')
                        setConfirmReset(true)
                      }}
                    >
                      Reset preferences
                    </Button>
                    {native && (
                      <Button variant="ghost" onClick={closeDesktop}>
                        Exit LittleWorld
                      </Button>
                    )}
                  </div>
                  {confirmReset && (
                    <ConfirmPanel
                      description={`Reset sound, movement, reminders and the animal choices? Offline files and your current play will stay.${native ? ' Kid Mode will not change.' : ''}`}
                      cancelLabel="Keep settings"
                      confirmLabel="Reset"
                      onCancel={() => {
                        setConfirmReset(false)
                        focusReset()
                      }}
                      onConfirm={() => {
                        reset()
                        setConfirmReset(false)
                        setFeedback('Preferences reset.')
                        focusReset()
                      }}
                    />
                  )}
                  <Text variant="support" role="status" className="setting-message">
                    {feedback}
                  </Text>
                </SettingsSection>
                {!native && <WindowsApp />}
              </>
            ),
          },
          { value: 'guide', label: 'Guide', content: <CaregiverGuide /> },
        ]}
      />
    </Dialog>
  )
}
