import { DirectionalLight, HemisphereLight, PointLight, Scene, type OrthographicCamera, type WebGLRenderer } from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import type { Item } from '../../data/catalog.ts'
import { height } from '../../data/apartment.ts'
import { Builder } from '../geometry.ts'
import { paintMap, type Materials } from '../materials.ts'

export const lighting = {
  studio: { name: 'Studio', direction: [-9, 10, 4.5], sun: '#fff4e3', strength: 1.87, sky: '#fdfeff', ambient: 1.81, fill: .61 },
  morning: { name: 'Morning', direction: [12, 5, 3], sun: '#ffe1a3', strength: 4.7, sky: '#e3efff', ambient: 2.45, fill: .68 },
  afternoon: { name: 'Afternoon', direction: [-10, 8, 6], sun: '#fff0cc', strength: 3.8, sky: '#f5f8ff', ambient: 2.54, fill: .7 },
  evening: { name: 'Evening', direction: [-13, 3.2, -2.4], sun: '#ffac62', strength: 5.3, sky: '#c0d0f0', ambient: 1.6, fill: .38 },
} as const
export type LightMode = keyof typeof lighting

// Only the sun sees the ceiling and uncut shell. Orbiting past a wall should
// reveal the interior without opening another source of sunlight.
export function sunMask(materials: Materials) {
  const b = new Builder(materials)
  function block(x: number, z: number, w: number, d: number, start = 0, end = height) {
    b.box(x, (start + end) / 2, z, w, end - start, d, '#ffffff')
  }
  block(2.5, 2.85, 6.05, 6.22, height, height + .14)
  block(8.7, 3.51, 6.8, 4.91, height, height + .14)
  block(2.55, -.12, 5.93, .24)
  block(5.47, .63, .26, 1.35)
  block(8.72, 1.22, 6.64, .26)
  block(5.84, 5.795, 12.44, .29)
  block(-.19, .33, .38, .66)
  block(-.19, 3.21, .38, 1.14)
  block(-.19, 5.195, .38, .91)
  block(11.88, 1.68, .36, .66)
  block(11.88, 4.82, .36, 1.66)
  for (const [x, z] of [[-.19, 1.65], [11.88, 3]]) {
    block(x, z, .38, 1.98, 2.15)
    block(x, z, .1, .076, 0, 2.15)
  }
  block(-.19, 4.26, .38, .96, 2.15)
  block(5.735, 5.35, 1.41, .6)
  block(6.04, 3.805, .1, 2.49)
  block(8.55, 4.03, .1, 3.24)
  block(6.41, 2.61, .84, .1)
  block(8.125, 2.61, .75, .1)
  const group = b.build()
  group.children.forEach(child => child.layers.set(1))
  return group
}

export function studio(scene: Scene, camera: OrthographicCamera, renderer: WebGLRenderer) {
  const sky = new HemisphereLight('#fdfeff', '#f9e3cf')
  const key = new DirectionalLight()
  key.target.position.set(5, 0, 3)
  key.castShadow = true
  key.shadow.mapSize.set(2048, 2048)
  Object.assign(key.shadow.camera, { left: -8.6, right: 8.6, top: 8.6, bottom: -8.6, near: .1, far: 45 })
  key.shadow.bias = -.00018
  key.shadow.normalBias = .016
  key.shadow.radius = 5
  const fill = new DirectionalLight()
  fill.position.set(5, 7, -4)
  scene.add(sky, key, key.target, fill)
  const lamps = Array.from({ length: 4 }, () => new PointLight('#ffbc74', 0, 2.7, 2))
  scene.add(...lamps)
  const background = paintMap(512, ctx => {
    const gradient = ctx.createRadialGradient(246, 202, 44, 261, 229, 391)
    gradient.addColorStop(0, '#efeee8')
    gradient.addColorStop(1, '#d2d7d0')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, 512, 512)
  })
  scene.background = background
  const composer = new EffectComposer(renderer)
  const ao = new GTAOPass(scene, camera, 1, 1)
  ao.updateGtaoMaterial({ radius: .55, thickness: .85, scale: 2.1, samples: 16, distanceFallOff: .8 })
  ao.updatePdMaterial({ radius: 5, samples: 12, rings: 2, depthPhi: 1.2 })
  ao.blendIntensity = .83
  const output = new OutputPass()
  composer.addPass(new RenderPass(scene, camera))
  composer.addPass(ao)
  composer.addPass(output)
  return {
    composer,
    setLight(mode: LightMode, orientation: number, items: Item[]) {
      const preset = lighting[mode]
      const [x, y, z] = preset.direction
      const angle = mode === 'studio' ? 0 : -orientation * Math.PI / 180
      key.position.set(5 + x * Math.cos(angle) - z * Math.sin(angle), y, 3 + z * Math.cos(angle) + x * Math.sin(angle))
      key.color.set(preset.sun)
      key.intensity = preset.strength
      if (mode === 'studio') key.shadow.camera.layers.disable(1)
      else key.shadow.camera.layers.enable(1)
      sky.color.set(preset.sky)
      sky.intensity = preset.ambient
      fill.intensity = preset.fill
      fill.color.set(mode === 'evening' ? '#ffd4bc' : '#cce6ff')
      const sources = mode === 'evening' ? items.filter(i => i.model === 'arstid' || i.model === 'tonstad') : []
      lamps.forEach((lamp, index) => {
        const item = sources[index]
        lamp.visible = !!item
        if (!item) return
        const tall = item.model === 'arstid'
        lamp.position.set(item.x, tall ? 1.31 : .95, item.z)
        lamp.intensity = tall ? 1.6 : .82
      })
    },
    dispose() {
      composer.dispose()
      ao.dispose()
      output.dispose()
      background.dispose()
      key.shadow.dispose()
    },
  }
}
