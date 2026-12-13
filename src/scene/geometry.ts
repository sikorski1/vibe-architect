import {
  BoxGeometry, CatmullRomCurve3, CylinderGeometry, Group, Mesh, SphereGeometry, TubeGeometry,
  Vector3, type BufferGeometry, type Material, type Object3D,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { Materials } from './materials.ts'

type Surface = Material | string
export type Point = [number, number, number]

export class Builder {
  materials: Materials
  parts: Mesh<BufferGeometry, Material>[] = []

  constructor(materials: Materials) {
    this.materials = materials
  }

  mesh(geometry: BufferGeometry, surface: Surface, x: number, y: number, z: number) {
    const material = typeof surface === 'string' ? this.materials.surface(surface) : surface
    const mesh = new Mesh(geometry, material)
    mesh.position.set(x, y, z)
    this.parts.push(mesh)
    return mesh
  }

  box(x: number, y: number, z: number, w: number, h: number, d: number, material: Surface, radius = 0) {
    const geometry = radius
      ? new RoundedBoxGeometry(w, h, d, radius > .025 ? 3 : 1, radius)
      : new BoxGeometry(w, h, d)
    return this.mesh(geometry, material, x, y, z)
  }

  cylinder(x: number, y: number, z: number, top: number, bottom: number, h: number, material: Surface, sides = 24) {
    return this.mesh(new CylinderGeometry(top, bottom, h, sides), material, x, y, z)
  }

  oval(x: number, y: number, z: number, rx: number, ry: number, rz: number, material: Surface) {
    const mesh = this.mesh(new SphereGeometry(1, 20, 12), material, x, y, z)
    mesh.scale.set(rx, ry, rz)
    return mesh
  }

  leg(from: Point, to: Point, bottom: number, top: number, material: Surface) {
    const a = new Vector3(...from), b = new Vector3(...to)
    const center = a.clone().lerp(b, .5)
    const leg = this.cylinder(center.x, center.y, center.z, top, bottom, a.distanceTo(b), material, 10)
    leg.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), b.sub(a).normalize())
    return leg
  }

  tube(points: Point[], radius: number, material: Surface) {
    const path = new CatmullRomCurve3(points.map(p => new Vector3(...p)))
    return this.mesh(new TubeGeometry(path, points.length * 4, radius, 8), material, 0, 0, 0)
  }

  // Batch fixed details by material while keeping each movable object independent.
  build() {
    const group = new Group()
    const batches = new Map<Material, BufferGeometry[]>()
    for (const mesh of this.parts) {
      const material = mesh.material
      const geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry
      mesh.updateMatrix()
      geometry.applyMatrix4(mesh.matrix)
      const batch = batches.get(material) ?? []
      batch.push(geometry)
      batches.set(material, batch)
    }
    for (const [material, parts] of batches) {
      const geometry = parts.length === 1 ? parts[0] : mergeGeometries(parts)
      const mesh = new Mesh(geometry, material)
      mesh.castShadow = !material.transparent
      mesh.receiveShadow = !material.transparent
      group.add(mesh)
    }
    this.parts = []
    return group
  }
}

export function disposeGeometry(object: Object3D) {
  object.traverse(child => {
    if (child instanceof Mesh) child.geometry.dispose()
  })
  object.removeFromParent()
}
