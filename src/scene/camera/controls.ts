import { roomAt } from '../../data/apartment.ts'
import type { Item } from '../../data/catalog.ts'
import { placementIssue, snapPlacement } from '../../data/placement.ts'
import type { Apartment } from '../Apartment.ts'

type Pointer = { x: number, y: number }
type Drag = {
  start: Pointer
  last: Pointer
  pointer: number
  pan: boolean
  moving: boolean
  item?: Item
  candidate?: Item
  issue?: string | null
}

export function controls(editor: Apartment) {
  const { canvas, view } = editor
  const pointers = new Map<number, Pointer>()
  const controller = new AbortController()
  const { signal } = controller
  let drag: Drag | undefined
  let pinchDistance = 0

  function cancel() {
    if (drag?.item) {
      editor.showAlignment()
      editor.position(drag.item)
      editor.highlight(editor.state.design.items.find(item => item.id === editor.state.selected))
      editor.request()
    }
    drag = undefined
    canvas.style.cursor = ''
  }

  canvas.addEventListener('pointerdown', e => {
    e.preventDefault()
    canvas.focus({ preventScroll: true })
    canvas.setPointerCapture(e.pointerId)
    const start = { x: e.clientX, y: e.clientY }
    pointers.set(e.pointerId, start)
    if (pointers.size > 1) {
      cancel()
      const [a, b] = Array.from(pointers.values())
      pinchDistance = Math.hypot(a.x - b.x, a.y - b.y)
      return
    }
    const pan = e.button !== 0 || e.shiftKey
    const item = pan ? undefined : editor.pick(start.x, start.y)
    drag = { start, last: start, pointer: e.pointerId, moving: false, item, pan }
    canvas.style.cursor = item || !pan ? 'grabbing' : 'move'
  }, { signal })

  canvas.addEventListener('pointermove', e => {
    const { clientX: x, clientY: y } = e
    const prev = pointers.get(e.pointerId)
    if (!prev) {
      if (!drag && e.pointerType === 'mouse') canvas.style.cursor = editor.pick(x, y) ? 'pointer' : 'grab'
      return
    }
    pointers.set(e.pointerId, { x, y })
    if (pointers.size === 2) {
      const [a, b] = Array.from(pointers.values())
      const distance = Math.hypot(a.x - b.x, a.y - b.y)
      if (pinchDistance > 0) view.magnify(distance / pinchDistance)
      pinchDistance = distance
      view.pan((x - prev.x) / 2, (y - prev.y) / 2)
      editor.request(true)
      return
    }
    if (!drag || drag.pointer !== e.pointerId) return
    if (!drag.moving && Math.hypot(x - drag.start.x, y - drag.start.y) < 4) return
    drag.moving = true
    const dx = x - drag.last.x, dy = y - drag.last.y
    if (drag.item) {
      const original = editor.aim(drag.start.x, drag.start.y)
      const point = editor.aim(x, y)
      const { design, snap } = editor.state
      const grid = snap && !e.altKey ? 20 : 100
      const pointer = { x: drag.item.x + point.x - original.x, z: drag.item.z + point.z - original.z }
      const pointOnGrid = { ...drag.item, x: Math.round(pointer.x * grid) / grid, z: Math.round(pointer.z * grid) / grid }
      const result = snap && !e.altKey ? snapPlacement(pointOnGrid, design.items, design.fixtures, pointer) : undefined
      const candidate = result?.item ?? pointOnGrid
      editor.showAlignment(result)
      drag.candidate = candidate
      drag.issue = placementIssue(candidate, design.items, design.fixtures)
      editor.position(candidate)
      editor.highlight(candidate, !!drag.issue)
      canvas.style.cursor = drag.issue ? 'not-allowed' : 'grabbing'
    } else if (view.mode === 'plan' || drag.pan) view.pan(dx, dy)
    else view.orbit(dx, dy)
    drag.last = { x, y }
    editor.request(true)
  }, { signal })

  canvas.addEventListener('pointerup', e => {
    pointers.delete(e.pointerId)
    if (!drag || drag.pointer !== e.pointerId) return
    const { item, moving, issue, candidate, pan } = drag
    drag = undefined
    canvas.style.cursor = ''
    if (item && candidate) {
      editor.showAlignment()
      if (issue) {
        editor.position(item)
        editor.highlight(item)
        editor.events.notice(issue)
      } else editor.events.move(candidate)
    }
    if (item || (!moving && !pan)) editor.events.select(item?.id ?? null)
    editor.request()
  }, { signal })

  canvas.addEventListener('lostpointercapture', e => {
    pointers.delete(e.pointerId)
    if (drag?.pointer === e.pointerId) cancel()
  }, { signal })

  canvas.addEventListener('dblclick', e => {
    if (editor.pick(e.clientX, e.clientY)) return
    const point = editor.aim(e.clientX, e.clientY)
    editor.events.focus(view.room === 'all' ? roomAt(point.x, point.z) ?? 'all' : 'all')
  }, { signal })

  canvas.addEventListener('wheel', e => {
    e.preventDefault()
    const before = editor.aim(e.clientX, e.clientY)
    view.magnify(Math.exp(-Math.max(-180, Math.min(180, e.deltaY)) * .0018))
    view.project()
    const after = editor.aim(e.clientX, e.clientY)
    view.target.add(before.sub(after))
    view.pan(0, 0)
    editor.request(true)
  }, { passive: false, signal })
  canvas.addEventListener('contextmenu', e => e.preventDefault(), { signal })
  window.addEventListener('keydown', e => { if (e.key === 'Escape') cancel() }, { signal })
  return () => controller.abort()
}
