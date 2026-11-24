import * as THREE from 'three'

/**
 * createArchitecture
 * Procedurally generates the architectural structure of the Sanctuary Solarium:
 * 
 * 1. Terrazzo Sanctuary Floor with procedural marble/quartz aggregate normal response
 * 2. Panoramic Vaulted Glass Solarium Back-wall with physical transmission & PMREM Fresnel reflections
 * 3. Organic Ceramic Structural Ribs & Cantilever Vault Arches (7 repeating arches with porcelain clearcoat glaze)
 * 4. Overhead Atrium Vault Halo & Frosted Skylight Aperture
 * 5. Distant Botanical Silhouettes & Organic Terraces behind the glass openings
 * 6. Celestial Dawn Sky Gradient Dome
 *
 * @param {THREE.Scene} scene - Target Three.js scene
 * @param {Object} [textures] - Procedural texture collection
 * @returns {THREE.Group} Group containing the entire architectural structure
 */
export function createArchitecture(scene, textures = {}) {
  const archGroup = new THREE.Group()
  archGroup.name = 'SanctuaryArchitectureGroup'

  // =========================================================================
  // 1. Celestial Dawn Sky Gradient Dome (Distal Layer: Z ~ -14 to -22)
  // =========================================================================
  const skyCanvas = document.createElement('canvas')
  skyCanvas.width = 512
  skyCanvas.height = 512
  const skyCtx = skyCanvas.getContext('2d')
  if (skyCtx) {
    const skyGrad = skyCtx.createLinearGradient(0, 512, 0, 0)
    skyGrad.addColorStop(0.0, '#FAF8FD') // Ground horizon off-white
    skyGrad.addColorStop(0.25, '#FDE2E4') // Soft dawn blush rose
    skyGrad.addColorStop(0.55, '#E9E2F8') // Signature ANAHITHA lavender
    skyGrad.addColorStop(0.85, '#D8CEF6') // Soft celestial periwinkle
    skyGrad.addColorStop(1.0, '#C9BEF0') // Zenith
    skyCtx.fillStyle = skyGrad
    skyCtx.fillRect(0, 0, 512, 512)
  }
  const skyTexture = new THREE.CanvasTexture(skyCanvas)
  skyTexture.wrapS = THREE.ClampToEdgeWrapping
  skyTexture.wrapT = THREE.ClampToEdgeWrapping

  const skyGeo = new THREE.CylinderGeometry(18, 18, 16, 48, 1, true, -Math.PI * 0.55, Math.PI * 1.1)
  const skyMat = new THREE.MeshBasicMaterial({
    map: skyTexture,
    side: THREE.BackSide,
    depthWrite: false,
  })
  const skyDome = new THREE.Mesh(skyGeo, skyMat)
  skyDome.position.set(0, 6, -5.5)
  archGroup.add(skyDome)

  // =========================================================================
  // 2. Distant Botanical Silhouettes (Layered Nature Vista: Z ~ -6.5 to -8.5)
  // =========================================================================
  const botanicalMat1 = new THREE.MeshBasicMaterial({
    color: 0xC3B2DE,
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide,
  })
  const botanicalMat2 = new THREE.MeshBasicMaterial({
    color: 0xD8CAEB,
    transparent: true,
    opacity: 0.35,
    side: THREE.DoubleSide,
  })

  // Distant botanical terraces and soft canopy silhouettes
  const terraceGeo1 = new THREE.CylinderGeometry(9.6, 9.6, 2.4, 32, 1, true, -Math.PI * 0.45, Math.PI * 0.9)
  const terrace1 = new THREE.Mesh(terraceGeo1, botanicalMat1)
  terrace1.position.set(0, 1.2, -5.2)
  archGroup.add(terrace1)

  const terraceGeo2 = new THREE.CylinderGeometry(11.2, 11.2, 3.8, 32, 1, true, -Math.PI * 0.4, Math.PI * 0.8)
  const terrace2 = new THREE.Mesh(terraceGeo2, botanicalMat2)
  terrace2.position.set(0, 1.9, -5.8)
  archGroup.add(terrace2)

  // =========================================================================
  // 3. Panoramic Curved Glass Solarium Wall (Atrium Window: Z ~ -4.8)
  // Refined PBR physical transmission with PMREM Fresnel reflections
  // =========================================================================
  const glassGeo = new THREE.CylinderGeometry(8.2, 8.2, 8.2, 64, 1, true, -Math.PI * 0.42, Math.PI * 0.84)
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xF8F4FD,
    transparent: true,
    opacity: 0.35,
    roughness: 0.08,
    transmission: 0.90,
    ior: 1.46,
    thickness: 0.6,
    specularIntensity: 0.9,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
  const glassSolarium = new THREE.Mesh(glassGeo, glassMat)
  glassSolarium.position.set(0, 4.0, -4.8)
  archGroup.add(glassSolarium)

  // Horizontal Mullion Trim Bands on Glass (Satin Titanium Finish)
  const mullionMat = new THREE.MeshStandardMaterial({
    color: 0xDDD6EA,
    metalness: 0.65,
    roughness: 0.28,
  })
  const mullionHeights = [1.2, 3.2, 5.2, 7.2]
  mullionHeights.forEach((yPos) => {
    const mullionGeo = new THREE.CylinderGeometry(8.22, 8.22, 0.04, 64, 1, true, -Math.PI * 0.42, Math.PI * 0.84)
    const mullion = new THREE.Mesh(mullionGeo, mullionMat)
    mullion.position.set(0, yPos, -4.8)
    archGroup.add(mullion)
  })

  // =========================================================================
  // 4. Sanctuary Terrazzo Deck (Floor)
  // Refined with procedural quartz aggregate texture & micro-normal variation
  // =========================================================================
  const floorGeo = new THREE.CylinderGeometry(15, 15, 0.4, 64)
  
  // Configure terrazzo texture mapping on floor
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0xF0EBF5,
    roughness: 0.35,
    metalness: 0.06,
  })

  if (textures.terrazzo) {
    const floorDiffuse = textures.terrazzo.diffuseMap.clone()
    const floorNormal = textures.terrazzo.normalMap.clone()
    floorDiffuse.repeat.set(5, 5)
    floorNormal.repeat.set(5, 5)
    floorDiffuse.needsUpdate = true
    floorNormal.needsUpdate = true

    floorMat.map = floorDiffuse
    floorMat.normalMap = floorNormal
    floorMat.normalScale = new THREE.Vector2(0.35, 0.35)
  }

  const floor = new THREE.Mesh(floorGeo, floorMat)
  floor.position.set(0, -0.2, -1.0)
  floor.receiveShadow = true
  archGroup.add(floor)

  // Architectural Floor Concentric Inlays (Guiding eye toward the center)
  const inlayMat = new THREE.MeshBasicMaterial({
    color: 0xD8C8ED,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.75,
  })
  const ringDistances = [3.6, 5.2, 7.0]
  ringDistances.forEach((radius) => {
    const ringGeo = new THREE.RingGeometry(radius, radius + 0.045, 64)
    const ring = new THREE.Mesh(ringGeo, inlayMat)
    ring.rotation.x = -Math.PI / 2
    ring.position.set(0, 0.003, 0)
    archGroup.add(ring)
  })

  // =========================================================================
  // 5. Repeating Organic Ceramic Ribs & Cantilever Vault Arches (7 Ribs)
  // Premium Porcelain Glaze: MeshPhysicalMaterial with clearcoat 0.70 & clearcoatRoughness 0.10
  // =========================================================================
  const ribGlazedCeramicMat = new THREE.MeshPhysicalMaterial({
    color: 0xF2EDF6,
    roughness: 0.24,
    metalness: 0.06,
    clearcoat: 0.70,
    clearcoatRoughness: 0.10,
  })

  const ribTrimMat = new THREE.MeshStandardMaterial({
    color: 0xD8CEE8,
    metalness: 0.70,
    roughness: 0.28,
  })

  const archCount = 7
  for (let i = 0; i < archCount; i++) {
    const angle = -Math.PI * 0.38 + (i / (archCount - 1)) * (Math.PI * 0.76)
    const x = Math.sin(angle) * 8.1
    const z = -4.8 + Math.cos(angle) * 8.1 - 8.1

    // Vertical structural pillar column
    const pillarGeo = new THREE.CylinderGeometry(0.09, 0.13, 7.8, 16)
    const pillar = new THREE.Mesh(pillarGeo, ribGlazedCeramicMat)
    pillar.position.set(x, 3.7, z)
    pillar.castShadow = true
    pillar.receiveShadow = true
    archGroup.add(pillar)

    // Pillar base collar
    const baseCollarGeo = new THREE.CylinderGeometry(0.18, 0.22, 0.18, 16)
    const baseCollar = new THREE.Mesh(baseCollarGeo, ribTrimMat)
    baseCollar.position.set(x, 0.09, z)
    archGroup.add(baseCollar)

    // Smooth Cantilever Arch Rib curving gracefully toward the central vault ceiling
    const archCurve = new THREE.CubicBezierCurve3(
      new THREE.Vector3(x, 7.4, z),
      new THREE.Vector3(x * 0.75, 7.6, z * 0.65),
      new THREE.Vector3(x * 0.35, 7.1, z * 0.2),
      new THREE.Vector3(x * 0.12, 6.2, 0)
    )
    const ribTubeGeo = new THREE.TubeGeometry(archCurve, 24, 0.07, 14, false)
    const ribMesh = new THREE.Mesh(ribTubeGeo, ribGlazedCeramicMat)
    ribMesh.castShadow = true
    archGroup.add(ribMesh)
  }

  // =========================================================================
  // 6. Overhead Atrium Vault Halo & Skylight Aperture (Atrium Ceiling)
  // =========================================================================
  // Primary structural glazed halo ring
  const haloGeo = new THREE.TorusGeometry(3.3, 0.08, 16, 64)
  const haloMesh = new THREE.Mesh(haloGeo, ribGlazedCeramicMat)
  haloMesh.rotation.x = Math.PI / 2
  haloMesh.position.set(0, 6.18, 0)
  haloMesh.castShadow = true
  archGroup.add(haloMesh)

  // Secondary inner metallic halo ring
  const innerHaloGeo = new THREE.TorusGeometry(2.4, 0.04, 16, 64)
  const innerHalo = new THREE.Mesh(innerHaloGeo, ribTrimMat)
  innerHalo.rotation.x = Math.PI / 2
  innerHalo.position.set(0, 6.35, 0)
  archGroup.add(innerHalo)

  // Frosted Glass Skylight Disc
  const skylightGeo = new THREE.CircleGeometry(2.35, 48)
  const skylightMat = new THREE.MeshPhysicalMaterial({
    color: 0xFFFFFF,
    transparent: true,
    opacity: 0.62,
    roughness: 0.20,
    transmission: 0.86,
    ior: 1.48,
    side: THREE.DoubleSide,
  })
  const skylight = new THREE.Mesh(skylightGeo, skylightMat)
  skylight.rotation.x = Math.PI / 2
  skylight.position.set(0, 6.36, 0)
  archGroup.add(skylight)

  scene.add(archGroup)
  return archGroup
}
