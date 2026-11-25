import { ArrowUpRight } from 'lucide-react'
import { Link } from './ui/link'
import { Heading, Text } from './ui/typography'
import { Disclosure } from './ui/disclosure'
import { isDesktopHost } from '../services/desktop'

const deviceHelp = [
  {
    title: 'iPhone & iPad: Guided Access',
    text: 'In Settings → Accessibility → Guided Access, enable the feature and set a caregiver passcode. Open LittleWorld, start a Guided Access session using your device’s accessibility shortcut, and review the session options before handing it over. Keep the exit method and passcode with the caregiver.',
    href: 'https://support.apple.com/en-us/111795',
    link: 'Apple’s Guided Access instructions',
  },
  {
    title: 'Android: app pinning',
    text: 'Find App pinning or Screen pinning in your device’s security settings. Enable it and check that unpinning requires your screen lock. Open LittleWorld from its installed icon, then pin it from the app overview. Test the unpin method yourself before handing over the device; names and gestures vary by manufacturer.',
    href: 'https://support.google.com/android/answer/9455138',
    link: 'Google’s app pinning instructions',
  },
  {
    title: 'Windows: Assigned Access',
    text: 'On a supported Windows edition, a caregiver or administrator can configure a separate kiosk account with Assigned Access and Microsoft Edge. A browser kiosk launch alone does not configure Windows restrictions. On a shared work computer, use a separate user session or an administrator-approved kiosk setup.',
    href: 'https://learn.microsoft.com/en-us/windows/configuration/assigned-access/quickstart-kiosk',
    link: 'Microsoft’s Assigned Access instructions',
  },
]

export function CaregiverGuide() {
  const native = isDesktopHost()
  return (
    <div className="grown-up-guide">
      <Heading as="h3" variant="action">
        Play together, stay nearby.
      </Heading>
      <Text variant="support">
        {native ? 'You are using the Windows app.' : 'You are using the web version.'} System
        navigation and device gestures may still interrupt play.
      </Text>
      <Disclosure title="Playing & keyboard controls" defaultOpen>
        <Text>
          Tap the world or press a key to explore. Hold Kids / Parents for two seconds to switch
          modes. The underlined word shows the current mode. Keyboard and assistive technology
          activation switches directly.
        </Text>
        <Text>
          Escape pauses play; release and press it again to keep exploring. In Shapes, Escape first
          cancels a move, then pauses. Hold the same top control again to return from Parents to
          Kids. Escape from Parents keeps an active session paused.
        </Text>
        <Text>
          {native
            ? 'Switching to Kids automatically enables supported Windows, function and lock keys as play input. Windows must confirm before play continues. Your keyboard works normally while paused, in Parents, or outside the app. Device hardware keys may behave differently.'
            : 'The web version handles keys the browser delivers. It cannot guarantee blocking the Windows key or preventing lock-key toggles. Start and Resume try fullscreen in a browser tab; installed launches keep their app window mode.'}
        </Text>
        {!native && (
          <Text>
            Browser fullscreen exit buttons and hints belong to the browser. Where supported,
            holding Escape exits locked fullscreen; otherwise use the browser’s normal exit method.
            Mouse play keeps the normal pointer.
          </Text>
        )}
      </Disclosure>
      <Disclosure title="Device setup & installation">
        <Text>
          {native
            ? 'This Windows app already includes all four worlds. Kid Mode helps within the app; a separately configured device restriction is needed for a dedicated kiosk.'
            : 'For an app window, use your browser’s install option or Add to Home Screen on iPhone/iPad, then launch its icon. Installation is optional. Fullscreen is available in Play settings where supported.'}
        </Text>
        <Text>
          Choose your device for setup help. LittleWorld cannot enable or verify these device
          restrictions.
        </Text>
        {deviceHelp.map((device) => (
          <Disclosure key={device.title} title={device.title} level="h4">
            <Text>{device.text}</Text>
            {native && device.title.startsWith('Windows') && (
              <Text>
                The linked kiosk instructions cover the Edge web version, rather than this desktop
                prototype.
              </Text>
            )}
            <div className="device-links">
              <Link href={device.href} target="_blank" rel="noopener noreferrer">
                {device.link}
                <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </Disclosure>
        ))}
        <Text variant="support">
          This guide stays available offline. Official help opens a separate browser window and
          needs internet. Device options vary; check the instructions for your device.
        </Text>
      </Disclosure>
      <Disclosure title="Offline play">
        <Text>
          {native
            ? 'Worlds, fonts and sounds are bundled with the Windows app. No download or browser installation is needed for play.'
            : 'Wait for “Ready for offline play” in Play settings before disconnecting. All four worlds, fonts and sounds are then saved here. First-time offline visits cannot load; browsers may clear saved assets.'}
        </Text>
      </Disclosure>
      <Disclosure title="Little ideas to try together">
        <Text>
          Take turns in Rhythm: make a tiny tune, then let your child answer with any notes. There
          are no wrong notes or scores.
        </Text>
        <Text>
          In Shapes, wonder aloud about what the shapes might become, then invite an animal friend
          into the picture. In Animals, try making a sound together. The button beside the world
          name opens a small tray: choose a place (the farm, pets, safari, forest, jungle, birds,
          the sea, garden bugs, reptiles or frogs), and how to look. One shows a friend at a time.
          Together shows a small group on one screen for older children and brothers and sisters to
          share; Next brings the next group. Watch runs one calm pass through the friends and then
          stops. On the farm, Find plays a mystery animal sound for older children to track down;
          there is no score, and a mistaken tap is just another hello. In the Garden, look for a
          flower or leaf nearby.
        </Text>
        <Text>
          These are optional invitations. Follow your child’s interest, and let them lead the play.
        </Text>
      </Disclosure>
      <Disclosure title="Privacy & saved settings">
        <Text>
          No accounts, ads, analytics, camera, microphone or child profiles. Sound, movement and
          reminder preferences stay on this device. Reset preferences restores those choices without
          removing offline files.
        </Text>
        <Text>
          Scenes stay while Parents is open. Leaving or restarting a world clears that world’s play;
          End play ends the session.
        </Text>
        <Text>
          {native
            ? 'Keyboard protection starts when you enter Kid Mode; it is not a saved preference. The bundled app sends no play history. Official help links open your browser.'
            : 'The hosting provider receives normal web requests and connection metadata. The app sends no play history. An app update applies on the welcome screen when no one is playing.'}
        </Text>
      </Disclosure>
      <Disclosure title="Pictures & sounds credits">
        <Text>
          The animal pictures were made for LittleWorld with an AI image tool and prepared by the
          project. They are illustrations, not photographs, and are not copied from other artists.
        </Text>
        <Text>
          The spoken animal names use an open-source text-to-speech voice (Kokoro, voice af_bella,
          Apache 2.0), made once on a computer and saved as small audio files. The farm animals also
          make simple synthesized sounds, which will be replaced by real animal recordings, credited
          here. The other animals say only their names for now.
        </Text>
      </Disclosure>
    </div>
  )
}
