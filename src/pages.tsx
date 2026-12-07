import { useEffect, useSyncExternalStore } from 'react'
import {
  ArrowRight,
  Download,
  Heart,
  Leaf,
  RefreshCw,
  ShieldCheck,
  Volume2,
  VolumeX,
  WifiOff,
} from 'lucide-react'
import { useLocation, useNavigate } from 'react-router'
import { usePlay } from './app/context'
import { GardenArtwork, WorldArtwork } from './components/artwork'

import { Button } from './components/ui/button'
import { ControlLabel } from './components/ui/control-label'
import { Link } from './components/ui/link'
import { Text, Heading } from './components/ui/typography'

import { isWorldId, WORLDS } from './domain/rules'
import {
  applyOfflineUpdate,
  getOfflineSnapshot,
  setAutoUpdateAllowed,
  subscribeOffline,
} from './services/offline'
import { onWindowsBrowser, WINDOWS_INSTALLER_URL } from './services/desktop'

import { OfflineBadge } from './components/offline-badge'
import { WindDown } from './components/wind-down'
import { KidModeAction } from './components/kid-mode-action'

export function Welcome() {
  const { start, ending, endingPrompt, started, enteringKids } = usePlay()
  const navigate = useNavigate()
  const location = useLocation()
  const { updateReady, updating } = useSyncExternalStore(subscribeOffline, getOfflineSnapshot)
  // A waiting version applies itself only here, with no session, entry in
  // progress, ending transition, or Parents dialog that a reload could interrupt.
  // The router location here is the page behind Parents, so read the real one.
  const idle = !started && !ending && !enteringKids && window.location.pathname !== '/parents'
  useEffect(() => {
    setAutoUpdateAllowed(idle)
    return () => setAutoUpdateAllowed(false)
  }, [idle])
  const begin = () => {
    const world = location.pathname.split('/')[2]
    navigate(isWorldId(world) ? `/play/${world}` : '/play')
  }
  if (ending) return <WindDown prompt={endingPrompt} />
  return (
    <main id="main-content" className="welcome-page">
      <section className="hero-section" aria-labelledby="welcome-title">
        <div className="hero-copy">
          <Heading as="h1" variant="display" id="welcome-title">
            Big discoveries.
            <br />
            <span>
              Little hands.
              <svg viewBox="0 0 420 18" aria-hidden="true">
                <path d="M3 12Q183-3 415 8M39 16q200-9 342-2" />
              </svg>
            </span>
          </Heading>
          <Text className="hero-description">
            A calm little playground to touch, tap, and wonder.
            <br className="desktop-break" /> No rules to follow. Just room to grow.
          </Text>
          <KidModeAction
            action="start"
            label="Let's play"
            size="large"
            className="start-button"
            onEntered={begin}
          />
          <Text variant="support" className="start-note">
            <span className="note-dot" /> Made for ages 2–5 <span className="note-divider">·</span>{' '}
            Best with you nearby
          </Text>
        </div>
        <div className="hero-illustration">
          <GardenArtwork />
        </div>
      </section>
      <section className="world-preview-section" aria-labelledby="preview-heading">
        <div className="section-intro">
          <div>
            <Heading as="h2" id="preview-heading">
              Small worlds. Wonderful possibilities.
            </Heading>
          </div>
          <Text>Four gentle ways to explore, at their own pace.</Text>
        </div>
        <div className="world-preview-grid">
          {WORLDS.map((world) => (
            <article className={`world-preview-card card-${world.color}`} key={world.id}>
              <div className="preview-art">
                <WorldArtwork world={world.id} />
              </div>
              <div className="preview-copy">
                <Heading as="h3" variant="action">
                  {world.title}
                </Heading>
                <Text>{world.subtitle}</Text>
              </div>
              {/* Covers the card, so the heading keeps its place in the page outline. */}
              <Button
                variant="plain"
                className="preview-play"
                aria-label={`Play ${world.title}`}
                disabled={enteringKids}
                onClick={() => {
                  void start().then((entered) => {
                    if (entered) navigate(`/play/${world.id}`)
                  })
                }}
              />
            </article>
          ))}
        </div>
      </section>
      <div className="reassurance-strip">
        <span>
          <Leaf size={17} /> Calm by design
        </span>
        <span>
          <ShieldCheck size={17} /> No ads or accounts
        </span>
        <span>
          <WifiOff size={17} /> A little world, even offline
        </span>
        <span>
          <Heart size={17} /> Made for exploring together
        </span>
      </div>
      <footer className="site-footer">
        <Text>Wonder comes naturally. We just make a little room for it.</Text>
        <div className="footer-actions">
          {onWindowsBrowser() && (
            <Button asChild variant="outline">
              <Link href={WINDOWS_INSTALLER_URL}>
                <Download size={17} aria-hidden="true" /> Download for Windows
              </Link>
            </Button>
          )}
          <OfflineBadge />
        </div>
      </footer>
      {updateReady && (
        <div className="update-notice" role="status">
          <Text variant="support">
            <RefreshCw size={15} aria-hidden="true" />{' '}
            {updating ? 'Updating LittleWorld…' : 'A new version of LittleWorld is ready.'}
          </Text>
          <Button variant="soft" disabled={updating} onClick={applyOfflineUpdate}>
            Update now
          </Button>
        </div>
      )}
    </main>
  )
}

