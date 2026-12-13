import { MathUtils, OrthographicCamera, Vector3 } from 'three'
import { roomBounds, type Scope } from '../../data/apartment.ts'

export type Mode = '3d' | 'plan'

export class View {
  camera = new OrthographicCamera(-1, 1, 1, -1, .1, 90)
  target = new Vector3()
  width = 1
  height = 1
  room: Scope = 'all'
  mode: Mode = '3d'
  scale = 1
  zoom = 1
  yaw = 0
  elevation = 0
  portrait = false
  dimensions = false
  adjusted = false

  reset() {
    this.adjusted = false
    this.zoom = 1
    const plan = this.mode === 'plan'
    const [l, t, r, b] = roomBounds(this.room)
    const upright = this.portrait && this.room === 'all'
    const wide = this.width / this.height > 1.63
    this.yaw = plan ? (upright ? -Math.PI / 2 : 0) : upright ? -1.292 : wide ? .097 : .145
    if (!plan && this.room === 'living') this.yaw = -.32
    if (!plan && this.room === 'balcony') this.yaw = -.4
    if (!plan && this.room === 'bath') this.yaw = -.26
    this.elevation = plan ? Math.PI / 2 : upright ? 1.093 : this.room === 'all' ? .964 : .894
    this.target.set((l + r) / 2, plan ? 0 : this.room === 'all' ? .96 : .84, (t + b) / 2)
  }

  resize(width: number, height: number) {
    const changeFormat = (width / height > 1.63) !== (this.width / this.height > 1.63)
    this.width = width
    this.height = height
    const portrait = height > width * 1.33
    if (portrait !== this.portrait || (changeFormat && !this.adjusted && this.room === 'all')) {
      this.portrait = portrait
      this.reset()
    }
  }

  project() {
    const { width, height, room, elevation, yaw, target, camera } = this
    const small = width < 720, plan = this.mode === 'plan'
    const [l, t, r, b] = roomBounds(room)
    const cos = Math.abs(Math.cos(yaw)), sin = Math.abs(Math.sin(yaw))
    // Include the dimension lines in the fit, even on a single enlarged room.
    const measured = plan && this.dimensions
    const extra = measured ? (room === 'living' ? .92 : .7) : 0
    const across = (r - l) * cos + (b - t) * sin + extra
    const depth = (b - t) * cos + (r - l) * sin + extra
    const rise = Math.cos(elevation) * (room === 'all' ? 2.73 : 2.36)
    const tall = depth * Math.sin(elevation) + rise
    const short = height < 535
    const wide = width / height > 1.63
    const top = small ? 126 : height < 670 ? 76 : wide ? 81 : 96
    const bottom = short ? 67 : small ? 167 : height < 670 ? 110 : wide ? 126 : 146
    const margin = measured ? (small ? 16 : 36) : 0
    const usableWidth = width - (small ? 32 : 154) - margin
    const usableHeight = Math.max(height * .39, height - top - bottom - margin)
    this.scale = Math.min(usableWidth / across, usableHeight / tall) * this.zoom
    const cx = width / 2
    const cy = height / 2 + (top - bottom) / 2
    camera.left = -cx / this.scale
    camera.right = (width - cx) / this.scale
    camera.top = cy / this.scale
    camera.bottom = (cy - height) / this.scale
    camera.rotation.set(-elevation, yaw, 0, 'YXZ')
    camera.position.set(0, 0, 35).applyQuaternion(camera.quaternion).add(target)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }

  pan(dx: number, dy: number) {
    this.adjusted = true
    const x = dx / this.scale, z = dy / (this.scale * Math.sin(this.elevation))
    this.target.x = MathUtils.clamp(this.target.x - x * Math.cos(this.yaw) - z * Math.sin(this.yaw), -2.1, 12.35)
    this.target.z = MathUtils.clamp(this.target.z + x * Math.sin(this.yaw) - z * Math.cos(this.yaw), -.65, 6.32)
  }

  orbit(dx: number, dy: number) {
    this.adjusted = true
    this.yaw -= dx * .006
    this.elevation = MathUtils.clamp(this.elevation + dy * .006, .315, 1.534)
  }

  magnify(factor: number) {
    this.adjusted = true
    this.zoom = MathUtils.clamp(this.zoom * factor, .52, this.room === 'all' ? 5 : 3)
  }

  screenPoint(x: number, z: number) {
    const pixel = new Vector3(x, 0, z).project(this.camera)
    return { x: (pixel.x + 1) * this.width / 2, y: (1 - pixel.y) * this.height / 2 }
  }
}
