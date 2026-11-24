import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import * as THREE from 'three'
import { SceneController } from './SceneController'

// Mock WebGLRenderer since JSDOM does not provide hardware WebGL
vi.mock('three', async (importOriginal) => {
  const actual = await importOriginal()
  class MockWebGLRenderer {
    constructor() {
      this.domElement = document.createElement('canvas')
      this.shadowMap = { enabled: false, type: 0 }
      this.toneMapping = 0
      this.toneMappingExposure = 1
    }
    setSize = vi.fn()
    setPixelRatio = vi.fn()
    render = vi.fn()
    compile = vi.fn()
    dispose = vi.fn()
    forceContextLoss = vi.fn()
  }
  return {
    ...actual,
    WebGLRenderer: MockWebGLRenderer,
  }
})

describe('SceneController - Phase 6 Interaction System', () => {
  let canvas
  let controller

  beforeEach(() => {
    canvas = document.createElement('canvas')
    canvas.width = 800
    canvas.height = 600
    canvas.getBoundingClientRect = vi.fn().mockReturnValue({
      left: 0,
      top: 0,
      width: 800,
      height: 600,
      right: 800,
      bottom: 600,
    })
  })

  afterEach(() => {
    if (controller) {
      controller.dispose()
      controller = null
    }
    vi.restoreAllMocks()
  })

  it('initializes interaction targets and state variables correctly', () => {
    controller = new SceneController(canvas)
    expect(controller.pulseActive).toBe(false)
    expect(controller.pulseProgress).toBe(0.0)
    expect(controller.pulseDuration).toBe(1.15)
    expect(controller.resonanceActive).toBe(false)
    expect(controller.particleSurgeActive).toBe(false)
    expect(controller.hoverPedestalFactor).toBe(0.0)
    expect(controller.interactiveTargets.length).toBeGreaterThanOrEqual(4)
  })

  it('activates diagnostic pulse, ring resonance, and particle surge on activatePedestal()', () => {
    const onPedestalActivate = vi.fn()
    controller = new SceneController(canvas, { onPedestalActivate })

    controller.activatePedestal()

    expect(controller.pulseActive).toBe(true)
    expect(controller.pulseProgress).toBe(0.0)
    expect(controller.resonanceActive).toBe(true)
    expect(controller.resonanceProgress).toBe(0.0)
    expect(controller.particleSurgeActive).toBe(true)
    expect(controller.particleSurgeProgress).toBe(0.0)
    expect(onPedestalActivate).toHaveBeenCalledTimes(1)

    // Pulse mesh should be visible when reduced motion is false
    expect(controller.env.pedestal.pulseMesh.visible).toBe(true)
    expect(controller.env.pedestal.pulseMesh.material.opacity).toBe(0.0)
  })

  it('triggers ring resonance independently', () => {
    controller = new SceneController(canvas)
    expect(controller.resonanceActive).toBe(false)

    controller.triggerRingResonance()
    expect(controller.resonanceActive).toBe(true)
    expect(controller.resonanceProgress).toBe(0.0)
  })

  it('triggers particle surge independently', () => {
    controller = new SceneController(canvas)
    expect(controller.particleSurgeActive).toBe(false)

    controller.triggerParticleSurge()
    expect(controller.particleSurgeActive).toBe(true)
    expect(controller.particleSurgeProgress).toBe(0.0)
  })

  it('resets all interactive animations when prefers-reduced-motion is enabled', () => {
    controller = new SceneController(canvas)
    controller.activatePedestal()
    expect(controller.pulseActive).toBe(true)
    expect(controller.resonanceActive).toBe(true)
    expect(controller.particleSurgeActive).toBe(true)

    controller.setReducedMotion(true)

    expect(controller.options.reducedMotion).toBe(true)
    expect(controller.pulseActive).toBe(false)
    expect(controller.resonanceActive).toBe(false)
    expect(controller.particleSurgeActive).toBe(false)
    expect(controller.env.pedestal.pulseMesh.visible).toBe(false)
    expect(controller.env.pedestal.pulseMesh.material.opacity).toBe(0.0)
  })

  it('distinguishes between intentional tap and vertical scroll drag', () => {
    controller = new SceneController(canvas)
    const activatePedestalSpy = vi.spyOn(controller, 'activatePedestal')

    // Simulate pointerdown at (100, 200)
    controller.handleCanvasPointerDown({ clientX: 100, clientY: 200 })
    expect(controller.pointerDownPos.x).toBe(100)
    expect(controller.pointerDownPos.y).toBe(200)

    // Simulate pointerup with large vertical drag (e.g. scroll gesture of 40px)
    controller.handleCanvasPointerUp({ clientX: 100, clientY: 240, pointerType: 'touch' })

    // Should NOT activate because hypot(0, 40) = 40 > 8px threshold
    expect(activatePedestalSpy).not.toHaveBeenCalled()

    // Simulate small tap within 8px
    vi.spyOn(controller, 'updateRaycasting').mockImplementation(() => {
      controller.hoveredObject = controller.env.pedestal.deck
    })
    controller.handleCanvasPointerDown({ clientX: 100, clientY: 200 })
    controller.handleCanvasPointerUp({ clientX: 102, clientY: 203, pointerType: 'touch' })

    // Should activate because hypot(2, 3) = 3.6 <= 8px threshold
    expect(activatePedestalSpy).toHaveBeenCalledTimes(1)
  })

  it('triggers ring resonance when ring is tapped', () => {
    controller = new SceneController(canvas)
    const resonanceSpy = vi.spyOn(controller, 'triggerRingResonance')

    vi.spyOn(controller, 'updateRaycasting').mockImplementation(() => {
      controller.hoveredObject = controller.env.pedestal.outerRing
    })

    controller.handleCanvasPointerDown({ clientX: 300, clientY: 300 })
    controller.handleCanvasPointerUp({ clientX: 301, clientY: 301, pointerType: 'mouse' })

    expect(resonanceSpy).toHaveBeenCalledTimes(1)
  })

  it('clears hover state and resets cursor when pointer leaves canvas', () => {
    const onHoverChange = vi.fn()
    controller = new SceneController(canvas, { onHoverChange })

    controller.hoveredObject = controller.env.pedestal.outerRing
    canvas.style.cursor = 'pointer'

    controller.handleCanvasPointerLeave()

    expect(controller.hoveredObject).toBeNull()
    expect(canvas.style.cursor).toBe('default')
    expect(controller.pointerDirty).toBe(true)
    expect(onHoverChange).toHaveBeenCalledWith(null)
  })

  it('disposes pulse geometry and material cleanly without memory leaks', () => {
    controller = new SceneController(canvas)
    const pulseMesh = controller.env.pedestal.pulseMesh
    const geomDisposeSpy = vi.spyOn(pulseMesh.geometry, 'dispose')
    const matDisposeSpy = vi.spyOn(pulseMesh.material, 'dispose')

    controller.dispose()

    expect(geomDisposeSpy).toHaveBeenCalled()
    expect(matDisposeSpy).toHaveBeenCalled()
  })
})
