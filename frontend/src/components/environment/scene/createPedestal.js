import * as THREE from 'three'

/**
 * createPedestal
 * Builds the central diagnostic pedestal for the Sanctuary Solarium.
 * 
 * Refined PBR Materials (Phase 3):
 * - Base Tier: Terrazzo Plinth with procedural quartz aggregate texture & micro-normal
 * - Middle Tier: Translucent Frosted Optical Glass light collar with PMREM Fresnel response
 * - Upper Deck: Satin Brushed Titanium with micro-linear normal grain & restrained highlights
 * - Recessed glowing diagnostic disc (Phase 9 Avatar Anchor)
 * - Concentric hovering holographic rings (preserves 4.0m+ vertical character clearance)
 *
 * @param {THREE.Scene} scene - Target Three.js scene
 * @param {Object} [textures] - Procedural texture collection
 * @returns {Object} Pedestal group and animated ring references
 */
export function createPedestal(scene, textures = {}) {
  const pedestalGroup = new THREE.Group()
  pedestalGroup.name = 'PedestalGroup'

  // 1. Floor Grounding Ring (Architectural Inlay)
  const floorInlayGeo = new THREE.RingGeometry(1.78, 1.86, 64)
  const floorInlayMat = new THREE.MeshBasicMaterial({
    color: 0xD6C7EE,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.85,
  })
  const floorInlay = new THREE.Mesh(floorInlayGeo, floorInlayMat)
  floorInlay.rotation.x = -Math.PI / 2
  floorInlay.position.set(0, 0.004, 0)
  pedestalGroup.add(floorInlay)

  // Secondary fine boundary ring
  const boundaryRingGeo = new THREE.RingGeometry(2.35, 2.39, 64)
  const boundaryRingMat = new THREE.MeshBasicMaterial({
    color: 0xCBB8E5,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.60,
  })
  const boundaryRing = new THREE.Mesh(boundaryRingGeo, boundaryRingMat)
  boundaryRing.rotation.x = -Math.PI / 2
  boundaryRing.position.set(0, 0.003, 0)
  pedestalGroup.add(boundaryRing)

  // 2. Base Tier: Terrazzo Plinth with procedural stone aggregate
  const basePlinthGeo = new THREE.CylinderGeometry(1.58, 1.68, 0.15, 64)
  const basePlinthMat = new THREE.MeshStandardMaterial({
    color: 0xECE6F5,
    roughness: 0.28,
    metalness: 0.10,
  })

  if (textures.terrazzo) {
    const plinthDiffuse = textures.terrazzo.diffuseMap.clone()
    const plinthNormal = textures.terrazzo.normalMap.clone()
    plinthDiffuse.repeat.set(1.6, 1.6)
    plinthNormal.repeat.set(1.6, 1.6)
    plinthDiffuse.needsUpdate = true
    plinthNormal.needsUpdate = true

    basePlinthMat.map = plinthDiffuse
    basePlinthMat.normalMap = plinthNormal
    basePlinthMat.normalScale = new THREE.Vector2(0.3, 0.3)
  }

  const basePlinth = new THREE.Mesh(basePlinthGeo, basePlinthMat)
  basePlinth.position.set(0, 0.075, 0)
  basePlinth.receiveShadow = true
  basePlinth.castShadow = true
  pedestalGroup.add(basePlinth)

  // 3. Middle Tier: Translucent Frosted Glass Light Collar (PBR Transmission)
  const glassCollarGeo = new THREE.CylinderGeometry(1.42, 1.50, 0.11, 64)
  const glassCollarMat = new THREE.MeshPhysicalMaterial({
    color: 0xFFFFFF,
    transparent: true,
    opacity: 0.72,
    roughness: 0.16,
    transmission: 0.88,
    ior: 1.48,
    thickness: 0.5,
    specularIntensity: 0.85,
  })
  const glassCollar = new THREE.Mesh(glassCollarGeo, glassCollarMat)
  glassCollar.position.set(0, 0.205, 0)
  glassCollar.receiveShadow = true
  pedestalGroup.add(glassCollar)

  // 4. Upper Platform Deck: Satin Brushed Titanium
  const deckGeo = new THREE.CylinderGeometry(1.26, 1.34, 0.14, 64)
  const deckMat = new THREE.MeshStandardMaterial({
    color: 0xDED7EC,
    roughness: 0.30,
    metalness: 0.82,
  })

  if (textures.brushedTitanium) {
    deckMat.normalMap = textures.brushedTitanium
    deckMat.normalScale = new THREE.Vector2(0.25, 0.25)
  }

  const deck = new THREE.Mesh(deckGeo, deckMat)
  deck.name = 'pedestalDeck'
  deck.position.set(0, 0.33, 0)
  deck.receiveShadow = true
  deck.castShadow = true
  pedestalGroup.add(deck)

  // 5. Chamfered Top Bevel Rim (Brushed Titanium Trim)
  const rimTorusGeo = new THREE.TorusGeometry(1.24, 0.02, 16, 64)
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xC8BEDC,
    metalness: 0.85,
    roughness: 0.28,
  })
  const rimTorus = new THREE.Mesh(rimTorusGeo, rimMat)
  rimTorus.rotation.x = Math.PI / 2
  rimTorus.position.set(0, 0.40, 0)
  pedestalGroup.add(rimTorus)

  // 6. Recessed Central Diagnostic Disc (Phase 9 Avatar Placement Anchor)
  const diagnosticDiscGeo = new THREE.CylinderGeometry(0.98, 0.98, 0.015, 48)
  const diagnosticDiscMat = new THREE.MeshBasicMaterial({
    color: 0xDFCEF5,
    transparent: true,
    opacity: 0.90,
  })
  const diagnosticDisc = new THREE.Mesh(diagnosticDiscGeo, diagnosticDiscMat)
  diagnosticDisc.name = 'diagnosticDisc'
  diagnosticDisc.position.set(0, 0.408, 0)
  pedestalGroup.add(diagnosticDisc)

  // 7. Concentric Hovering Holographic Rings
  // Outer Holographic Diagnostic Ring (Tuned tube radius and luminous lavender hue)
  const outerRingGeo = new THREE.TorusGeometry(1.08, 0.016, 16, 96)
  const outerRingMat = new THREE.MeshBasicMaterial({
    color: 0x9D7BE8,
    transparent: true,
    opacity: 0.90,
    blending: THREE.AdditiveBlending,
  })
  const outerRing = new THREE.Mesh(outerRingGeo, outerRingMat)
  outerRing.name = 'outerRing'
  outerRing.rotation.x = Math.PI / 2.1
  outerRing.position.set(0, 0.74, 0)
  pedestalGroup.add(outerRing)

  // Inner Concentric Holographic Ring (Tuned tube radius and cyan/lavender glow)
  const innerRingGeo = new THREE.TorusGeometry(0.82, 0.013, 16, 80)
  const innerRingMat = new THREE.MeshBasicMaterial({
    color: 0x76B6FE,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
  })
  const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat)
  innerRing.name = 'innerRing'
  innerRing.rotation.x = Math.PI / 1.95
  innerRing.rotation.z = Math.PI / 6
  innerRing.position.set(0, 0.90, 0)
  pedestalGroup.add(innerRing)

  // 8. Concentric Holographic Pulse Wavefront (Phase 6.2 - Reusable Mesh)
  const pulseGeo = new THREE.RingGeometry(0.85, 0.98, 64)
  const pulseMat = new THREE.MeshBasicMaterial({
    color: 0xE8DFF5,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  const pulseMesh = new THREE.Mesh(pulseGeo, pulseMat)
  pulseMesh.name = 'diagnosticPulse'
  pulseMesh.rotation.x = -Math.PI / 2
  pulseMesh.position.set(0, 0.412, 0)
  pulseMesh.visible = false
  pedestalGroup.add(pulseMesh)

  scene.add(pedestalGroup)

  return {
    group: pedestalGroup,
    outerRing,
    innerRing,
    deck,
    pedestalDeck: deck,
    diagnosticDisc,
    glassCollar,
    pulseMesh,
  }
}
