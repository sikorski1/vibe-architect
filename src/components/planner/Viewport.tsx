import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { Apartment, type SceneEvents, type SceneState } from '../../scene/Apartment.ts'
import { Materials } from '../../scene/materials.ts'
import { t } from '../../i18n.ts'
import { controls } from '../../scene/camera/controls.ts'

interface Props {
  editor: RefObject<Apartment | null>
  state: SceneState
  events: SceneEvents
}

export function Viewport({ editor, state, events }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const overlay = useRef<HTMLCanvasElement>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')

  useEffect(() => {
    let closed = false
    const materials = new Materials()
    let stop: () => void
    materials.load().then(() => {
      if (closed) return materials.dispose()
      const scene = new Apartment(canvas.current!, overlay.current!, materials)
      editor.current = scene
      const release = controls(scene)
      const observer = new ResizeObserver(() => scene.resize())
      observer.observe(scene.canvas)
      scene.resize()
      stop = () => {
        observer.disconnect()
        release()
        scene.dispose()
        editor.current = null
      }
      setStatus('ready')
    }).catch(error => {
      console.error(error)
      if (!closed) setStatus('error')
    })
    return () => {
      closed = true
      stop?.()
    }
  }, [editor])

  useLayoutEffect(() => {
    if (status === 'ready') editor.current?.update(state, events)
  }, [editor, state, events, status])

  return <>
    <canvas className="viewport" ref={canvas} tabIndex={0} aria-label={t('Apartment planner. Drag furniture to move it. Drag empty space to adjust the view.')} />
    <canvas className="plan-overlay" aria-hidden ref={overlay} hidden={state.mode !== 'plan' || !state.dimensions}/>
    {status !== 'ready' && <div role="status" className="loading">
      {status === 'error' ? t('Unable to display the apartment. Check WebGL and reload.') : t('Loading apartment…')}
    </div>}
  </>
}
