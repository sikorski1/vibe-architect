import {
  BoxGeometry, Group, Mesh, MeshBasicMaterial, PCFShadowMap, Plane, Raycaster,
  Scene, Vector2, Vector3, WebGLRenderer,
} from 'three'
import { roomAt, type Scope } from '../data/apartment.ts'
import { itemProduct, type Item } from '../data/catalog.ts'
import type { Design } from '../data/design.ts'
import { clearanceGuides, type Clearance, type Snap } from '../data/placement.ts'
import { View, type Mode } from './camera/View.ts'
import { disposeGeometry } from './geometry.ts'
import { studio, sunMask, type LightMode } from './lighting/studio.ts'
import type { Materials } from './materials.ts'
import { furniture } from './models/furniture.ts'
import { t } from '../i18n.ts'
import { drawMeasurements } from './rooms/measurements.ts'
import { flooring, foundation, groundingShadow } from './rooms/structure.ts'
import { architecture, type WallMode } from './rooms/walls.ts'

export interface SceneState {
  design: Design
  mode: Mode
  room: Scope
  walls: WallMode
  light: LightMode
  orientation: number
  snap: boolean
  selected: string | null
  dimensions: boolean
  lang: string
}

export interface SceneEvents {
  select: (id: string | null) => void
  focus: (room: Scope) => void
  move: (item: Item) => void
  notice: (message: string) => void
}

const floor = new Plane(new Vector3(0, 1, 0), 0)

export class Apartment {
  canvas: HTMLCanvasElement
  materials: Materials
  view = new View()
  scene = new Scene()
  renderer: WebGLRenderer
  light: ReturnType<typeof studio>
  shadow = groundingShadow()
  building?: ReturnType<typeof architecture>
  floors?: Group
  objects = new Map<string, { group: Group, key: string }>()
  outline = new Group()
  alignment = new Group()
  guide = new MeshBasicMaterial({ depthTest: false, depthWrite: false, transparent: true, color: '#138168' })
  gaps?: Clearance[]
  line = new MeshBasicMaterial({ depthTest: false, depthWrite: false, transparent: true })
  ray = new Raycaster()
  frame = 0
  finalFrame = 0
  state!: SceneState
  events!: SceneEvents
  overlay: HTMLCanvasElement

  constructor(canvas: HTMLCanvasElement, overlay: HTMLCanvasElement, materials: Materials) {
    this.canvas = canvas
    this.overlay = overlay
    this.materials = materials
    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.autoUpdate = false
    this.renderer.shadowMap.type = PCFShadowMap
    this.light = studio(this.scene, this.view.camera, this.renderer)
    this.scene.add(this.outline, this.alignment, foundation(materials), sunMask(materials), this.shadow)
    for (let i = 0; i < 4; i++) {
      const mesh = new Mesh(new BoxGeometry(1, .013, 1), this.line)
      mesh.renderOrder = 20
      this.outline.add(mesh)
    }
    for (let i = 0; i < 2; i++) {
      const mesh = new Mesh(new BoxGeometry(1, .01, 1), this.guide)
      mesh.renderOrder = 19
      this.alignment.add(mesh)
    }
    this.alignment.visible = false
  }

  resize() {
    const { clientWidth: width, clientHeight: height } = this.canvas
    if (!width || !height) return
    // The occlusion pass keeps several full-size buffers. Bound their pixel
    // count on high-DPI desktop displays while supersampling small viewports.
    const ratio = Math.min(2, Math.max(1.45, window.devicePixelRatio), Math.sqrt(4_000_000 / (width * height)))
    if (ratio !== this.renderer.getPixelRatio()) {
      this.renderer.setPixelRatio(ratio)
      this.light.composer.setPixelRatio(ratio)
    } else if (width === this.view.width && height === this.view.height) return
    this.renderer.setSize(width, height, false)
    this.light.composer.setSize(width, height)
    this.view.resize(width, height)
    this.request()
  }

