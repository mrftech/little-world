import { Button } from './button'

export function SegmentedControl({
  label,
  value,
  options,
  onValueChange,
}: {
  label: string
  value: string
  options: readonly { value: string; label: string }[]
  onValueChange: (value: string) => void
}) {
  return (
    <div role="group" aria-label={label} className="settings-segments" data-ui="segmented-control">
      {options.map((option) => (
        <Button
          key={option.value}
          variant="plain"
          aria-pressed={value === option.value}
          onClick={() => onValueChange(option.value)}
        >
          {option.label}
        </Button>
      ))}
    </div>
  )
}
