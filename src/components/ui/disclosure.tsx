import { useId, useState, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import { Button } from './button'
import { Heading } from './typography'

export function Disclosure({
  title,
  children,
  defaultOpen = false,
  level = 'h3',
}: {
  title: string
  children: ReactNode
  defaultOpen?: boolean
  level?: 'h3' | 'h4'
}) {
  const id = useId()
  const [open, setOpen] = useState(defaultOpen)
  return (
    <section className="ui-disclosure" data-ui="disclosure">
      <Heading as={level} variant="action">
        <Button
          variant="plain"
          aria-expanded={open}
          aria-controls={`${id}-content`}
          id={`${id}-trigger`}
          onClick={() => setOpen(!open)}
        >
          {title}
          <ChevronDown size={20} aria-hidden="true" />
        </Button>
      </Heading>
      <div
        id={`${id}-content`}
        aria-labelledby={`${id}-trigger`}
        hidden={!open}
        className="ui-disclosure-content"
      >
        {children}
      </div>
    </section>
  )
}
