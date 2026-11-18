import type { ComponentProps } from 'react'
import { cn } from '../../lib/utils'
export function Link({ className, ...props }: ComponentProps<'a'>) {
  return <a data-ui="link" className={cn('ui-link', className)} {...props} />
}
