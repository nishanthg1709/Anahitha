import { useEffect, useRef, useState, useCallback } from 'react'
import { SceneController } from './scene/SceneController'
import './EnvironmentCanvas.css'

const STORAGE_KEY = 'anahitha_motion_choice'

/**
 * Checks whether WebGL is supported in the current runtime environment.
 */
function isWebGLSupported() {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl') || canvas.getContext('experimental-webgl') || canvas.getContext('webgl2'))
    )
  } catch {
    return false
  }
}

/**
 * Detects device orientation capabilities and iOS 13+ permission requirements.
 */
function detectMotionCapability() {
  if (typeof window === 'undefined') {
    return { supported: false, requiresPermission: false }
  }
  const isTouch =
    'ontouchstart' in window ||
    (navigator.maxTouchPoints && navigator.maxTouchPoints > 0) ||
    Boolean(window.matchMedia && window.matchMedia('(pointer: coarse)').matches)
  const hasOrientation = 'DeviceOrientationEvent' in window
  const requiresPermission =
    hasOrientation && typeof window.DeviceOrientationEvent?.requestPermission === 'function'

  return {
    supported: Boolean(isTouch && hasOrientation),
    requiresPermission,
  }
}

/**
 * EnvironmentCanvas
 * Dedicated React component wrapping the Sanctuary Solarium Three.js scene.
 *
 * Responsibilities:
 * - WebGL support detection and graceful CSS fallback
 * - ResizeObserver integration for responsive dimensions
 * - IntersectionObserver to halt rendering loop when scrolled offscreen
 * - Respects prefers-reduced-motion accessibility preference
 * - Optional mobile device-orientation camera parallax (Phase 5.3)
 * - Accessible opt-in control for iOS 13+ permission requirements
 * - Guaranteed memory cleanup and GPU resource disposal on unmount
 */
