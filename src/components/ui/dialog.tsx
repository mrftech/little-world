import * as DialogPrimitive from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { useRef, type ReactNode, type RefObject } from 'react'
import { Button } from './button'
import { Text, Heading } from './typography'

export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  wide = false,
  variant = 'parent',
  dismissible = true,
  icon,
  footer,
  floatingControl,
  initialFocus,
  onEscapeKeyDown,
}: {
  open: boolean
  onClose: () => void
  title: string
  description: string
  children: ReactNode
  wide?: boolean
  variant?: 'parent' | 'pause'
  dismissible?: boolean
  icon?: ReactNode
  footer?: ReactNode
  floatingControl?: ReactNode
  initialFocus?: RefObject<HTMLElement | null>
  onEscapeKeyDown?: (event: KeyboardEvent) => void
}) {
  const titleRef = useRef<HTMLHeadingElement>(null)
  const invoker = useRef<HTMLElement | null>(null)
  return (
    <DialogPrimitive.Root
      open={open}
      onOpenChange={(value) => {
        if (!value && dismissible) onClose()
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="dialog-overlay" />
        <DialogPrimitive.Content
          data-ui="dialog"
          className={`dialog-layer ${floatingControl ? 'dialog-with-control' : ''}`}
          style={{ pointerEvents: 'none' }}
          onOpenAutoFocus={(event) => {
            const activeElement = document.activeElement
            invoker.current =
              activeElement instanceof HTMLElement && activeElement !== document.body
                ? activeElement
                : null
            const target = initialFocus?.current ?? (variant === 'parent' ? titleRef.current : null)
            if (target && !target.matches(':disabled,[inert]')) {
              event.preventDefault()
              target.focus({ preventScroll: true })
            }
          }}
          onEscapeKeyDown={(event) => {
            onEscapeKeyDown?.(event)
            if (!dismissible) event.preventDefault()
          }}
          onPointerDownOutside={(event) => {
            if (!dismissible) event.preventDefault()
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            requestAnimationFrame(() => {
              if (document.querySelector('[role="dialog"][data-state="open"]')) return
              // A new interaction may have focused a control while the dialog
              // unmounted. Never steal that focus with delayed restoration.
              const active = document.activeElement
              if (
                active instanceof HTMLElement &&
                active !== document.body &&
                active !== document.documentElement &&
                active.isConnected &&
                !active.closest('[inert]')
              )
                return
              const scene = document.querySelector<HTMLElement>('.world-surface:not([inert])')
              const previous = invoker.current
              const target =
                scene ??
                (previous?.isConnected && !previous.closest('[inert]') ? previous : null) ??
                document.querySelector<HTMLElement>('[data-mode-toggle], .start-button')
              target?.focus({ preventScroll: true })
            })
          }}
        >
          {floatingControl}
          <div
            className={
              variant === 'pause'
                ? 'pause-card pause-dialog'
                : `dialog-content ui-scroll-region ${wide ? 'dialog-wide dialog-framed' : ''}`
            }
          >
            {variant === 'pause' ? (
              <>
                {icon && <span className="pause-leaf">{icon}</span>}
                <DialogPrimitive.Title asChild>
                  <Heading as="h2">{title}</Heading>
                </DialogPrimitive.Title>
                <DialogPrimitive.Description asChild>
                  <Text>{description}</Text>
                </DialogPrimitive.Description>
              </>
            ) : (
              <>
                <div className="dialog-parent-header">
                  <div className="dialog-heading">
                    <div>
                      <DialogPrimitive.Title asChild>
                        <Heading as="h2" ref={titleRef} tabIndex={-1}>
                          {title}
                        </Heading>
                      </DialogPrimitive.Title>
                    </div>
                    {!floatingControl && (
                      <DialogPrimitive.Close asChild>
                        <Button
                          variant="outline"
                          className="dialog-close-button"
                          aria-label="Close parent settings"
                        >
                          Close <X size={18} aria-hidden="true" />
                        </Button>
                      </DialogPrimitive.Close>
                    )}
                  </div>
                  <DialogPrimitive.Description asChild>
                    <Text className="dialog-description">{description}</Text>
                  </DialogPrimitive.Description>
                </div>
              </>
            )}
            {variant === 'parent' && wide ? (
              <div className="dialog-body">{children}</div>
            ) : (
              children
            )}
            {footer && <div className="dialog-footer">{footer}</div>}
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
