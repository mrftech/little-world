import { useId, type ReactNode } from 'react'
import { Heading } from './typography'

export function SettingsSection({ title, children }: { title: string; children: ReactNode }) {
  const id = useId()
  return (
    <section className="settings-section" aria-labelledby={id}>
      <Heading as="h3" variant="action" id={id}>
        {title}
      </Heading>
      {children}
    </section>
  )
}