export default function EnvironmentCanvas({ className = '', style = {}, onHoverChange, onPedestalActivate, framing = 'center' }) {
  const containerRef = useRef(null)
  const canvasRef = useRef(null)
  const controllerRef = useRef(null)
  const [hasWebGL, setHasWebGL] = useState(true)

  // Motion states: 'unsupported' | 'prompt' | 'active' | 'paused' | 'denied' | 'disabled'
  const [motionState, setMotionState] = useState(() => {
    const capability = detectMotionCapability()
    if (!capability.supported) return 'unsupported'
    if (capability.requiresPermission) {
      try {
        const stored = sessionStorage.getItem(STORAGE_KEY)
        if (stored === 'denied') return 'denied'
        if (stored === 'granted') return 'active'
      } catch {}
      return 'prompt'
    }
    return 'active'
  })

  useEffect(() => {
    // 1. Verify WebGL support
    if (!isWebGLSupported()) {
      setHasWebGL(false)
      return
    }

    const canvas = canvasRef.current
    const container = containerRef.current
    if (!canvas || !container) return

    // 2. Reduced motion detection
    const motionMediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const reducedMotion = motionMediaQuery.matches

    if (reducedMotion) {
      setMotionState('disabled')
    }

    // 3. Initialize SceneController
    let controller = null
    try {
      controller = new SceneController(canvas, { reducedMotion, onHoverChange, onPedestalActivate, framing })
      controllerRef.current = controller

      // If mobile orientation is supported and doesn't require explicit iOS prompt, auto-enable
      const capability = detectMotionCapability()
      if (capability.supported && !reducedMotion) {
        if (!capability.requiresPermission) {
          controller.enableDeviceOrientation()
        } else {
          try {
            if (sessionStorage.getItem(STORAGE_KEY) === 'granted') {
              controller.enableDeviceOrientation()
            }
          } catch {}
        }
      }
    } catch (err) {
      console.warn('Three.js SceneController initialization failed, falling back to CSS:', err)
      setHasWebGL(false)
      return
    }

    const handleMotionChange = (e) => {
      const isReduced = e.matches
      controllerRef.current?.setReducedMotion(isReduced)
      if (isReduced) {
        setMotionState('disabled')
      } else {
        const capability = detectMotionCapability()
        if (capability.supported) {
          if (capability.requiresPermission) {
            try {
              const stored = sessionStorage.getItem(STORAGE_KEY)
              setMotionState(stored === 'granted' ? 'active' : stored === 'denied' ? 'denied' : 'prompt')
            } catch {
              setMotionState('prompt')
            }
          } else {
            setMotionState('active')
            controllerRef.current?.enableDeviceOrientation()
          }
        }
      }
    }
    motionMediaQuery.addEventListener('change', handleMotionChange)

    // 4. ResizeObserver for responsive canvas updates
    let resizeObserver = null
    if ('ResizeObserver' in window) {
      resizeObserver = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const { width, height } = entry.contentRect
          if (width > 0 && height > 0) {
            controllerRef.current?.resize(width, height)
          }
        }
      })
      resizeObserver.observe(container)
    }

    // 5. IntersectionObserver to pause rendering when out of viewport
    let intersectionObserver = null
    if ('IntersectionObserver' in window) {
      intersectionObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              controllerRef.current?.start()
            } else {
              controllerRef.current?.stop()
            }
          })
        },
        { threshold: 0.05 }
      )
      intersectionObserver.observe(container)
    }

    // 6. Cleanup on unmount
    return () => {
      motionMediaQuery.removeEventListener('change', handleMotionChange)
      if (resizeObserver) resizeObserver.disconnect()
      if (intersectionObserver) intersectionObserver.disconnect()
      if (controllerRef.current) {
        controllerRef.current.dispose()
        controllerRef.current = null
      }
    }
  }, [])

  // Sync framing updates dynamically if route or prop changes
  useEffect(() => {
    if (controllerRef.current && framing && typeof controllerRef.current.setFraming === 'function') {
      controllerRef.current.setFraming(framing)
    }
  }, [framing])

  // Explicit user gesture handler for iOS 13+ permission request
  const handleEnableMotion = useCallback(async () => {
    if (typeof window !== 'undefined' && typeof window.DeviceOrientationEvent?.requestPermission === 'function') {
      try {
        const response = await window.DeviceOrientationEvent.requestPermission()
        if (response === 'granted') {
          controllerRef.current?.enableDeviceOrientation()
          setMotionState('active')
          try { sessionStorage.setItem(STORAGE_KEY, 'granted') } catch {}
        } else {
          controllerRef.current?.disableDeviceOrientation()
          setMotionState('denied')
          try { sessionStorage.setItem(STORAGE_KEY, 'denied') } catch {}
        }
      } catch {
        controllerRef.current?.disableDeviceOrientation()
        setMotionState('denied')
        try { sessionStorage.setItem(STORAGE_KEY, 'denied') } catch {}
      }
    } else {
      controllerRef.current?.enableDeviceOrientation()
      setMotionState('active')
    }
  }, [])

  // Sync framing updates dynamically if route or prop changes
  useEffect(() => {
    if (controllerRef.current && framing && typeof controllerRef.current.setFraming === 'function') {
      controllerRef.current.setFraming(framing)
    }
  }, [framing])

  // User toggle handler to pause or resume motion tracking
  const handleToggleMotion = useCallback(() => {
    if (motionState === 'active') {
      controllerRef.current?.disableDeviceOrientation()
      setMotionState('paused')
    } else if (motionState === 'paused') {
      controllerRef.current?.enableDeviceOrientation()
      setMotionState('active')
    }
  }, [motionState])

  const hasInteractiveButton = motionState === 'prompt' || motionState === 'active' || motionState === 'paused'

  return (
    <div
      ref={containerRef}
      className={`environment-canvas-container ${className}`}
      style={style}
      aria-hidden={hasInteractiveButton || hasWebGL ? undefined : 'true'}
    >
      {/* Accessible Keyboard & Screen-Reader Pedestal Activation (Phase 6.2) */}
      {hasWebGL && (
        <button
          type="button"
          className="environment-pedestal-focus-btn"
          onClick={() => controllerRef.current?.activatePedestal()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              controllerRef.current?.activatePedestal()
            }
          }}
          aria-label="Activate Sanctuary Solarium Diagnostic Pedestal"
          title="Activate Diagnostic Pedestal (Press Enter or Space)"
        >
          <span className="environment-pedestal-focus-icon" aria-hidden="true">✦</span>
          <span className="environment-pedestal-focus-text">Activate Pedestal (Enter or Space)</span>
        </button>
      )}

      {/* Optional accessible mobile motion opt-in / toggle control */}
      {hasInteractiveButton && (
        <div className="environment-motion-wrapper">
          {motionState === 'prompt' && (
            <button
              type="button"
              className="environment-motion-btn environment-motion-prompt"
              onClick={handleEnableMotion}
              aria-label="Enable device tilt for subtle 3D camera parallax"
              title="Enable device tilt for subtle 3D camera parallax"
            >
              <span className="environment-motion-icon" aria-hidden="true">🧭</span>
              <span>Enable 3D Tilt</span>
            </button>
          )}

          {motionState === 'active' && (
            <button
              type="button"
              className="environment-motion-btn environment-motion-active"
              onClick={handleToggleMotion}
              aria-label="3D tilt motion active. Tap to pause."
              title="3D tilt motion active. Tap to pause."
            >
              <span className="environment-motion-dot" aria-hidden="true" />
              <span>3D Motion On</span>
            </button>
          )}

          {motionState === 'paused' && (
            <button
              type="button"
              className="environment-motion-btn environment-motion-paused"
              onClick={handleToggleMotion}
              aria-label="3D tilt motion paused. Tap to resume."
              title="3D tilt motion paused. Tap to resume."
            >
              <span className="environment-motion-icon" aria-hidden="true">✧</span>
              <span>3D Motion Paused</span>
            </button>
          )}
        </div>
      )}

      {hasWebGL ? (
        <canvas
          ref={canvasRef}
          className="environment-canvas-element"
          aria-hidden="true"
        />
      ) : (
        <div className="environment-canvas-fallback" aria-hidden="true">
          <div className="environment-fallback-glow" />
        </div>
      )}
    </div>
  )
}
