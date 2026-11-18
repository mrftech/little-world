import { useSyncExternalStore } from 'react'
import { getDesktopSnapshot, isDesktopHost, subscribeDesktop } from '../services/desktop'
import { Disclosure } from './ui/disclosure'
import { SettingsSection } from './ui/settings-section'
import { Text } from './ui/typography'

export function KeyboardStatus() {
  const keyboard = useSyncExternalStore(subscribeDesktop, getDesktopSnapshot)
  if (!isDesktopHost()) return null
  return (
    <SettingsSection title="Keyboard protection">
      <div className="desktop-setting">
        <Text variant="support">
          Your keyboard works normally in Parents. Switching to Kids enables supported Windows,
          function and lock keys as play input. Escape still cancels or pauses.
        </Text>
        <Disclosure title="Keyboard details" level="h4">
          {keyboard.numLockOn !== null && (
            <Text variant="support">Num Lock is {keyboard.numLockOn ? 'on' : 'off'}.</Text>
          )}
          {keyboard.capsLockOn !== null && (
            <Text variant="support">Caps Lock is {keyboard.capsLockOn ? 'on' : 'off'}.</Text>
          )}
          {keyboard.scrollLockOn !== null && (
            <Text variant="support">Scroll Lock is {keyboard.scrollLockOn ? 'on' : 'off'}.</Text>
          )}
        </Disclosure>
      </div>
    </SettingsSection>
  )
}
