import * as THREE from 'three'

/**
 * createLighting
 * Sets up a refined 4-point clinical lighting system for the Sanctuary Solarium:
 * 1. Warm natural dawn sunlight (Key Light with tuned PCF soft shadows & normalBias)
 * 2. Lavender/off-white hemisphere sky fill (Fill Light)
 * 3. Ethereal cyan rim accent (Rim Light)
 * 4. Internal pedestal core pulse light (Pedestal Light)
 * 5. Low-level ambient base light for soft shadows
 *
 * @param {THREE.Scene} scene - Target Three.js scene
 * @returns {Object} Object containing references to all configured lights
 */
export function createLighting(scene) {
  const lightsGroup = new THREE.Group()
  lightsGroup.name = 'LightingGroup'

  // 1. Key Light: Warm natural dawn sunlight beam
  const sunLight = new THREE.DirectionalLight(0xFFF5EB, 1.42)
  sunLight.name = 'KeySunLight'
  sunLight.position.set(7.5, 13.5, 6.0)
  sunLight.castShadow = true
  sunLight.shadow.mapSize.width = 1024
  sunLight.shadow.mapSize.height = 1024
  sunLight.shadow.camera.near = 1.5
  sunLight.shadow.camera.far = 28.0
  sunLight.shadow.camera.left = -5.5
  sunLight.shadow.camera.right = 5.5
  sunLight.shadow.camera.top = 5.5
  sunLight.shadow.camera.bottom = -5.5
  // Tuned shadow bias and normalBias to prevent acne while producing crisp contact shadows
  sunLight.shadow.bias = -0.00025
  sunLight.shadow.normalBias = 0.02
  lightsGroup.add(sunLight)

  // 2. Fill Light: Sky & Atrium Dome Bounce
  // Sky: Soft lavender (#E0D2F6), Ground: Sanctuary off-white (#F6F2FB)
  const hemiLight = new THREE.HemisphereLight(0xE0D2F6, 0xF6F2FB, 0.85)
  hemiLight.name = 'HemisphereFillLight'
  hemiLight.position.set(0, 12, 0)
  lightsGroup.add(hemiLight)

  // 3. Rim Light: Restrained ethereal cyan/blue medical accent
  const rimLight = new THREE.DirectionalLight(0xB9E5FB, 0.68)
  rimLight.name = 'RimAccentLight'
  rimLight.position.set(-8.0, 5.5, -5.5)
  lightsGroup.add(rimLight)

  // 4. Central Pedestal Core Light: Internal lavender illumination
  const pedestalLight = new THREE.PointLight(0xD8C4F8, 1.35, 6.0, 1.5)
  pedestalLight.name = 'PedestalCoreLight'
  pedestalLight.position.set(0, 0.55, 0)
  lightsGroup.add(pedestalLight)

  // 5. Ambient Base Fill: Maintains soft readability across all shadow areas
  const ambientLight = new THREE.AmbientLight(0xFAF8FD, 0.20)
  ambientLight.name = 'AmbientLight'
  lightsGroup.add(ambientLight)

  scene.add(lightsGroup)

  return {
    group: lightsGroup,
    sunLight,
    hemiLight,
    rimLight,
    pedestalLight,
    ambientLight,
  }
}
