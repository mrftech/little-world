import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Grid2X2, Leaf, Pause, RotateCcw } from 'lucide-react'
import {
  BrowserRouter,
  Routes,
  Route,
  useLocation,
  useNavigate,
  useParams,
  type Location,
} from 'react-router'
import { PlayProvider } from './play-context'
import { usePlay } from './context'
import { BrandMark } from '../components/artwork'
import { ModeControl } from '../components/mode-control'
import { KidModeAction } from '../components/kid-mode-action'
import { Button } from '../components/ui/button'
import { ControlLabel } from '../components/ui/control-label'
import { Dialog } from '../components/ui/dialog'
import { Link } from '../components/ui/link'
import { Text, Heading } from '../components/ui/typography'
import { Chooser, LanguageButton, NotFound, Parents, SoundButton, Welcome } from '../pages'
import { isWorldPath } from '../domain/rules'
import { findWorld, WORLD_REGISTRY } from '../worlds/registry'
import { requestPlayFullscreen } from '../services/fullscreen'

function Header({ playing }: { playing: boolean }) {
  const { pause, started } = usePlay()
  const navigate = useNavigate()
  return (
    <header className={`site-header ${playing ? 'play-header' : ''}`}>
      <div className="brand">
        <BrandMark />
        <div className="wordmark">
          little<span>world</span>
        </div>
      </div>
      <div className="header-right">
        {playing && (
          <>
            <Button
              variant="ghost"
              onClick={() => navigate('/play')}
              aria-label="Choose another world"
            >
              <Grid2X2 size={20} />
              <ControlLabel className="control-label">Our worlds</ControlLabel>
            </Button>
            <LanguageButton />
            <SoundButton />
            {started && (
              <Button variant="ghost" size="icon" onClick={() => pause()} aria-label="Pause play">
                <Pause size={21} />
              </Button>
            )}
          </>
        )}
      </div>
    </header>
  )
}

function PlayScreen() {
  const { worldId } = useParams()
  const { started, paused, audioUnavailable, pause } = usePlay()
  const [revision, setRevision] = useState(0)
  const navigate = useNavigate()
  const world = findWorld(worldId)
  if (!world) return <NotFound />
  if (!started) return <Welcome />
  const Scene = world.Scene
  const Tools = world.Tools
  return (
    <main
      id="main-content"
      className={`play-page immersive-play world-${worldId} ${paused ? 'is-paused' : ''}`}
    >
      <Heading as="h1" className="sr-only">
        {world.title}
      </Heading>
      <Text className="sr-only" id="world-instructions">
        {world.hint} Press Escape to pause and reach the play controls.
      </Text>
      <div className="play-world-wrapper" inert={!!paused} key={`${worldId}-${revision}`}>
        <Scene />
      </div>
      <div className="play-toolbar" role="group" aria-label="Play controls">
        <div className="play-toolbar-left">
          <Button
            variant="outline"
            className="world-selector"
            onClick={() => navigate('/play')}
            aria-label="Choose another world"
          >
            <Grid2X2 size={18} />
            <ControlLabel>{world.shortName}</ControlLabel>
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="restart-world"
            aria-label={`Restart ${world.title}`}
            onClick={() => setRevision((value) => value + 1)}
          >
            <RotateCcw size={20} />
          </Button>
          {Tools && <Tools />}
        </div>
        <div className="play-toolbar-right">
          <LanguageButton />
          <SoundButton />
          <Button variant="ghost" size="icon" onClick={() => pause()} aria-label="Pause play">
            <Pause size={21} />
          </Button>
        </div>
      </div>
      <nav className="world-dock" aria-label="Play worlds">
        {WORLD_REGISTRY.map((item) => {
          const Icon = item.Icon
          return (
            <Button
              variant="plain"
              key={item.id}
              type="button"
              className={item.id === worldId ? 'dock-world dock-world-active' : 'dock-world'}
              aria-label={item.title}
              aria-current={item.id === worldId ? 'page' : undefined}
              onClick={() => {
                void requestPlayFullscreen({ automatic: true })
                if (item.id === worldId) setRevision((value) => value + 1)
                else navigate(`/play/${item.id}`)
              }}
            >
              <Icon size={23} />
              <ControlLabel>{item.shortName}</ControlLabel>
            </Button>
          )
        })}
      </nav>
      {audioUnavailable && (
        <Text role="status" className="sr-only">
          Sound couldn’t start. You can keep playing quietly.
        </Text>
      )}
    </main>
  )
}

