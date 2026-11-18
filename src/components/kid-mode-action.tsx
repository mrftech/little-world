import { ArrowRight } from 'lucide-react'
import { useSyncExternalStore, type ComponentProps } from 'react'
import { usePlay } from '../app/context'
import { getDesktopSnapshot, subscribeDesktop } from '../services/desktop'
import { Button } from './ui/button'
import { Text } from './ui/typography'

export function KidModeAction({
  action,
  label,
  onEntered,
  ...props
}: Omit<ComponentProps<typeof Button>, 'children' | 'onClick'> & {
  action: 'start' | 'resume'
  label: string
  onEntered?: () => void
}) {
  const { start, resume, enteringKids, kidModeError } = usePlay()
  const keyboard = useSyncExternalStore(subscribeDesktop, getDesktopSnapshot)
  const busy = enteringKids || keyboard.changing
  const error = kidModeError || keyboard.error
  return (
    <div className="kid-mode-action">
      <Button
        {...props}
        disabled={busy || props.disabled}
        aria-busy={busy}
        onClick={() => {
          void (action === 'start' ? start() : resume()).then((entered) => {
            if (entered) onEntered?.()
          })
        }}
      >
        {busy ? 'Starting…' : label} <ArrowRight size={18} aria-hidden="true" />
      </Button>
      {busy && (
        <Text variant="support" role="status">
          Preparing Kid Mode…
        </Text>
      )}
      {error && !busy && (
        <Text variant="support" role="alert">
          {error}
        </Text>
      )}
    </div>
  )
}
