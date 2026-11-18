import { describe, expect, it } from 'vitest'
import { isNativeSystemKey } from './native-keys'

describe('native system-key ownership', () => {
  it('covers Windows, function, lock and other delivered system keys', () => {
    for (const key of [
      'Meta',
      'OS',
      'CapsLock',
      'NumLock',
      'ScrollLock',
      'Shift',
      'Control',
      'Alt',
      'AltGraph',
      'Pause',
      'PrintScreen',
      'ContextMenu',
      'BrowserBack',
      'AudioVolumeUp',
      'MediaPlayPause',
      'LaunchMail',
      ...Array.from({ length: 24 }, (_, index) => `F${index + 1}`),
    ])
      expect(isNativeSystemKey(key), key).toBe(true)
  })
  it('retains Escape, navigation, shape movement and accessible DOM controls', () => {
    for (const key of [
      'Escape',
      'Tab',
      'Enter',
      ' ',
      'ArrowLeft',
      'ArrowRight',
      'Home',
      'End',
      'a',
      '7',
      'F0',
      'F25',
      'Unidentified',
    ])
      expect(isNativeSystemKey(key), key).toBe(false)
  })
})
