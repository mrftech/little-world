import {
  useEffect,
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { usePlay } from '../app/context'
import { isPlayKey, isSinglePlayKey, LIMITS, type Point } from '../domain/rules'

import { pointFromClient } from '../lib/utils'
import { nativeOwnsKey } from '../services/desktop'

export function WorldSurface({
  name,
  className = '',
  children,
  onExplore,
  onSceneKey,
  style,
}: {
  name: string
  className?: string
  children: ReactNode
  onExplore: (point?: Point) => void
  onSceneKey?: (event: KeyboardEvent<HTMLDivElement>) => boolean
  style?: CSSProperties
}) {
  const { paused, pause } = usePlay()
  const ref = useRef<HTMLDivElement>(null)
  const pointers = useRef(new Set<number>())
  const explore = useRef(onExplore)
  useLayoutEffect(() => {
    explore.current = onExplore
  }, [onExplore])
  useEffect(() => {
    if (paused) return
    const consumed = new Set<string>()
    const down = (event: globalThis.KeyboardEvent) => {
      if (document.hidden || !isSinglePlayKey(event)) return
      if (nativeOwnsKey(event.key)) {
        event.preventDefault()
        consumed.add(event.code || event.key)
        return
      }
      const code = event.code || event.key
      if (event.defaultPrevented) {
        consumed.add(code)
        return
      }
      const target = event.target instanceof Element ? event.target : null
      // Controls retain their normal keyboard actions; scene-focused keys play.
      if (target?.closest('input,textarea,select,[contenteditable="true"],[role="textbox"]')) return
      if (target?.closest('button,a,[role="button"]') && ['Tab', 'Enter', ' '].includes(event.key))
        return
      event.preventDefault()
      consumed.add(code)
      if (isPlayKey(event)) explore.current()
    }
    const up = (event: globalThis.KeyboardEvent) => {
      if (consumed.delete(event.code || event.key)) event.preventDefault()
    }
    const clear = () => consumed.clear()
    const nativePlay = () => {
      if (!document.hidden && nativeOwnsKey()) explore.current()
    }
    window.addEventListener('littleworld:desktop-play', nativePlay)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', clear)
    return () => {
      window.removeEventListener('littleworld:desktop-play', nativePlay)
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', clear)
      clear()
    }
  }, [paused])
  useEffect(() => {
    if (!paused) ref.current?.focus({ preventScroll: true })
    else pointers.current.clear()
  }, [paused])
  useEffect(() => {
    const release = (event: globalThis.PointerEvent) => {
      pointers.current.delete(event.pointerId)
    }
    window.addEventListener('pointerup', release)
    window.addEventListener('pointercancel', release)
    return () => {
      window.removeEventListener('pointerup', release)
      window.removeEventListener('pointercancel', release)
    }
  }, [])
  return (
    <div
      ref={ref}
      role="group"
      aria-label={`${name} play area`}
      aria-describedby="world-instructions"
      tabIndex={0}
      style={style}
      className={`world-surface ${className}`}
      inert={!!paused}
      onKeyDown={(event) => {
        if (event.defaultPrevented) return
        if (nativeOwnsKey(event.key)) {
          event.preventDefault()
          return
        }
        if (event.key !== 'Escape' && !isSinglePlayKey(event.nativeEvent)) return
        if (event.repeat) {
          event.preventDefault()
          return
        }
        if (onSceneKey?.(event)) return
        if (event.key === 'Escape') {
          event.preventDefault()
          pause()
          return
        }
        if (event.target === event.currentTarget && isPlayKey(event.nativeEvent)) {
          event.preventDefault()
          onExplore()
        }
      }}
      onPointerDownCapture={(event) => {
        if (pointers.current.size >= LIMITS.pointers) {
          event.stopPropagation()
          event.preventDefault()
          return
        }
        pointers.current.add(event.pointerId)
      }}
      onPointerUpCapture={(event) => {
        if (!pointers.current.has(event.pointerId)) {
          event.stopPropagation()
          event.preventDefault()
        }
      }}
      onPointerUp={(event) => {
        pointers.current.delete(event.pointerId)
        if (event.target === event.currentTarget && event.button === 0)
          onExplore(pointFromClient(event.currentTarget, event.clientX, event.clientY))
      }}
      onPointerCancel={(event) => {
        pointers.current.delete(event.pointerId)
      }}
      onClick={(event) => {
        if (event.detail === 0 && event.target === event.currentTarget) onExplore()
      }}
    >
      {children}
    </div>
  )
}