export function Chooser() {
  const navigate = useNavigate()
  return (
    <main id="main-content" className="chooser-page">
      <div className="chooser-heading">
        <Heading as="h1">Where shall we wander?</Heading>
        <Text>Pick a little world. Make it your own.</Text>
      </div>
      <div className="chooser-grid">
        {WORLDS.map((world) => (
          <Button
            variant="plain"
            key={world.id}
            className={`chooser-card card-${world.color}`}
            onClick={() => navigate(`/play/${world.id}`)}
          >
            <div className="chooser-art">
              <WorldArtwork world={world.id} />
            </div>
            <div className="chooser-card-copy">
              <Heading as="h2" variant="action">
                {world.title}
              </Heading>
              <Text>{world.subtitle}</Text>
              <span className="world-enter" aria-hidden="true">
                <ArrowRight size={23} />
              </span>
            </div>
          </Button>
        ))}
      </div>
      <div className="chooser-bottom">
        <Leaf size={18} />
        <Text>No hurry. No right answers. Just play.</Text>
      </div>
    </main>
  )
}

export { ParentPanel as Parents } from './components/parent-panel'

export function NotFound() {
  const { started } = usePlay()
  const navigate = useNavigate()
  return (
    <main id="main-content" className="not-found">
      <Leaf size={52} strokeWidth={1.2} />
      <Heading as="h1">This path is still growing.</Heading>
      <Text>Let's wander back to somewhere familiar.</Text>
      <Button onClick={() => navigate(started ? '/play' : '/')}>
        Back to our little world <ArrowRight size={20} />
      </Button>
    </main>
  )
}

export function SoundButton() {
  const { preferences, setPreferences } = usePlay()
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={preferences.muted ? 'Unmute sound' : 'Mute sound'}
      aria-pressed={preferences.muted}
      onClick={() => setPreferences({ muted: !preferences.muted })}
    >
      {preferences.muted ? <VolumeX size={21} /> : <Volume2 size={21} />}
    </Button>
  )
}

/** Switch the spoken names between English and Bangla from the play toolbar. */
export function LanguageButton() {
  const { preferences, setPreferences } = usePlay()
  const bangla = preferences.nameLanguage === 'bn'
  return (
    <Button
      variant="ghost"
      size="icon"
      className="language-button"
      aria-label={
        bangla
          ? 'Spoken names: Bangla. Switch to English'
          : 'Spoken names: English. Switch to Bangla'
      }
      onClick={() => setPreferences({ nameLanguage: bangla ? 'en' : 'bn' })}
    >
      <ControlLabel>{bangla ? 'BN' : 'EN'}</ControlLabel>
    </Button>
  )
}
