import type { ComponentProps, ElementType } from 'react'
import { cn } from '../../lib/utils'

export type TypeRole =
  | 'display'
  | 'heading'
  | 'subheading'
  | 'child-word'
  | 'feedback'
  | 'action'
  | 'control'
  | 'body'
  | 'support'
type TextProps<E extends ElementType> = {
  as?: E
  variant?: TypeRole
} & Omit<ComponentProps<E>, 'as' | 'variant'>

export function Text<E extends ElementType = 'p'>({
  as,
  variant = 'body',
  className,
  ...props
}: TextProps<E>) {
  const Element: ElementType = as ?? 'p'
  return (
    <Element
      data-ui="text"
      data-type={variant}
      className={cn(`type-${variant}`, className)}
      {...props}
    />
  )
}

type HeadingProps = Omit<ComponentProps<'h1'>, 'as'> & {
  as?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'
  variant?: 'display' | 'heading' | 'subheading' | 'action'
}
export function Heading({ as = 'h2', variant = 'heading', ...props }: HeadingProps) {
  return <Text as={as} variant={variant} {...props} />
}
