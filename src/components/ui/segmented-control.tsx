import { Button } from './button'

export function SegmentedControl({
  id,
  label,
  labelledBy,
  describedBy,
  value,
  options,
  onValueChange,
}: {
  id?: string
  label: string
  labelledBy?: string
  describedBy?: string
  value: string
  options: readonly { value: string; label: string }[]
  onValueChange: (value: string) => void
}) {
  return (
    <div
      role="group"
      id={id}
      aria-label={labelledBy ? undefined : label}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      className="settings-segments"
      data-ui="segmented-control"
    >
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
