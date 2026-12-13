import { DirectionalLight, HemisphereLight, Scene, type OrthographicCamera, type WebGLRenderer } from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { paintMap } from '../materials.ts'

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
    setLight(warm: boolean) {
      key.position.set(warm ? -6 : -4, warm ? 7 : 10, warm ? 6 : 7.5)
      key.color.set(warm ? '#ffb566' : '#fff4e3')
      key.intensity = warm ? 3.08 : 1.87
      sky.intensity = warm ? 1.32 : 1.81
      fill.intensity = warm ? .38 : .61
      fill.color.set(warm ? '#ffd4bc' : '#cce6ff')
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
