import { ExtrudeGeometry, Group, Mesh, MeshBasicMaterial, PlaneGeometry, Shape } from 'three'
import { bounds, rooms, roomIds, type Rect } from '../../data/apartment.ts'
import type { Design } from '../../data/design.ts'
import { floors } from '../../data/finishes.ts'
import { paintMap, type Materials } from '../materials.ts'

export function foundation(materials: Materials) {
  const shape = new Shape()
  shape.moveTo(-.38, .24)
  shape.lineTo(5.6, .24)
  shape.lineTo(5.6, -1.09)
  shape.lineTo(12.06, -1.09)
  shape.lineTo(12.06, -5.94)
  shape.lineTo(-.38, -5.94)
  shape.lineTo(-.38, -5.76)
  shape.lineTo(-1.78, -5.76)
  shape.lineTo(-1.78, -.18)
  shape.lineTo(-.38, -.18)
  shape.closePath()
  const slab = new ExtrudeGeometry(shape, { depth: .23, bevelEnabled: false })
  slab.rotateX(-Math.PI / 2)
  slab.translate(0, -.235, 0)
  return new Mesh(slab, materials.surface('#e9e3d8'))
}

export function groundingShadow() {
  const [l, t, r, b] = bounds
  const w = r - l + 5, d = b - t + 5
  const texture = paintMap(1024, ctx => {
    ctx.scale(1024 / w, 1024 / d)
    ctx.translate(2.5 - l, 2.5 - t)
    for (const [blur, opacity, dx, dy] of [[56, .26, .19, .29], [19, .26, .02, .08], [6, .25, 0, .02]]) {
      ctx.filter = 'blur(' + blur + 'px)'
      ctx.fillStyle = 'rgba(45, 37, 26, ' + opacity + ')'
      ctx.beginPath()
      ctx.rect(-.38 + dx, -.24 + dy, 5.98, 6.18)
      ctx.rect(5.59 + dx, 1.09 + dy, 6.47, 4.85)
      ctx.rect(l + dx, .18 + dy, 1.41, 5.58)
      ctx.fill()
    }
  })
  const mesh = new Mesh(new PlaneGeometry(w, d), new MeshBasicMaterial({
    transparent: true, depthWrite: false, map: texture,
  }))
  mesh.rotation.x = -Math.PI / 2
  mesh.position.set((r + l) / 2, -.245, (b + t) / 2)
  mesh.renderOrder = -1
  return mesh
}

function floorSection(rect: Rect, size: number, degrees: number) {
  const [l, t, r, b] = rect
  const section = new PlaneGeometry(r - l, b - t)
  section.rotateX(-Math.PI / 2)
  section.translate((r + l) / 2, 0, (b + t) / 2)
  const p = section.getAttribute('position'), uv = section.getAttribute('uv')
  const angle = degrees * Math.PI / 180
  const sin = Math.sin(angle), cos = Math.cos(angle)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / size, z = p.getZ(i) / size
    uv.setXY(i, x * cos - z * sin, x * sin + z * cos)
  }
  return section
}

export function flooring(materials: Materials, finishes: Design['finishes']) {
  const floorsGroup = new Group()
  for (const id of roomIds) {
    const { floor, direction } = finishes[id]
    const map = floors[floor].map
    const scale = map === 'lazaro' ? 2.44 : map === 'wooden_floor_02' ? 3.08 : map === 'wood_floor' ? 1.9 : 2.4
    const angle = map === 'wood_floor' ? 90 : map === 'herringbone' || map === 'lazaro' ? 45 : 0
    for (const section of rooms[id].sections) {
      const mesh = new Mesh(floorSection(section, scale, angle + direction), materials.floor(floor))
      mesh.receiveShadow = true
      floorsGroup.add(mesh)
    }
  }
  return floorsGroup
}
