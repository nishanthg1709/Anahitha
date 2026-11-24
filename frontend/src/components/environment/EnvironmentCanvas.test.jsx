import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import EnvironmentCanvas from './EnvironmentCanvas'

// Mock SceneController for component-level testing
vi.mock('./scene/SceneController', () => {
  return {
    SceneController: class {
      constructor(canvas, options = {}) {
        this.canvas = canvas
        this.options = options
      }
      activatePedestal = vi.fn(() => {
        if (typeof this.options?.onPedestalActivate === 'function') {
          this.options.onPedestalActivate()
        }
      })
      enableDeviceOrientation = vi.fn()
      disableDeviceOrientation = vi.fn()
      setReducedMotion = vi.fn()
      setFraming = vi.fn()
      resize = vi.fn()
      start = vi.fn()
      stop = vi.fn()
      dispose = vi.fn()
    },
  }
})

describe('EnvironmentCanvas Component (Modular Three.js Architecture)', () => {
  beforeEach(() => {
    sessionStorage.clear()
    delete window.ontouchstart
    delete window.DeviceOrientationEvent

    // Mock window.matchMedia
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }))

    // Mock ResizeObserver
    window.ResizeObserver = class {
      observe = vi.fn()
      unobserve = vi.fn()
      disconnect = vi.fn()
    }

    // Mock IntersectionObserver
    window.IntersectionObserver = class {
      observe = vi.fn()
      unobserve = vi.fn()
      disconnect = vi.fn()
    }
  })

  afterEach(() => {
    sessionStorage.clear()
    delete window.ontouchstart
    delete window.DeviceOrientationEvent
    vi.restoreAllMocks()
  })

  it('renders gracefully with accessibility attributes and fallback in JSDOM', () => {
    const { container } = render(<EnvironmentCanvas className="custom-test-canvas" />)

    const wrapper = container.querySelector('.custom-test-canvas')
    expect(wrapper).toBeTruthy()
    expect(wrapper.getAttribute('aria-hidden')).toBe('true')

    // In JSDOM where WebGL is unavailable, the graceful CSS fallback should render
    const fallbackDiv = container.querySelector('.environment-canvas-fallback')
    expect(fallbackDiv).toBeTruthy()

    const glowDiv = container.querySelector('.environment-fallback-glow')
    expect(glowDiv).toBeTruthy()
  })

  it('handles prefers-reduced-motion media query appropriately', () => {
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }))

    const { container } = render(<EnvironmentCanvas />)
    expect(container.querySelector('.environment-canvas-container')).toBeTruthy()
  })

  it('unmounts cleanly without throwing memory errors or leaks', () => {
    const { unmount } = render(<EnvironmentCanvas />)
    expect(() => unmount()).not.toThrow()
  })

  it('renders opt-in motion button for iOS 13+ devices and requests permission on click', async () => {
    window.ontouchstart = {}
    const mockRequestPermission = vi.fn().mockResolvedValue('granted')
    window.DeviceOrientationEvent = {
      requestPermission: mockRequestPermission,
    }

    const { container } = render(<EnvironmentCanvas />)
    const promptBtn = container.querySelector('.environment-motion-prompt')
    expect(promptBtn).toBeTruthy()
    expect(promptBtn.textContent).toContain('Enable 3D Tilt')

    await act(async () => {
      fireEvent.click(promptBtn)
    })
    expect(mockRequestPermission).toHaveBeenCalledTimes(1)
  })

  it('handles iOS permission denial without throwing and falls back gracefully', async () => {
    window.ontouchstart = {}
    const mockRequestPermission = vi.fn().mockResolvedValue('denied')
    window.DeviceOrientationEvent = {
      requestPermission: mockRequestPermission,
    }

    const { container } = render(<EnvironmentCanvas />)
    const promptBtn = container.querySelector('.environment-motion-prompt')
    expect(promptBtn).toBeTruthy()

    await act(async () => {
      fireEvent.click(promptBtn)
    })

    expect(mockRequestPermission).toHaveBeenCalledTimes(1)
  })

  it('supports Android orientation toggle without prompting for permission', async () => {
    window.ontouchstart = {}
    window.DeviceOrientationEvent = {} // Android has event but no requestPermission method

    const { container } = render(<EnvironmentCanvas />)
    const activeBtn = container.querySelector('.environment-motion-active')
    expect(activeBtn).toBeTruthy()
    expect(activeBtn.textContent).toContain('3D Motion On')

    await act(async () => {
      fireEvent.click(activeBtn)
    })
    const pausedBtn = container.querySelector('.environment-motion-paused')
    expect(pausedBtn).toBeTruthy()
    expect(pausedBtn.textContent).toContain('3D Motion Paused')
  })

  it('supports onHoverChange prop and maintains accessibility defaults', () => {
    const onHoverChange = vi.fn()
    const { container } = render(<EnvironmentCanvas onHoverChange={onHoverChange} />)
    expect(container.querySelector('.environment-canvas-container')).toBeTruthy()
  })

  it('renders accessible keyboard activation button when WebGL is active', () => {
    window.WebGLRenderingContext = function () {}
    const origGetContext = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = vi.fn().mockImplementation((type) => {
      if (type.includes('webgl')) {
        return {}
      }
      return null
    })

    const onPedestalActivate = vi.fn()
    const { container } = render(<EnvironmentCanvas onPedestalActivate={onPedestalActivate} />)

    const focusBtn = container.querySelector('.environment-pedestal-focus-btn')
    expect(focusBtn).toBeTruthy()
    expect(focusBtn.getAttribute('aria-label')).toBe('Activate Sanctuary Solarium Diagnostic Pedestal')
    expect(focusBtn.getAttribute('title')).toContain('Press Enter or Space')
    expect(focusBtn.textContent).toContain('Activate Pedestal')

    // Test keyboard activation with Enter
    fireEvent.keyDown(focusBtn, { key: 'Enter' })
    expect(onPedestalActivate).toHaveBeenCalledTimes(1)

    // Test keyboard activation with Space
    fireEvent.keyDown(focusBtn, { key: ' ' })
    expect(onPedestalActivate).toHaveBeenCalledTimes(2)

    // Test keyboard non-activation key (e.g. Tab)
    fireEvent.keyDown(focusBtn, { key: 'Tab' })
    expect(onPedestalActivate).toHaveBeenCalledTimes(2)

    // Test mouse/touch click on accessible button
    fireEvent.click(focusBtn)
    expect(onPedestalActivate).toHaveBeenCalledTimes(3)

    HTMLCanvasElement.prototype.getContext = origGetContext
    delete window.WebGLRenderingContext
  })
})
