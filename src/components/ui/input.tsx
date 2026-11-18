import type { ComponentProps } from 'react'
import { cn } from '../../lib/utils'

type InputProps = Omit<ComponentProps<'input'>, 'type' | 'list'> & {
  type?: 'text' | 'password' | 'email' | 'tel' | 'url'
}

/** Semantic text editing with app-owned appearance; no number/date/color/file pickers. */
export function Input({ className, type = 'text', ...props }: InputProps) {
  return (
    <input
      data-ui="input"
      type={type}
      className={cn('ui-input type-control', className)}
      {...props}
    />
  )
}
