import * as SelectPrimitive from '@radix-ui/react-select'
import { Check, ChevronDown, ChevronUp } from 'lucide-react'
import { Button } from './button'
import { ControlLabel } from './control-label'

export type SelectOption = { value: string; label: string; disabled?: boolean }
export function Select({
  id,
  value,
  options,
  onValueChange,
  labelledBy,
  describedBy,
}: {
  id: string
  value: string
  options: readonly SelectOption[]
  onValueChange: (value: string) => void
  labelledBy: string
  describedBy?: string
}) {
  return (
    <SelectPrimitive.Root value={value} onValueChange={onValueChange}>
      <SelectPrimitive.Trigger asChild>
        <Button
          variant="plain"
          data-ui="select-trigger"
          id={id}
          className="ui-select-trigger"
          aria-labelledby={labelledBy}
          aria-describedby={describedBy}
        >
          <ControlLabel asChild>
            <SelectPrimitive.Value />
          </ControlLabel>
          <SelectPrimitive.Icon asChild>
            <ChevronDown size={16} />
          </SelectPrimitive.Icon>
        </Button>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          data-ui="select-content"
          className="ui-select-content"
          position="popper"
          sideOffset={7}
          align="end"
          collisionPadding={12}
        >
          <SelectPrimitive.ScrollUpButton className="ui-select-scroll">
            <ChevronUp size={17} />
          </SelectPrimitive.ScrollUpButton>
          <SelectPrimitive.Viewport className="ui-select-viewport">
            {options.map((option) => (
              <SelectPrimitive.Item
                key={option.value}
                className="ui-select-item type-control"
                value={option.value}
                disabled={option.disabled}
              >
                <ControlLabel asChild>
                  <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
                </ControlLabel>
                <SelectPrimitive.ItemIndicator className="ui-select-indicator">
                  <Check size={17} />
                </SelectPrimitive.ItemIndicator>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
          <SelectPrimitive.ScrollDownButton className="ui-select-scroll">
            <ChevronDown size={17} />
          </SelectPrimitive.ScrollDownButton>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  )
}
