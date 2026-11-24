import * as THREE from 'three'
import { createEnvironment } from './createEnvironment'

/**
 * SceneController
 * Encapsulates Three.js lifecycle, static cinematic camera setup,
 * high-performance environmental animation loop, PMREM environment mapping,
 * and comprehensive GPU resource disposal.
 */
export class SceneController {
  constructor(canvas, options = {}) {
    this.canvas = canvas
    this.options = {
      reducedMotion: false,
      ...options,
    }

    this.width = canvas.clientWidth || 800
    this.height = canvas.clientHeight || 600
    this.aspect = this.width / this.height

    this.animationFrameId = null
    this.isRendering = false
    this.startTime = performance.now()
    this.lastTime = this.startTime

    // Responsive base architectural anchors (desktop, tablet, mobile)
    this.baseCameraPos = new THREE.Vector3(0, 1.35, 5.8)
    this.baseCameraTarget = new THREE.Vector3(0, 1.0, 0)

    // Pre-allocated vectors for additive camera model (0 GC churn)
    this.parallaxOffset = new THREE.Vector3(0, 0, 0)
    this.targetParallaxOffset = new THREE.Vector3(0, 0, 0)
    this.breathingOffset = new THREE.Vector3(0, 0, 0)
    this.currentLookAtOffset = new THREE.Vector3(0, 0, 0)
    this.targetLookAtOffset = new THREE.Vector3(0, 0, 0)
    this.finalCameraPos = new THREE.Vector3()
    this.finalLookAt = new THREE.Vector3()

    // Mobile Gyroscope / Device Orientation System (Phase 5.3)
    this.isOrientationActive = false
    this.calibratedBeta = null
    this.calibratedGamma = null
    this.rawBeta = null
    this.rawGamma = null

    // Interaction & Raycasting System (Phase 6.1)
    this.raycaster = new THREE.Raycaster()
    this.pointerNDC = new THREE.Vector2(-999, -999)
    this.interactiveTargets = []
    this.hoveredObject = null
    this.pointerDirty = false
    this.isPointerOverCanvas = false
    this.hitResults = []

    // Phase 6.2 - 6.4 Complete Interaction State Machine
    this.hoverPedestalFactor = 0.0
    this.hoverOuterRingFactor = 0.0
    this.hoverInnerRingFactor = 0.0

    // Diagnostic Harmonic Pulse (Phase 6.2)
    this.pulseActive = false
    this.pulseProgress = 0.0
    this.pulseDuration = 1.15
    this.pulseLightContribution = 0.0

    // Ring Resonance Alignment (Phase 6.3)
    this.resonanceActive = false
    this.resonanceProgress = 0.0
    this.resonanceDuration = 1.35

    // Biophilic Particle Surge (Phase 6.4)
    this.particleSurgeActive = false
    this.particleSurgeProgress = 0.0
    this.particleSurgeDuration = 1.5

    // Pointer-down tracking for clean click / tap discrimination (prevents scroll triggers)
    this.pointerDownPos = new THREE.Vector2(-999, -999)

    if (typeof window !== 'undefined') {
      window.__anahithaSceneController = this
    }

    this.init()
  }

  init() {
    this.setupScene()
    this.setupCamera()
    this.setupRenderer()
    this.buildScene()
    this.bindEvents()
    this.start()
  }

  setupScene() {
    this.scene = new THREE.Scene()
  }

  setupCamera() {
    // Cinematic wide perspective camera (~42 degrees)
    this.camera = new THREE.PerspectiveCamera(42, this.aspect, 0.1, 50)
    this.updateCameraForViewport()
  }

  applyCameraTransform() {
    if (!this.camera) return

    // Final Camera Position = Base Camera Position + Mouse Parallax Offset + Idle Breathing Offset
    this.finalCameraPos.copy(this.baseCameraPos).add(this.parallaxOffset).add(this.breathingOffset)
    this.camera.position.copy(this.finalCameraPos)

    // Final Look-At = Base Camera Target + Look-At Compensation Offset
    this.finalLookAt.copy(this.baseCameraTarget).add(this.currentLookAtOffset)
    this.camera.lookAt(this.finalLookAt)
  }

