import type { ComponentProps } from 'react'
import { Button } from './button'
import { cn } from '../../lib/utils'

type SwitchProps = Omit<
  ComponentProps<'button'>,
  'onChange' | 'onClick' | 'role' | 'aria-checked'
> & {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
}
export function Switch({ checked, onCheckedChange, className, ...props }: SwitchProps) {
  return (
    <Button
      {...props}
      variant="plain"
      role="switch"
      aria-checked={checked}
      className={cn('toggle', checked && 'toggle-on', className)}
      onClick={() => onCheckedChange(!checked)}
    >
      <span />
    </Button>
  )
}
