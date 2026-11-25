import { Lock, LockOpen } from 'lucide-react'
import { useSyncExternalStore } from 'react'
import { useLocation } from 'react-router'
import { usePlay } from '../app/context'
import { getDesktopSnapshot, subscribeDesktop } from '../services/desktop'
import { HoldButton } from './ui/hold-button'
import { Text } from './ui/typography'

/** The single mode control, mounted in the active focus/overlay layer. */
export function ModeControl({ onKids }: { onKids?: () => void }) {
  const location = useLocation()
  const parents = location.pathname === '/parents'
  const { started, start, resume, openParents, enteringKids, kidModeError } = usePlay()
  const keyboard = useSyncExternalStore(subscribeDesktop, getDesktopSnapshot)
  const busy = enteringKids || keyboard.changing
  const error = kidModeError || keyboard.error
  const target = parents ? 'Kids' : 'Parents'
  return (
    <div className="mode-control" data-mode={parents ? 'parents' : 'kids'}>
      <HoldButton
        key={location.key}
        variant="outline"
        className="mode-toggle"
        data-mode-toggle
        data-parent-trigger
        aria-label="Kids / Parents"
        aria-busy={busy}
        disabled={busy}
        label={
          <span className="mode-switch" data-active={parents ? 'parents' : 'kids'}>
            <span className="mode-thumb" aria-hidden="true" />
            <span className={`mode-option ${!parents ? 'mode-current' : ''}`}>Kids</span>
            <span className={`mode-option ${parents ? 'mode-current' : ''}`}>Parents</span>
          </span>
        }
        icon={
          parents ? (
            <LockOpen className="hold-button-symbol" size={18} />
          ) : (
            <Lock className="hold-button-symbol" size={18} />
          )
        }
        durationMs={2000}
        onComplete={() => {
          if (!parents) openParents()
          else
            void (started ? resume() : start()).then((entered) => {
              if (entered) onKids?.()
            })
        }}
        completedMessage={`Switching to ${target}.`}
        description={`Current mode: ${parents ? 'Parents' : 'Kids'}. Hold for 2 seconds to switch to ${target}. Keyboard and assistive technology activation switches directly.`}
      />
      {busy && (
        <Text variant="support" role="status">
          Switching to Kids…
        </Text>
      )}
      {parents && error && !busy && (
        <Text variant="support" role="alert">
          {error}
        </Text>
      )}
    </div>
  )
}