  updateCameraForViewport() {
    if (!this.camera) return

    const isChatFraming = this.options.framing === 'chat'

    // Responsive FOV and base camera anchor adjustments for portrait/mobile vs desktop
    if (this.width < 640) {
      // Mobile portrait (< 640)
      this.camera.fov = 48
      if (isChatFraming) {
        // Center the pedestal and rings cleanly in the top ~30% Solarium window
        this.baseCameraPos.set(0, 0.15, 5.8)
        this.baseCameraTarget.set(0, 0.25, 0)
      } else {
        this.baseCameraPos.set(0, 1.25, 7.0)
        this.baseCameraTarget.set(0, 0.95, 0)
      }
    } else if (this.width < 1024) {
      // Tablet (640 - 1023)
      this.camera.fov = 44
      if (isChatFraming) {
        // Frame pedestal and rings in the top Solarium stage
        this.baseCameraPos.set(0, 0.45, 5.6)
        this.baseCameraTarget.set(0, 0.50, 0)
      } else {
        this.baseCameraPos.set(0, 1.3, 6.4)
        this.baseCameraTarget.set(0, 0.98, 0)
      }
    } else {
      // Desktop standard (>= 1024)
      this.camera.fov = 42
      if (isChatFraming) {
        // Shift camera X and target X by +0.78m so the central pedestal, holographic rings,
        // and particle updraft are centered in the open left/center viewing aperture!
        this.baseCameraPos.set(0.78, 1.35, 5.8)
        this.baseCameraTarget.set(0.78, 1.0, 0)
      } else {
        this.baseCameraPos.set(0, 1.35, 5.8)
        this.baseCameraTarget.set(0, 1.0, 0)
      }
    }

    this.camera.updateProjectionMatrix()
    this.applyCameraTransform()
  }

  setupRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    })
    this.renderer.setSize(this.width, this.height, false)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.06
    this.renderer.shadowMap.enabled = true
    // Standard shadow map type compliant with modern Three.js
    this.renderer.shadowMap.type = THREE.PCFShadowMap
  }

  buildScene() {
    this.env = createEnvironment(this.scene, this.renderer)
    this.setupRaycastingTargets()
  }

  setupRaycastingTargets() {
    if (this.env?.pedestal) {
      const { deck, diagnosticDisc, outerRing, innerRing } = this.env.pedestal
      // Register dedicated interactive target meshes
      this.interactiveTargets = [diagnosticDisc, deck, outerRing, innerRing].filter(Boolean)
    }
  }

  bindEvents() {
    // Tab visibility handling: pause RAF when tab is hidden to save battery
    this.handleVisibility = () => {
      if (document.hidden) {
        this.stop()
      } else {
        this.lastTime = performance.now()
        this.start()
      }
    }
    document.addEventListener('visibilitychange', this.handleVisibility)

    // Pointer parallax tracking (desktop mouse / fine pointer only)
    this.handlePointerMove = (e) => {
      // If mobile gyroscope orientation is active, pointer does not compete
      if (this.isOrientationActive) return

      // Ignore touch gestures to prevent interfering with mobile page scrolling
      if (e.pointerType && e.pointerType !== 'mouse') return

      const w = window.innerWidth || 1
      const h = window.innerHeight || 1

      // Normalized coordinates [-1, 1]
      const ndcX = Math.max(-1, Math.min(1, (e.clientX / w) * 2 - 1))
      const ndcY = Math.max(-1, Math.min(1, -((e.clientY / h) * 2 - 1)))

      // Set target parallax offsets (clamped to specified maximums)
      // Horizontal: max ±0.35m
      // Vertical: max ±0.16m
      // Depth: max ±0.10m
      this.targetParallaxOffset.set(
        ndcX * 0.35,
        ndcY * 0.16,
        -ndcY * 0.10
      )

      // Look-at target compensation: max ±0.08m horizontal and vertical
      this.targetLookAtOffset.set(
        ndcX * 0.08,
        ndcY * 0.08,
        0
      )
    }

    // Smooth return to neutral center when pointer leaves the viewport
    this.handlePointerLeave = () => {
      if (this.isOrientationActive) return
      this.targetParallaxOffset.set(0, 0, 0)
      this.targetLookAtOffset.set(0, 0, 0)
    }

    // Mobile Device Orientation / Gyroscope Tracking (Phase 5.3)
    this.handleDeviceOrientation = (e) => {
      if (!this.isOrientationActive || this.options.reducedMotion) return

      // Ignore invalid or unavailable sensor values
      if (
        e.beta === null ||
        e.gamma === null ||
        typeof e.beta !== 'number' ||
        typeof e.gamma !== 'number' ||
        isNaN(e.beta) ||
        isNaN(e.gamma)
      ) {
        return
      }

      this.rawBeta = e.beta
      this.rawGamma = e.gamma

      // Initial neutral calibration on first valid orientation reading
      if (this.calibratedBeta === null || this.calibratedGamma === null) {
        this.calibratedBeta = e.beta
        this.calibratedGamma = e.gamma
        return
      }

      // Calculate relative delta from calibrated neutral holding angle
      const dGamma = e.gamma - this.calibratedGamma
      const dBeta = e.beta - this.calibratedBeta

      // Read current screen orientation angle (portrait vs landscape)
      let angle = 0
      if (typeof window.screen !== 'undefined' && window.screen.orientation?.angle !== undefined) {
        angle = window.screen.orientation.angle
      } else if (typeof window.orientation !== 'undefined') {
        angle = window.orientation
      }

      // Rotate deltas according to screen orientation
      let dx = dGamma
      let dy = dBeta

      if (angle === 90) {
        dx = -dBeta
        dy = dGamma
      } else if (angle === -90 || angle === 270) {
        dx = dBeta
        dy = -dGamma
      } else if (angle === 180) {
        dx = -dGamma
        dy = -dBeta
      }

      // Clamp to specified calibration ranges:
      // Gamma (horizontal roll): ±25 degrees
      // Beta (vertical pitch): ±20 degrees
      const clampedDX = Math.max(-25, Math.min(25, dx))
      const clampedDY = Math.max(-20, Math.min(20, dy))

      // Normalize to [-1, 1]
      const nx = clampedDX / 25.0
      const ny = clampedDY / 20.0

      // Map to Phase 5.2 camera movement boundaries:
      // X: max ±0.35m
      // Y: max ±0.16m
      // Z: max ±0.10m
      this.targetParallaxOffset.set(
        nx * 0.35,
        ny * 0.16,
        -ny * 0.10
      )

      // Look-at compensation: max ±0.08m horizontal and vertical
      this.targetLookAtOffset.set(
        nx * 0.08,
        ny * 0.08,
        0
      )
    }

    this.handleOrientationChange = () => {
      // Re-calibrate neutral holding angle on screen orientation change to prevent jumps
      this.calibratedBeta = null
      this.calibratedGamma = null
    }

    // Canvas pointer raycasting tracking (Phase 6.1)
    // Normalized strictly against actual canvas bounding rectangle
    this.handleCanvasPointerMove = (e) => {
      // Ignore touch gestures to prevent interfering with mobile vertical scrolling
      if (e.pointerType && e.pointerType !== 'mouse') return

      const rect = this.canvas.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) return

      const x = ((e.clientX - rect.left) / rect.width) * 2 - 1
      const y = -(((e.clientY - rect.top) / rect.height) * 2 - 1)

      // Only mark dirty if coordinates actually moved
      if (Math.abs(this.pointerNDC.x - x) > 0.0001 || Math.abs(this.pointerNDC.y - y) > 0.0001) {
        this.pointerNDC.set(x, y)
        this.pointerDirty = true
        this.isPointerOverCanvas = true
      }
    }

    this.handleCanvasPointerLeave = () => {
      this.isPointerOverCanvas = false
      this.pointerNDC.set(-999, -999)
      this.pointerDirty = true
      this.clearHoverState()
    }

    // Canvas pointer interaction: pointerdown & pointerup for intentional tap / click
    this.handleCanvasPointerDown = (e) => {
      this.pointerDownPos.set(e.clientX, e.clientY)
    }

    this.handleCanvasPointerUp = (e) => {
      if (this.pointerDownPos.x < 0) return

      // Measure distance to ensure this is an intentional tap/click, not a vertical scroll drag
      const dx = e.clientX - this.pointerDownPos.x
      const dy = e.clientY - this.pointerDownPos.y
      this.pointerDownPos.set(-999, -999)

      if (Math.hypot(dx, dy) > 8) {
        // Drag or scroll gesture - ignore
        return
      }

      // Update pointer coordinates and raycast immediately at tap location
      const rect = this.canvas.getBoundingClientRect()
      if (rect.width > 0 && rect.height > 0) {
        const x = ((e.clientX - rect.left) / rect.width) * 2 - 1
        const y = -(((e.clientY - rect.top) / rect.height) * 2 - 1)
        this.pointerNDC.set(x, y)
        this.isPointerOverCanvas = true
        this.updateRaycasting()
      }

      // If an interactive object was hit, trigger the appropriate action
      if (this.hoveredObject) {
        const name = this.hoveredObject.name
        if (name === 'pedestalDeck' || name === 'diagnosticDisc') {
          this.activatePedestal()
        } else if (name === 'outerRing' || name === 'innerRing') {
          this.triggerRingResonance()
        }
      }

      // If on touch device, clear hover immediately after tap so state doesn't stay stuck
      if (e.pointerType && e.pointerType !== 'mouse') {
        this.clearHoverState()
      }
    }

    window.addEventListener('pointermove', this.handlePointerMove, { passive: true })
    document.addEventListener('mouseleave', this.handlePointerLeave, { passive: true })
    window.addEventListener('pointerleave', this.handlePointerLeave, { passive: true })

    if (this.canvas) {
      this.canvas.addEventListener('pointermove', this.handleCanvasPointerMove, { passive: true })
      this.canvas.addEventListener('pointerleave', this.handleCanvasPointerLeave, { passive: true })
      this.canvas.addEventListener('pointerdown', this.handleCanvasPointerDown, { passive: true })
      this.canvas.addEventListener('pointerup', this.handleCanvasPointerUp, { passive: true })
    }
  }

  enableDeviceOrientation() {
    if (this.options.reducedMotion) return false
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) return false
    if (this.isOrientationActive) return true

    this.isOrientationActive = true
    this.calibratedBeta = null
    this.calibratedGamma = null
    this.targetParallaxOffset.set(0, 0, 0)
    this.targetLookAtOffset.set(0, 0, 0)

    window.addEventListener('deviceorientation', this.handleDeviceOrientation, { passive: true })
    window.addEventListener('orientationchange', this.handleOrientationChange, { passive: true })
    if (window.screen?.orientation) {
      window.screen.orientation.addEventListener('change', this.handleOrientationChange, { passive: true })
    }
    return true
  }

  disableDeviceOrientation() {
    if (!this.isOrientationActive) return

    this.isOrientationActive = false
    this.calibratedBeta = null
    this.calibratedGamma = null

    window.removeEventListener('deviceorientation', this.handleDeviceOrientation)
    window.removeEventListener('orientationchange', this.handleOrientationChange)
    if (window.screen?.orientation) {
      window.screen.orientation.removeEventListener('change', this.handleOrientationChange)
    }

    // Smooth return to neutral center
    this.targetParallaxOffset.set(0, 0, 0)
    this.targetLookAtOffset.set(0, 0, 0)
  }

  resize(width, height) {
    if (!this.canvas || !this.renderer || !this.camera) return
    this.width = width || this.canvas.clientWidth || 800
    this.height = height || this.canvas.clientHeight || 600
    this.aspect = this.width / this.height

    this.updateCameraForViewport()
    this.camera.aspect = this.aspect
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(this.width, this.height, false)
    this.pointerDirty = true
  }

  updateRaycasting() {
    if (!this.isPointerOverCanvas || this.pointerNDC.x < -1.5) {
      this.clearHoverState()
      return
    }

    if (!this.interactiveTargets.length || !this.camera) return

    this.raycaster.setFromCamera(this.pointerNDC, this.camera)
    this.hitResults.length = 0
    this.raycaster.intersectObjects(this.interactiveTargets, false, this.hitResults)

    if (this.hitResults.length > 0) {
      const topHit = this.hitResults[0].object
      if (this.hoveredObject !== topHit) {
        this.hoveredObject = topHit
        if (this.canvas) {
          this.canvas.style.cursor = 'pointer'
        }
        if (typeof this.options.onHoverChange === 'function') {
          this.options.onHoverChange(this.hoveredObject)
        }
      }
    } else {
      this.clearHoverState()
    }
  }

  clearHoverState() {
    if (this.hoveredObject !== null) {
      this.hoveredObject = null
      if (this.canvas) {
        this.canvas.style.cursor = 'default'
      }
      if (typeof this.options.onHoverChange === 'function') {
        this.options.onHoverChange(null)
      }
    }
  }

  /**
   * Diagnostic Harmonic Pulse Activation (Phase 6.2 - 6.4)
   * Triggers concentric holographic wavefront, core lighting burst, ring resonance,
   * and biophilic particle surge.
   */
  activatePedestal() {
    this.pulseActive = true
    this.pulseProgress = 0.0

    if (this.env?.pedestal?.pulseMesh) {
      this.env.pedestal.pulseMesh.visible = !this.options.reducedMotion
      this.env.pedestal.pulseMesh.scale.set(1.0, 1.0, 1.0)
      this.env.pedestal.pulseMesh.material.opacity = 0.0
    }

    // Coordinated environmental response
    this.triggerRingResonance()
    this.triggerParticleSurge()

    if (typeof this.options.onPedestalActivate === 'function') {
      this.options.onPedestalActivate()
    }
  }

  /**
   * Holographic Ring Resonance Activation (Phase 6.3)
   */
  triggerRingResonance() {
    this.resonanceActive = true
    this.resonanceProgress = 0.0
  }

  /**
   * Biophilic Particle Swirl Surge (Phase 6.4)
   */
  triggerParticleSurge() {
    this.particleSurgeActive = true
    this.particleSurgeProgress = 0.0
  }

  setReducedMotion(isReduced) {
    this.options.reducedMotion = isReduced
    if (isReduced) {
      if (this.isOrientationActive) {
        this.disableDeviceOrientation()
      }
      if (this.env?.pedestal?.pulseMesh) {
        this.env.pedestal.pulseMesh.visible = false
        this.env.pedestal.pulseMesh.material.opacity = 0.0
      }
      this.pulseActive = false
      this.resonanceActive = false
      this.particleSurgeActive = false
      this.parallaxOffset.set(0, 0, 0)
      this.targetParallaxOffset.set(0, 0, 0)
      this.breathingOffset.set(0, 0, 0)
      this.currentLookAtOffset.set(0, 0, 0)
      this.targetLookAtOffset.set(0, 0, 0)
      this.applyCameraTransform()
    }
  }

  setFraming(framing) {
    if (this.options.framing !== framing) {
      this.options.framing = framing
      this.updateCameraForViewport()
    }
  }

  start() {
    if (this.isRendering) return
    this.isRendering = true
    this.lastTime = performance.now()
    this.tick()
  }

  stop() {
    this.isRendering = false
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId)
      this.animationFrameId = null
    }
  }

  tick = () => {
    if (!this.isRendering) return

    const now = performance.now()
    // High-precision elapsed time in seconds
    const elapsedTime = (now - this.startTime) * 0.001

    // Delta-time calculation with 0.1s clamp to guarantee frame-rate independence
    // Clamping avoids massive motion jumps when browser freezes or stalls
    const rawDelta = (now - this.lastTime) * 0.001
    const deltaTime = Math.min(Math.max(rawDelta, 0), 0.1)
    this.lastTime = now

    // Normalization factor matching 60 FPS nominal baseline (dtFactor = 1.0 at 60 FPS)
    const dtFactor = deltaTime * 60.0

    // Phase 6.1 Raycasting Execution: only when pointer moved over canvas
    if (this.pointerDirty) {
      this.pointerDirty = false
      this.updateRaycasting()
    }

    // =========================================================================
    // Phase 6.2 - 6.4 Complete Environmental & Interaction Animation System
    // =========================================================================
    if (!this.options.reducedMotion && this.env) {
      // 1. Smooth hover factor interpolation using delta time
      const hoverLerp = 1.0 - Math.exp(-8.0 * deltaTime)
      const isPedestalHovered = this.hoveredObject && 
        (this.hoveredObject.name === 'pedestalDeck' || this.hoveredObject.name === 'diagnosticDisc')
      const isOuterRingHovered = this.hoveredObject && this.hoveredObject.name === 'outerRing'
      const isInnerRingHovered = this.hoveredObject && this.hoveredObject.name === 'innerRing'

      this.hoverPedestalFactor += ((isPedestalHovered ? 1.0 : 0.0) - this.hoverPedestalFactor) * hoverLerp
      this.hoverOuterRingFactor += ((isOuterRingHovered ? 1.0 : 0.0) - this.hoverOuterRingFactor) * hoverLerp
      this.hoverInnerRingFactor += ((isInnerRingHovered ? 1.0 : 0.0) - this.hoverInnerRingFactor) * hoverLerp

      // 2. Diagnostic Harmonic Pulse (Phase 6.2)
      if (this.pulseActive) {
        this.pulseProgress += deltaTime / this.pulseDuration
        if (this.pulseProgress >= 1.0) {
          this.pulseActive = false
          this.pulseProgress = 1.0
          this.pulseLightContribution = 0.0
          if (this.env?.pedestal?.pulseMesh) {
            this.env.pedestal.pulseMesh.visible = false
            this.env.pedestal.pulseMesh.material.opacity = 0.0
          }
        } else {
          const p = this.pulseProgress
          // Smooth cubic expansion from R=0.98m up to R ~ 2.55m
          const easeOut = 1.0 - Math.pow(1.0 - p, 3)
          const scale = 1.0 + easeOut * 1.6

          // Opacity rise and smooth fade
          let opacity = 0.0
          if (p < 0.15) {
            opacity = (p / 0.15) * 0.72
          } else {
            opacity = 0.72 * Math.pow(1.0 - (p - 0.15) / 0.85, 2)
          }

          if (this.env?.pedestal?.pulseMesh) {
            this.env.pedestal.pulseMesh.visible = true
            this.env.pedestal.pulseMesh.scale.set(scale, scale, 1.0)
            this.env.pedestal.pulseMesh.material.opacity = opacity
          }

          // Additive pulse light decay
          this.pulseLightContribution = 0.55 * Math.pow(1.0 - p, 2)
        }
      } else {
        this.pulseLightContribution = 0.0
      }

      // 3. Pedestal Visuals on Hover (Phase 6.2)
      if (this.env?.pedestal) {
        const { diagnosticDisc, deck } = this.env.pedestal
        if (diagnosticDisc) {
          diagnosticDisc.material.opacity = 0.85 + 0.15 * this.hoverPedestalFactor
        }
        if (deck && deck.material) {
          deck.material.roughness = 0.30 - 0.06 * this.hoverPedestalFactor
        }
      }

      // 4. Circadian Breathing + Additive Interactive Contributions (Phase 6.2 & 6.4)
      const breathPhase = Math.sin((elapsedTime * Math.PI * 2) / 8.0)
      const secondaryHarmonic = Math.sin((elapsedTime * Math.PI * 2) / 4.0) * 0.02
      const basePedestalIntensity = 1.15 * (1.0 + breathPhase * 0.08 + secondaryHarmonic)
      const baseHemiIntensity = 0.82 * (1.0 + breathPhase * 0.025)

      const hoverLightBoost = this.hoverPedestalFactor * 0.28
      const { pedestalLight, hemiLight } = this.env.lighting
      if (pedestalLight) {
        pedestalLight.intensity = Math.min(2.05, basePedestalIntensity + hoverLightBoost + this.pulseLightContribution)
      }
      if (hemiLight) {
        hemiLight.intensity = baseHemiIntensity + this.pulseLightContribution * 0.12
      }
      if (this.env.sunBeam) {
        this.env.sunBeam.material.opacity = 0.045 * (1.0 + breathPhase * 0.12) + this.pulseLightContribution * 0.012
      }

      // 5. Holographic Rings Counter-Rotation & Resonance (Phase 6.3)
      let resonanceFactor = 0.0
      if (this.resonanceActive) {
        this.resonanceProgress += deltaTime / this.resonanceDuration
        if (this.resonanceProgress >= 1.0) {
          this.resonanceActive = false
          this.resonanceProgress = 1.0
        } else {
          resonanceFactor = Math.sin(this.resonanceProgress * Math.PI)
        }
      }

      const { outerRing, innerRing } = this.env.pedestal
      if (outerRing && innerRing) {
        const outerSpeedBoost = 1.0 + 1.2 * this.hoverOuterRingFactor + 0.6 * resonanceFactor
        const innerSpeedBoost = 1.0 + 1.0 * this.hoverInnerRingFactor + 0.6 * resonanceFactor

        outerRing.rotation.z += 0.002 * dtFactor * outerSpeedBoost
        outerRing.position.y = 0.74 + Math.sin(elapsedTime * 1.05) * 0.025

        const tiltLean = (this.hoverOuterRingFactor > 0.01) ? this.pointerNDC.x * 0.04 * this.hoverOuterRingFactor : 0.0
        const outerBaseTilt = Math.PI / 2.1 + Math.cos(elapsedTime * 0.75) * 0.02
        outerRing.rotation.x = THREE.MathUtils.lerp(outerBaseTilt + tiltLean, Math.PI / 2, resonanceFactor * 0.35)

        innerRing.rotation.z -= 0.0035 * dtFactor * innerSpeedBoost
        innerRing.position.y = 0.90 + Math.cos(elapsedTime * 0.90) * 0.03
        const innerBaseTilt = Math.PI / 1.95 + Math.sin(elapsedTime * 0.65) * 0.025
        innerRing.rotation.x = THREE.MathUtils.lerp(innerBaseTilt, Math.PI / 2, resonanceFactor * 0.35)
        innerRing.rotation.y = Math.sin(elapsedTime * 0.5) * 0.02

        outerRing.material.opacity = Math.min(1.0, 0.78 + 0.18 * this.hoverOuterRingFactor + 0.15 * resonanceFactor)
        innerRing.material.opacity = Math.min(1.0, 0.85 + 0.15 * this.hoverInnerRingFactor + 0.15 * resonanceFactor)
      }

      // 6. Biophilic Micro-Particle Field with Surge Response (Phase 6.4)
      let surgeImpulse = 0.0
      if (this.particleSurgeActive) {
        this.particleSurgeProgress += deltaTime / this.particleSurgeDuration
        if (this.particleSurgeProgress >= 1.0) {
          this.particleSurgeActive = false
          this.particleSurgeProgress = 1.0
        } else {
          surgeImpulse = Math.sin(this.particleSurgeProgress * Math.PI)
        }
      }

      const { particles, particlePositions, particleData } = this.env
      if (particles && particlePositions && particleData) {
        const count = particleData.length
        for (let i = 0; i < count; i++) {
          const p = particleData[i]
          
          p.theta += p.orbitSpeed * dtFactor
          const currentRadius = p.radius + 
            Math.sin(elapsedTime * 0.6 + p.phaseOffset) * 0.06 +
            (p.radius < 2.0 ? surgeImpulse * 0.08 : 0.0)

          particlePositions[i * 3] = Math.cos(p.theta) * currentRadius
          particlePositions[i * 3 + 2] = Math.sin(p.theta) * currentRadius

          const surgeSpeed = (p.radius < 2.0 ? surgeImpulse * 0.0035 : 0.0)
          particlePositions[i * 3 + 1] += (p.speed + surgeSpeed) * dtFactor
          if (particlePositions[i * 3 + 1] > 3.8) {
            particlePositions[i * 3 + 1] = 0.42
          }
        }
        particles.geometry.attributes.position.needsUpdate = true
      }
    }

    // =====================================================================
    // 7. Cinematic Additive Camera System
    // =====================================================================
    if (!this.options.reducedMotion) {
      // Exponential decay smoothing: lambda factor = 5.0 (frame-rate independent lerp)
      const lerpFactor = 1.0 - Math.exp(-5.0 * deltaTime)
      this.parallaxOffset.lerp(this.targetParallaxOffset, lerpFactor)
      this.currentLookAtOffset.lerp(this.targetLookAtOffset, lerpFactor)

      // Idle Camera Breathing: ~16s natural human respiratory rhythm
      // Derived deterministically from elapsedTime (no drift)
      const breathePhase = (elapsedTime * Math.PI * 2) / 16.0
      // Subtle vertical breathing (max ±0.04m) and horizontal sway (max ±0.02m)
      this.breathingOffset.set(
        Math.cos(breathePhase) * 0.02,
        Math.sin(breathePhase) * 0.04,
        0
      )
    } else {
      this.parallaxOffset.set(0, 0, 0)
      this.breathingOffset.set(0, 0, 0)
      this.currentLookAtOffset.set(0, 0, 0)
    }

    // Apply additive camera transform (Base + Parallax + Breathing)
    this.applyCameraTransform()

    this.renderer.render(this.scene, this.camera)
    this.animationFrameId = requestAnimationFrame(this.tick)
  }

  dispose() {
    this.stop()
    this.disableDeviceOrientation()
    this.clearHoverState()

    document.removeEventListener('visibilitychange', this.handleVisibility)
    if (this.handlePointerMove) {
      window.removeEventListener('pointermove', this.handlePointerMove)
    }
    if (this.handlePointerLeave) {
      document.removeEventListener('mouseleave', this.handlePointerLeave)
      window.removeEventListener('pointerleave', this.handlePointerLeave)
    }

    if (this.canvas) {
      if (this.handleCanvasPointerMove) {
        this.canvas.removeEventListener('pointermove', this.handleCanvasPointerMove)
      }
      if (this.handleCanvasPointerLeave) {
        this.canvas.removeEventListener('pointerleave', this.handleCanvasPointerLeave)
      }
      if (this.handleCanvasPointerDown) {
        this.canvas.removeEventListener('pointerdown', this.handleCanvasPointerDown)
      }
      if (this.handleCanvasPointerUp) {
        this.canvas.removeEventListener('pointerup', this.handleCanvasPointerUp)
      }
      this.canvas.style.cursor = 'default'
    }
    this.interactiveTargets = []
    this.hitResults = []

    // Dispose procedural environment map
    if (this.env?.envMapResult) {
      this.env.envMapResult.dispose()
    }

    // Dispose pulse mesh
    if (this.env?.pedestal?.pulseMesh) {
      if (this.env.pedestal.pulseMesh.geometry) {
        this.env.pedestal.pulseMesh.geometry.dispose()
      }
      if (this.env.pedestal.pulseMesh.material) {
        this.env.pedestal.pulseMesh.material.dispose()
      }
    }
    if (this.env?.envMapResult) {
      this.env.envMapResult.dispose()
    }

    // Dispose procedural textures
    if (this.env?.textures) {
      if (this.env.textures.terrazzo) {
        this.env.textures.terrazzo.diffuseMap?.dispose()
        this.env.textures.terrazzo.normalMap?.dispose()
      }
      if (this.env.textures.brushedTitanium) {
        this.env.textures.brushedTitanium.dispose()
      }
    }

    // Deep recursive disposal of geometries, materials, and textures
    if (this.scene) {
      this.scene.traverse((obj) => {
        if (obj.geometry) {
          obj.geometry.dispose()
        }
        if (obj.material) {
          const materials = Array.isArray(obj.material) ? obj.material : [obj.material]
          materials.forEach((mat) => {
            if (mat.map) mat.map.dispose()
            if (mat.lightMap) mat.lightMap.dispose()
            if (mat.bumpMap) mat.bumpMap.dispose()
            if (mat.normalMap) mat.normalMap.dispose()
            if (mat.specularMap) mat.specularMap.dispose()
            if (mat.envMap) mat.envMap.dispose()
            mat.dispose()
          })
        }
      })
    }

    if (this.renderer) {
      this.renderer.dispose()
      if (typeof this.renderer.forceContextLoss === 'function') {
        this.renderer.forceContextLoss()
      }
    }

    this.scene = null
    this.camera = null
    this.renderer = null
    this.env = null

    if (typeof window !== 'undefined' && window.__anahithaSceneController === this) {
      delete window.__anahithaSceneController
    }
  }
}
