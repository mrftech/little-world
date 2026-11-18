import { Slot } from '@radix-ui/react-slot'
import type { ComponentProps } from 'react'
import { cn } from '../../lib/utils'

/** Trim control text to its cap-height/baseline, keeping icon alignment font-aware. */
export function ControlLabel({
  asChild = false,
  className,
  ...props
}: ComponentProps<'span'> & { asChild?: boolean }) {
  const Component = asChild ? Slot : 'span'
  return (
    <Component data-ui="control-label" className={cn('ui-control-label', className)} {...props} />
  )
}
