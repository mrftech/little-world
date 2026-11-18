import { useId } from 'react'
import { Button } from './button'
import { Text } from './typography'

export function ConfirmPanel({
  description,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
}: {
  description: string
  confirmLabel: string
  cancelLabel: string
  onConfirm: () => void
  onCancel: () => void
}) {
  const id = useId()
  return (
    <div
      className="reset-confirm"
      data-ui="confirm-panel"
      role="group"
      aria-labelledby={id}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault()
          event.stopPropagation()
          onCancel()
        }
      }}
    >
      <Text id={id}>{description}</Text>
      <Button variant="outline" autoFocus onClick={onCancel}>
        {cancelLabel}
      </Button>
      <Button onClick={onConfirm}>{confirmLabel}</Button>
    </div>
  )
}