  update(next: SceneState, events: SceneEvents) {
    const prev = this.state
    this.events = events
    this.state = next
    if (prev && prev.room === next.room && prev.mode === next.mode && prev.design === next.design &&
        prev.light === next.light && prev.orientation === next.orientation && prev.walls === next.walls && prev.selected === next.selected &&
        prev.dimensions === next.dimensions && prev.lang === next.lang) return
    if (next.room !== prev?.room || next.mode !== prev?.mode) {
      this.view.room = next.room
      this.view.mode = next.mode
      this.view.reset()
    }
    this.view.dimensions = next.dimensions
    if (next.light !== prev?.light || next.orientation !== prev.orientation || next.design.items !== prev.design.items) {
      this.light.setLight(next.light, next.orientation, next.design.items)
      this.renderer.shadowMap.needsUpdate = true
    }
    if (next.design.finishes !== prev?.design.finishes || next.design.fixtures !== prev.design.fixtures) {
      if (this.building) disposeGeometry(this.building.group)
      this.building = architecture(this.materials, next.design)
      this.scene.add(this.building.group)
    }
    if (next.design.finishes !== prev?.design.finishes) {
      if (this.floors) disposeGeometry(this.floors)
      this.floors = flooring(this.materials, next.design.finishes)
      this.scene.add(this.floors)
    }
    if (next.design !== prev?.design) {
      this.renderer.shadowMap.needsUpdate = true
      for (const [id, object] of this.objects) {
        if (!next.design.items.some(item => item.id === id)) {
          disposeGeometry(object.group)
          this.objects.delete(id)
        }
      }
      for (const item of next.design.items) {
        const finish = next.design.finishes[roomAt(item.x, item.z) ?? 'living']
        const key = [item.model, JSON.stringify(item.custom), item.color, finish.fabric, finish.accent, finish.wood].join('-')
        const old = this.objects.get(item.id)
        if (!old || old.key !== key) {
          if (old) disposeGeometry(old.group)
          const group = furniture(this.materials, item, finish)
          group.userData.item = item.id
          this.objects.set(item.id, { group, key })
          this.scene.add(group)
        }
        this.position(item)
      }
    }
    this.highlight(next.design.items.find(item => item.id === next.selected))
    this.request()
  }

  position(item: Item) {
    const object = this.objects.get(item.id)?.group
    if (!object) return
    object.position.set(item.x, 0, item.z)
    object.rotation.y = item.angle * Math.PI / 180
    this.renderer.shadowMap.needsUpdate = true
  }

  showAlignment(snap?: Snap) {
    this.alignment.visible = !!(snap?.x || snap?.z)
    if (!snap || !this.alignment.visible) return
    const stroke = 1.5 / this.view.scale
    this.alignment.children.forEach((mesh, i) => {
      const match = i === 0 ? snap.x : snap.z
      mesh.visible = !!match
      if (!match) return
      const length = match.end - match.start + .62
      const center = (match.start + match.end) / 2
      mesh.position.set(i ? center : match.edge, .04, i ? match.edge : center)
      mesh.scale.set(i ? length : stroke, 1, i ? stroke : length)
    })
  }

  highlight(item?: Item, invalid = false) {
    this.outline.visible = Boolean(item)
    if (!item) return
    if (this.state.mode === 'plan' && this.state.dimensions) {
      this.gaps = invalid ? [] : clearanceGuides(item, this.state.design.items, this.state.design.fixtures)
    }
    this.line.color.set(invalid ? '#c54831' : '#007a59')
    const { width, depth } = itemProduct(item)
    const w = width / 100 + .082, d = depth / 100 + .082
    this.outline.position.set(item.x, .031, item.z)
    this.outline.rotation.y = item.angle * Math.PI / 180
    this.outline.children.forEach((side, i) => {
      const sign = i > 1 ? 1 : -1
      side.position.set(i % 2 ? sign * w / 2 : 0, 0, i % 2 ? 0 : sign * d / 2)
      side.scale.set(i % 2 ? .024 : w + .024, 1, i % 2 ? d : .024)
    })
  }

