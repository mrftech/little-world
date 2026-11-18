import { useEffect, useRef, useState } from 'react'
import { Volume2 } from 'lucide-react'
import { PlayAudio } from '../services/audio'
import { Button } from './ui/button'
import { Text } from './ui/typography'

export function SoundPreview({ muted, volume }: { muted: boolean; volume: number }) {
  const audio = useRef<PlayAudio | null>(null)
  const mounted = useRef(false)
  const request = useRef(0)
  const deadline = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  useEffect(() => {
    audio.current?.setPreferences(muted, volume)
  }, [muted, volume])
  useEffect(() => {
    mounted.current = true
    const stop = () => audio.current?.setEnabled(false)
    const hidden = () => {
      if (document.hidden) stop()
    }
    window.addEventListener('blur', stop)
    document.addEventListener('visibilitychange', hidden)
    return () => {
      mounted.current = false
      clearTimeout(deadline.current)
      window.removeEventListener('blur', stop)
      document.removeEventListener('visibilitychange', hidden)
      audio.current?.dispose()
      audio.current = null
    }
  }, [])
  return (
    <div className="sound-preview">
      <Button
        variant="outline"
        disabled={muted || volume === 0 || busy}
        aria-label="Preview sound"
        aria-busy={busy}
        onClick={() => {
          audio.current ??= new PlayAudio()
          const attempt = ++request.current
          audio.current.setPreferences(muted, volume)
          setBusy(true)
          setMessage('')
          deadline.current = setTimeout(() => {
            if (!mounted.current || attempt !== request.current) return
            request.current++
            audio.current?.setEnabled(false)
            setBusy(false)
            setMessage('Preview did not start. Try again, or keep playing quietly.')
          }, 8000)
          void audio.current
            .previewFromGesture('garden')
            .then((result) => {
              if (mounted.current && attempt === request.current)
                setMessage(
                  result === 'played'
                    ? 'Sound preview played.'
                    : result === 'unavailable'
                      ? 'Sound is unavailable here. You can keep playing quietly.'
                      : '',
                )
            })
            .catch(() => {
              if (mounted.current && attempt === request.current)
                setMessage('Sound is unavailable here. You can keep playing quietly.')
            })
            .finally(() => {
              if (attempt === request.current) {
                clearTimeout(deadline.current)
                if (mounted.current) setBusy(false)
              }
            })
        }}
      >
        <Volume2 size={18} />
        {busy ? 'Preparing…' : 'Preview sound'}
      </Button>
      <Text variant="support" role="status">
        {muted
          ? 'Turn on Gentle sounds to preview.'
          : volume === 0
            ? 'Raise the sound level to preview.'
            : message}
      </Text>
    </div>
  )
}
