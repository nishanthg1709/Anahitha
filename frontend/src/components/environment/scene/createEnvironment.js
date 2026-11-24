import * as THREE from 'three'
import { createLighting } from './createLighting'
import { createArchitecture } from './createArchitecture'
import { createPedestal } from './createPedestal'
import {
  createTerrazzoTextures,
  createBrushedTitaniumTexture,
  createDawnEnvironmentMap,
} from './createProceduralTextures'

/**
 * createEnvironment
 * Orchestrates the complete 3D Sanctuary Solarium environment composition
 * with refined PBR materials, procedural textures, PMREM reflections,
 * and environmental animation foundations (sunbeams, dynamic particle field).
 *
 * @param {THREE.Scene} scene - Target Three.js scene
 * @param {THREE.WebGLRenderer} [renderer] - Three.js renderer for PMREM computation
 * @returns {Object} Structured references to architecture, pedestal, lighting, textures, particles, and sunbeam
 */
export function createEnvironment(scene, renderer) {
  // 1. Scene Atmospheric Mist matching ANAHITHA #FAF8FD
  // Tuned from 0.035 to 0.016 to preserve rich architectural depth and distal botanical vista
  scene.fog = new THREE.FogExp2(0xFAF8FD, 0.016)

  // 2. Procedural In-Memory Textures (Zero network download)
  const terrazzo = createTerrazzoTextures()
  const brushedTitanium = createBrushedTitaniumTexture()
  const textures = { terrazzo, brushedTitanium }

  // 3. Procedural Dawn Environment Map for PMREM physical reflections
  let envMapResult = null
  if (renderer) {
    try {
      envMapResult = createDawnEnvironmentMap(renderer)
      scene.environment = envMapResult.envMap
    } catch (err) {
      console.warn('PMREM environment map generation failed, using standard reflections:', err)
    }
  }

  // 4. Refined 4-Point Clinical Lighting
  const lighting = createLighting(scene)

  // 5. Procedural Atrium Architecture with Glazed Porcelain Ribs & Terrazzo Deck
  const architecture = createArchitecture(scene, textures)

  // 6. Central Diagnostic Pedestal with Brushed Titanium Deck & Frosted Glass Collar
  const pedestal = createPedestal(scene, textures)

  // 7. Atmospheric Dawn Sunbeam Cone (Volumetric Light Shaft)
  // Soft angled light cone linking upper dawn sky to the central pedestal
  const sunBeamGeo = new THREE.CylinderGeometry(0.8, 2.8, 9.5, 32, 1, true)
  const sunBeamMat = new THREE.MeshBasicMaterial({
    color: 0xFFF6EE,
    transparent: true,
    opacity: 0.085,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
  const sunBeam = new THREE.Mesh(sunBeamGeo, sunBeamMat)
  sunBeam.name = 'VolumetricDawnSunbeam'
  // Align beam along key sunlight vector toward pedestal
  sunBeam.position.set(3.4, 6.2, 2.6)
  sunBeam.lookAt(0, 0.4, 0)
  sunBeam.rotateX(Math.PI / 2)
  scene.add(sunBeam)

  // 8. Ambient Bio-Dust Micro-Particle Updraft Field (120 particles)
  const particleCount = 120
  const particleGeo = new THREE.BufferGeometry()
  const positions = new Float32Array(particleCount * 3)
  const particleData = []

  for (let i = 0; i < particleCount; i++) {
    const radius = 0.35 + Math.random() * 2.1
    const theta = Math.random() * Math.PI * 2
    const speed = 0.0018 + Math.random() * 0.0022
    const initialY = 0.42 + Math.random() * 3.4

    positions[i * 3] = Math.cos(theta) * radius
    positions[i * 3 + 1] = initialY
    positions[i * 3 + 2] = Math.sin(theta) * radius

    particleData.push({
      radius,
      theta,
      speed,
      phaseOffset: Math.random() * Math.PI * 2,
      orbitSpeed: 0.0012 + (Math.random() - 0.5) * 0.001,
    })
  }

  particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3))

  const particleMat = new THREE.PointsMaterial({
    color: 0x9E86E8,
    size: 0.068,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })

  const particles = new THREE.Points(particleGeo, particleMat)
  particles.name = 'AmbientBioDustParticles'
  scene.add(particles)

  return {
    lighting,
    architecture,
    pedestal,
    textures,
    envMapResult,
    sunBeam,
    particles,
    particlePositions: positions,
    particleData,
  }
}
