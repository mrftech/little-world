import type { ReactNode } from 'react'
import { cn } from '../../lib/utils'
import { Text } from './typography'

export function Field({
  id,
  label,
  description,
  className,
  children,
}: {
  id: string
  label: string
  description: string
  className?: string
  children: ReactNode
}) {
  return (
    <div className={cn('setting-row', className)} data-ui="field">
      <div>
        <Text
          as="label"
          variant="control"
          id={`${id}-label`}
          htmlFor={id}
          className="setting-label"
        >
          {label}
        </Text>
        <Text variant="support" id={`${id}-description`}>
          {description}
        </Text>
      </div>
      {children}
    </div>
  )
}