function PauseScreen() {
  const { paused, resume, enteringKids } = usePlay()
  const navigate = useNavigate()
  const resumeFocus = useRef<HTMLButtonElement>(null)
  return (
    <Dialog
      open
      onClose={() => {
        void resume()
      }}
      variant="pause"
      floatingControl={<ModeControl />}
      initialFocus={resumeFocus}
      dismissible={false}
      onEscapeKeyDown={(event) => {
        event.preventDefault()
        if (event.repeat || event.isComposing || enteringKids || document.hidden) return
        void resume()
      }}
      icon={<Leaf size={33} strokeWidth={1.3} />}
      title={paused === 'reminder' ? 'Time for a little break?' : 'Take your time.'}
      description={
        paused === 'reminder'
          ? 'A whole world is waiting outside, too. You decide when to finish.'
          : 'Your little world is right here when you’re ready.'
      }
    >
      <KidModeAction
        action="resume"
        label="Keep exploring"
        size="large"
        aria-keyshortcuts="Escape"
        autoFocus
        ref={resumeFocus}
      />
      <Text variant="support" className="pause-keyboard-hint">
        Esc to keep exploring
      </Text>
      <div className="pause-secondary">
        <Button
          variant="ghost"
          disabled={enteringKids}
          onClick={() => {
            void resume().then((entered) => {
              if (entered) navigate('/play')
            })
          }}
        >
          Our worlds
        </Button>
      </div>
    </Dialog>
  )
}

function Shell() {
  const location = useLocation()
  const navigate = useNavigate()
  const { started, paused, ending } = usePlay()
  const isParents = location.pathname === '/parents'
  const wasEnding = useRef(false)
  useEffect(() => {
    if (wasEnding.current && !ending && !isParents)
      requestAnimationFrame(() => document.querySelector<HTMLElement>('.start-button')?.focus())
    wasEnding.current = ending
  }, [ending, isParents])
  const state = location.state as { backgroundLocation?: Location } | null
  const background = state?.backgroundLocation
  const validBackground =
    background &&
    (background.pathname === '/' ||
      background.pathname === '/play' ||
      isWorldPath(background.pathname))
      ? background
      : undefined
  const visibleLocation = isParents ? (validBackground ?? '/') : location
  const visiblePath =
    typeof visibleLocation === 'string' ? visibleLocation : visibleLocation.pathname
  const playing = started && visiblePath.startsWith('/play')
  const inWorld = started && isWorldPath(visiblePath)
  const closeParents = useCallback(
    () => navigate(validBackground?.pathname ?? '/', { replace: true }),
    [navigate, validBackground?.pathname],
  )
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [visiblePath])
  useEffect(() => {
    document.documentElement.classList.toggle('playing-full-viewport', inWorld)
    return () => document.documentElement.classList.remove('playing-full-viewport')
  }, [inWorld])
  return (
    <>
      <Link className="skip-link" href="#main-content">
        Skip to play
      </Link>
      {!isParents && !(paused && started && !ending) && <ModeControl />}
      {!inWorld && <Header playing={playing} />}
      <div inert={!!paused && started && !isParents && !ending}>
        <Routes location={visibleLocation}>
          <Route path="/" element={<Welcome />} />
          <Route path="/play" element={started ? <Chooser /> : <Welcome />} />
          <Route path="/play/:worldId" element={<PlayScreen />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </div>
      {isParents && <Parents onClose={closeParents} />}
      {paused && started && !isParents && !ending && <PauseScreen />}
    </>
  )
}

class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? (
      <main className="not-found">
        <Leaf size={44} />
        <Heading as="h1">A little fresh start.</Heading>
        <Text>Something couldn't load. Let's try again.</Text>
        <Button
          onClick={() => {
            window.location.href = '/'
          }}
        >
          Return to welcome
        </Button>
      </main>
    ) : (
      this.props.children
    )
  }
}
export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <PlayProvider>
          <Shell />
        </PlayProvider>
      </BrowserRouter>
    </ErrorBoundary>
  )
}
