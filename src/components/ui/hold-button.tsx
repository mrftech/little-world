import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from 'react'
import { HoldGesture } from '../../domain/hold'
import { cn } from '../../lib/utils'
import { Button } from './button'
import { ControlLabel } from './control-label'
import { Text } from './typography'

type Props = Omit<
  ComponentProps<typeof Button>,
  | 'children'
  | 'asChild'
  | 'onClick'
  | 'onPointerDown'
  | 'onPointerUp'
  | 'onPointerMove'
  | 'onPointerCancel'
  | 'onLostPointerCapture'
  | 'onPointerLeave'
  | 'onKeyDown'
  | 'onBlur'
  | 'onContextMenu'
  | 'ref'
> & {
  label: ReactNode
  icon: ReactNode
  onComplete: () => void
  onCancel?: () => void
  durationMs?: number
  description?: string
  completedMessage?: string
}

export function HoldButton(props: Props) {
  return <HoldControl key={props.durationMs ?? 2000} {...props} />
}

function HoldControl({
  label,
  icon,
  onComplete,
  onCancel,
  durationMs = 2000,
  description,
  completedMessage = 'Hold complete.',
  className,
  disabled,
  'aria-describedby': describedBy,
  ...props
}: Props) {
  const id = useId()
  const button = useRef<HTMLButtonElement>(null)
  const [gesture] = useState(() => new HoldGesture(durationMs))
  const callbacks = useRef({ onComplete, onCancel })
  const owner = useRef<number | null>(null)
  const frame = useRef<number | null>(null)
  const mounted = useRef(false)
  const [phase, setPhase] = useState<'idle' | 'holding' | 'complete'>('idle')
  const [status, setStatus] = useState('')
  useLayoutEffect(() => {
    callbacks.current = { onComplete, onCancel }
  }, [onComplete, onCancel])

  const stop = useCallback(
    (announce = true) => {
      if (frame.current !== null) cancelAnimationFrame(frame.current)
      frame.current = null
      const interrupted = gesture.cancel()
      const pointer = owner.current
      owner.current = null
      if (pointer !== null && button.current?.hasPointerCapture(pointer))
        button.current.releasePointerCapture(pointer)
      button.current?.style.setProperty('--hold-progress', '0')
      if (mounted.current) {
        setPhase('idle')
        if (interrupted && announce) {
          setStatus('Hold canceled.')
          callbacks.current.onCancel?.()
        }
      }
    },
    [gesture],
  )

  useEffect(() => {
    mounted.current = true
    const cancel = () => stop()
    const hidden = () => {
      if (document.hidden) stop()
    }
    window.addEventListener('blur', cancel)
    document.addEventListener('visibilitychange', hidden)
    document.addEventListener('fullscreenchange', cancel)
    return () => {
      mounted.current = false
      stop(false)
      window.removeEventListener('blur', cancel)
      document.removeEventListener('visibilitychange', hidden)
      document.removeEventListener('fullscreenchange', cancel)
    }
  }, [stop])

  const start = () => {
    if (disabled || document.hidden || !gesture.start(performance.now())) return
    setPhase('holding')
    setStatus(`Keep holding for ${durationMs / 1000} seconds.`)
    const tick = (now: number) => {
      frame.current = null
      if (
        !mounted.current ||
        document.hidden ||
        button.current?.disabled ||
        owner.current === null ||
        !button.current?.hasPointerCapture(owner.current)
      ) {
        stop()
        return
      }
      const { progress, complete } = gesture.sample(now)
      button.current?.style.setProperty('--hold-progress', String(progress))
      if (complete) {
        setPhase('complete')
        setStatus(completedMessage)
        callbacks.current.onComplete()
      } else frame.current = requestAnimationFrame(tick)
    }
    frame.current = requestAnimationFrame(tick)
  }

  return (
    <>
      <Button
        {...props}
        ref={button}
        disabled={disabled}
        className={cn('hold-button', className)}
        data-hold-state={disabled ? 'idle' : phase}
        aria-describedby={[describedBy, `${id}-help`].filter(Boolean).join(' ')}
        onPointerDown={(event) => {
          if (disabled || event.button !== 0 || !event.isPrimary || owner.current !== null) return
          event.preventDefault()
          event.currentTarget.focus({ preventScroll: true })
          owner.current = event.pointerId
          event.currentTarget.setPointerCapture(event.pointerId)
          start()
        }}
        onPointerMove={(event) => {
          if (event.pointerId !== owner.current) return
          const bounds = event.currentTarget.getBoundingClientRect()
          if (
            event.clientX < bounds.left ||
            event.clientX > bounds.right ||
            event.clientY < bounds.top ||
            event.clientY > bounds.bottom
          )
            stop()
        }}
        onPointerUp={(event) => {
          if (event.pointerId === owner.current) stop()
        }}
        onPointerCancel={(event) => {
          if (event.pointerId === owner.current) stop()
        }}
        onLostPointerCapture={(event) => {
          if (event.pointerId === owner.current) stop()
        }}
        onPointerLeave={(event) => {
          if (event.pointerId === owner.current) stop()
        }}
        onBlur={() => stop()}
        onContextMenu={(event) => event.preventDefault()}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            if (event.repeat) event.preventDefault()
            else stop(false)
          }
        }}
        onClick={(event) => {
          // Pointer clicks are handled by the hold. Keyboard/AT clicks retain the
          // standard accessible button action.
          event.preventDefault()
          if (event.detail !== 0 || disabled) return
          stop(false)
          setPhase('complete')
          setStatus(completedMessage)
          callbacks.current.onComplete()
        }}
      >
        <span className="hold-button-icon" aria-hidden="true">
          <svg className="hold-ring" viewBox="0 0 36 36" fill="none" aria-hidden="true">
            <circle className="hold-ring-track" cx="18" cy="18" r="15" pathLength="1" />
            <circle className="hold-ring-progress" cx="18" cy="18" r="15" pathLength="1" />
          </svg>
          {icon}
        </span>
        <ControlLabel>{label}</ControlLabel>
      </Button>
      <Text as="span" variant="support" className="sr-only" id={`${id}-help`}>
        {description ??
          `Hold for ${durationMs / 1000} seconds, or activate with a keyboard or assistive technology.`}
      </Text>
      <Text
        as="span"
        variant="support"
        className="sr-only"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {status}
      </Text>
    </>
  )
}
