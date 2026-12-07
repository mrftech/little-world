import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { Children, type ComponentProps, type ReactNode } from 'react'
import { cn } from '../../lib/utils'
import { ControlLabel } from './control-label'

const buttonVariants = cva('', {
  variants: {
    variant: {
      default: 'button-primary',
      outline: 'button-outline',
      ghost: 'button-ghost',
      soft: 'button-soft',
      plain: '',
    },
    size: { default: '', icon: 'button-icon', large: 'button-large' },
  },
  defaultVariants: { variant: 'default', size: 'default' },
})
type Props = ComponentProps<'button'> & VariantProps<typeof buttonVariants> & { asChild?: boolean }
export function Button({
  className,
  variant,
  size,
  asChild = false,
  type = 'button',
  children,
  ...props
}: Props) {
  const Component = asChild ? Slot : 'button'
  const content = Children.toArray(children).reduce<ReactNode[]>((items, child) => {
    if (typeof child === 'string' || typeof child === 'number') {
      const previous = items.at(-1)
      if (typeof previous === 'string') items[items.length - 1] = previous + String(child)
      else items.push(String(child))
    } else items.push(child)
    return items
  }, [])
  return (
    <Component
      data-ui="button"
      type={type}
      className={cn(
        variant === 'plain' ? 'ui-button' : 'button',
        size === 'large' ? 'type-action' : 'type-control',
        buttonVariants({ variant, size, className }),
      )}
      {...props}
    >
      {asChild
        ? children
        : content.map((child, index) =>
            typeof child === 'string' ? (
              <ControlLabel className="button-label" key={index}>
                {child}
              </ControlLabel>
            ) : (
              child
            ),
          )}
    </Component>
  )
}
