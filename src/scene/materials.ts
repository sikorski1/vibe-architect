import {
  CanvasTexture, Color, DoubleSide, MeshBasicMaterial, MeshStandardMaterial, RepeatWrapping,
  SRGBColorSpace, Texture, TextureLoader, type Material,
} from 'three'
import { floors, type Floor } from '../data/finishes.ts'

export function randomSequence(seed: number) {
  return () => {
    seed = Math.imul(1664525, seed) + 1013904223 >>> 0
    return seed / 4294967296
  }
}

export function paintMap(size: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  draw(canvas.getContext('2d')!)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.anisotropy = 4
  return texture
}

const neutral: Record<string, string> = {
  wood_floor: '#936e50', wooden_floor_02: '#cc9c75', oak_veneer_01: '#b1885e',
  herringbone: '#a77f59', rough_linen: '#9ab4d6', stone: '#d3d3d3', terrazzo: '#d2d2d2',
  hessian_380: '#b29370', wool_boucle: '#8a8072',
}

export class Materials {
  textures = new Map<string, Texture>()
  cache = new Map<string, Material>()

  async load() {
    const loader = new TextureLoader()
    await Promise.all(Object.keys(neutral).map(async name => {
      const url = new URL(`../resources/materials/${name}.webp`, import.meta.url)
      const texture = await loader.loadAsync(url.href).catch(() => null)
      if (!texture) return // Keep the surface's base color if a texture is unavailable.
      texture.colorSpace = SRGBColorSpace
      texture.wrapS = texture.wrapT = RepeatWrapping
      texture.anisotropy = 4
      this.textures.set(name, texture)
    }))
  }

  surface(color: string, map = '', metalness = 0) {
    const key = color + map + metalness
    const saved = this.cache.get(key)
    if (saved) return saved
    const tint = new Color(color)
    const texture = this.textures.get(map)
    if (texture) {
      const mean = new Color(neutral[map])
      tint.r /= mean.r
      tint.g /= mean.g
      tint.b /= mean.b
    }
    const material = new MeshStandardMaterial({
      color: tint, map: texture ?? null, metalness,
      roughness: metalness ? .38 : .87,
    })
    this.cache.set(key, material)
    return material
  }

  wood(color: string) { return this.surface(color, 'oak_veneer_01') }
  fabric(color: string) { return this.surface(color, 'rough_linen') }

  floor(id: Floor) {
    const { color, map } = floors[id]
    return this.surface(color, map)
  }

  glass = new MeshStandardMaterial({
    color: '#b3d2db', transparent: true, opacity: .24, depthWrite: false,
    roughness: .12, side: DoubleSide,
  })
  glow = new MeshBasicMaterial({ color: '#fff2cd' })

  dispose() {
    this.cache.forEach(m => m.dispose())
    this.textures.forEach(t => t.dispose())
    this.glass.dispose()
    this.glow.dispose()
  }
}
