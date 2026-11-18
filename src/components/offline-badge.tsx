import { useSyncExternalStore } from 'react'
import { Check, CloudOff } from 'lucide-react'
import { getOfflineSnapshot, subscribeOffline } from '../services/offline'
import { Text } from './ui/typography'

export function OfflineBadge() {
  const { state } = useSyncExternalStore(subscribeOffline, getOfflineSnapshot)
  return (
    <Text as="span" variant="support" className={`offline-badge offline-${state}`}>
      {state === 'ready' ? (
        <Check size={14} aria-hidden="true" />
      ) : state === 'preparing' ? (
        <span className="status-dot" />
      ) : (
        <CloudOff size={14} aria-hidden="true" />
      )}
      {state === 'ready'
        ? 'Ready for offline play'
        : state === 'preparing'
          ? 'Preparing offline play'
          : import.meta.env.DEV
            ? 'Local preview'
            : 'Offline play not ready'}
    </Text>
  )
}
