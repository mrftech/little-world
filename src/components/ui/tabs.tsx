import { useId, type ReactNode } from 'react'
import { Button } from './button'

export function Tabs({
  label,
  value,
  onValueChange,
  items,
}: {
  label: string
  value: string
  onValueChange: (value: string) => void
  items: readonly { value: string; label: string; content: ReactNode }[]
}) {
  const id = useId()
  return (
    <div className="ui-tabs" data-ui="tabs">
      <div className="settings-segments" role="tablist" aria-label={label}>
        {items.map((item, index) => (
          <Button
            key={item.value}
            variant="plain"
            role="tab"
            id={`${id}-tab-${item.value}`}
            aria-controls={`${id}-panel-${item.value}`}
            aria-selected={value === item.value}
            tabIndex={value === item.value ? 0 : -1}
            onClick={() => onValueChange(item.value)}
            onKeyDown={(event) => {
              const next =
                event.key === 'ArrowRight'
                  ? (index + 1) % items.length
                  : event.key === 'ArrowLeft'
                    ? (index + items.length - 1) % items.length
                    : event.key === 'Home'
                      ? 0
                      : event.key === 'End'
                        ? items.length - 1
                        : null
              if (next === null) return
              event.preventDefault()
              onValueChange(items[next].value)
              document.getElementById(`${id}-tab-${items[next].value}`)?.focus()
            }}
          >
            {item.label}
          </Button>
        ))}
      </div>
      {items.map((item) => (
        <div
          key={item.value}
          id={`${id}-panel-${item.value}`}
          role="tabpanel"
          aria-labelledby={`${id}-tab-${item.value}`}
          hidden={value !== item.value}
          tabIndex={0}
          className="ui-tab-panel ui-scroll-region"
        >
          {value === item.value && item.content}
        </div>
      ))}
    </div>
  )
}