  aim(x: number, y: number) {
    const { left, top, width, height } = this.canvas.getBoundingClientRect()
    this.ray.setFromCamera(new Vector2(2 * (x - left) / width - 1, 1 - 2 * (y - top) / height), this.view.camera)
    return this.ray.ray.intersectPlane(floor, new Vector3())!
  }

  syncWalls() {
    const { mode, walls, room } = this.state
    if (this.building?.setWalls(mode === 'plan' ? 'low' : walls, this.view.yaw, room)) {
      this.renderer.shadowMap.needsUpdate = true
    }
  }

  pick(x: number, y: number) {
    this.aim(x, y)
    const result = this.ray.intersectObjects(Array.from(this.objects.values(), o => o.group), true)[0]
    if (!result) return
    if (this.state.mode === '3d' && this.building) {
      // Input can arrive before the first frame after a wall-mode change.
      this.syncWalls()
      const visible = this.building.group.children.filter(child => child.visible)
      const wall = this.ray.intersectObjects(visible, true).find(hit => (hit.object as Mesh).material !== this.materials.glass)
      if (wall && wall.distance < result.distance) return
    }
    const id = result.object.parent?.userData.item
    return this.state.design.items.find(item => item.id === id)
  }

  draw(quick = false) {
    this.view.project()
    this.syncWalls()
    if (this.outline.visible) {
      const stroke = Math.max(.02, 2 / this.view.scale)
      this.outline.children.forEach((side, i) => { side.scale[i % 2 ? 'x' : 'z'] = stroke })
    }
    if (this.state.mode === 'plan' && this.state.dimensions) {
      if (this.overlay.width !== this.canvas.width) this.overlay.width = this.canvas.width
      if (this.overlay.height !== this.canvas.height) this.overlay.height = this.canvas.height
      drawMeasurements(this.overlay, this.view, this.outline.visible ? this.gaps : undefined)
    }
    if (quick || !this.renderer.extensions.has('EXT_color_buffer_float')) {
      this.renderer.render(this.scene, this.view.camera)
    } else {
      this.light.composer.render()
    }
  }

  // Draw only on input. Defer the full ambient occlusion pass until motion settles.
  request(quick = false) {
    if (!this.state) return
    cancelAnimationFrame(this.frame)
    window.clearTimeout(this.finalFrame)
    this.frame = requestAnimationFrame(() => this.draw(quick))
    if (quick) this.finalFrame = window.setTimeout(() => this.request(), 135)
  }

  zoom(factor: number) {
    this.view.magnify(factor)
    this.request()
  }

  reset() {
    this.view.reset()
    this.request()
  }

  faceWall(yaw: number) {
    this.view.reset()
    this.view.yaw = yaw
    this.view.elevation = .61
    this.view.adjusted = true
    this.request()
  }

  photo() {
    const selected = this.outline.visible
    this.outline.visible = false
    this.draw()
    let image = this.canvas
    const plan = this.state.mode === 'plan'
    if (plan && this.state.dimensions) {
      image = document.createElement('canvas')
      image.width = this.canvas.width
      image.height = this.canvas.height
      const ctx = image.getContext('2d')!
      ctx.drawImage(this.canvas, 0, 0)
      ctx.drawImage(this.overlay, 0, 0)
    }
    image.toBlob(blob => {
      if (!blob) return
      const link = document.createElement('a')
      link.download = (plan ? t('Floor plan') : t('Apartment')) + '.png'
      link.href = URL.createObjectURL(blob)
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(link.href), 5000)
    })
    this.outline.visible = selected
    this.request()
  }

  dispose() {
    cancelAnimationFrame(this.frame)
    window.clearTimeout(this.finalFrame)
    disposeGeometry(this.scene)
    this.materials.dispose()
    this.line.dispose()
    this.guide.dispose()
    this.shadow.material.map?.dispose()
    this.shadow.material.dispose()
    this.light.dispose()
    this.renderer.dispose()
  }
}
