import * as THREE from 'three'

/**
 * createProceduralTextures
 * Generates lightweight, zero-download procedural textures for the Sanctuary Solarium:
 * 1. Procedural Terrazzo Diffuse & Normal Maps: Quartz/marble aggregate variation
 * 2. Brushed Titanium Normal Map: Fine micro-linear satin streaks
 * 3. Procedural Dawn Environment Map: Soft lavender-rose-white gradient for PMREM reflections
 */

/**
 * Generates a procedural terrazzo texture with subtle quartz/marble aggregate flecks.
 * @returns {{ diffuseMap: THREE.CanvasTexture, normalMap: THREE.CanvasTexture }}
 */
export function createTerrazzoTextures() {
  const size = 512
  const diffuseCanvas = document.createElement('canvas')
  diffuseCanvas.width = size
  diffuseCanvas.height = size
  const dCtx = diffuseCanvas.getContext('2d')

  const normalCanvas = document.createElement('canvas')
  normalCanvas.width = size
  normalCanvas.height = size
  const nCtx = normalCanvas.getContext('2d')

  if (dCtx && nCtx) {
    // 1. Base Off-White Terrazzo Binder
    dCtx.fillStyle = '#FAF8FD'
    dCtx.fillRect(0, 0, size, size)

    // Base flat normal (RGB 128, 128, 255)
    nCtx.fillStyle = '#8080FF'
    nCtx.fillRect(0, 0, size, size)

    // Micro-granular noise pass across binder
    const imgData = dCtx.getImageData(0, 0, size, size)
    const normData = nCtx.getImageData(0, 0, size, size)
    const pixels = imgData.data
    const nPixels = normData.data

    // Subtle noise for non-repetitive micro-surface
    for (let i = 0; i < pixels.length; i += 4) {
      const noise = (Math.random() - 0.5) * 6
      pixels[i] = Math.min(255, Math.max(0, pixels[i] + noise))
      pixels[i + 1] = Math.min(255, Math.max(0, pixels[i + 1] + noise))
      pixels[i + 2] = Math.min(255, Math.max(0, pixels[i + 2] + noise))
    }
    dCtx.putImageData(imgData, 0, 0)

    // 2. Marble & Quartz Aggregate Chips
    // Soft lavender, pale rose quartz, subtle celestial grey-blue, muted plum flecks
    const chipColors = [
      'rgba(216, 206, 232, 0.45)', // Soft lavender quartz
      'rgba(247, 226, 236, 0.40)', // Blush rose quartz
      'rgba(224, 231, 236, 0.35)', // Celestial pale marble
      'rgba(235, 230, 245, 0.55)', // Crisp white marble
      'rgba(140, 122, 169, 0.18)', // Muted deep plum grain (very subtle)
    ]

    const chipCount = 1400
    for (let c = 0; c < chipCount; c++) {
      const cx = Math.random() * size
      const cy = Math.random() * size
      const radius = 0.8 + Math.random() * 2.8
      const color = chipColors[Math.floor(Math.random() * chipColors.length)]

      dCtx.fillStyle = color
      dCtx.beginPath()
      // Irregular polygonal chip shape
      const vertices = 4 + Math.floor(Math.random() * 3)
      for (let v = 0; v < vertices; v++) {
        const angle = (v / vertices) * Math.PI * 2 + (Math.random() - 0.5) * 0.4
        const r = radius * (0.7 + Math.random() * 0.6)
        const vx = cx + Math.cos(angle) * r
        const vy = cy + Math.sin(angle) * r
        if (v === 0) dCtx.moveTo(vx, vy)
        else dCtx.lineTo(vx, vy)
      }
      dCtx.closePath()
      dCtx.fill()

      // Subtle bump highlight in normal canvas
      const normalDelta = (Math.random() - 0.5) * 20
      nCtx.fillStyle = `rgb(${128 + normalDelta}, ${128 - normalDelta}, 255)`
      nCtx.beginPath()
      nCtx.arc(cx, cy, radius * 0.8, 0, Math.PI * 2)
      nCtx.fill()
    }
  }

  const diffuseMap = new THREE.CanvasTexture(diffuseCanvas)
  diffuseMap.wrapS = THREE.RepeatWrapping
  diffuseMap.wrapT = THREE.RepeatWrapping

  const normalMap = new THREE.CanvasTexture(normalCanvas)
  normalMap.wrapS = THREE.RepeatWrapping
  normalMap.wrapT = THREE.RepeatWrapping

  return { diffuseMap, normalMap }
}

/**
 * Generates a brushed titanium micro-linear normal map.
 * @returns {THREE.CanvasTexture}
 */
export function createBrushedTitaniumTexture() {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')

  if (ctx) {
    ctx.fillStyle = '#8080FF'
    ctx.fillRect(0, 0, size, size)

    // Horizontal micro-linear streaks
    for (let y = 0; y < size; y++) {
      const streak = (Math.random() - 0.5) * 16
      ctx.fillStyle = `rgb(${128 + streak}, 128, 255)`
      ctx.fillRect(0, y, size, 1)
    }
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(2, 6)
  return texture
}

/**
 * Creates an in-memory dawn equirectangular sky map for PMREM environment reflections.
 * Complementary to the Sanctuary Solarium palette (lavender, soft blush, clean off-white).
 * @param {THREE.WebGLRenderer} renderer
 * @returns {{ envMap: THREE.Texture, dispose: Function }}
 */
export function createDawnEnvironmentMap(renderer) {
  const width = 512
  const height = 256
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')

  if (ctx) {
    // Equirectangular dawn sky gradient
    const grad = ctx.createLinearGradient(0, 0, 0, height)
    grad.addColorStop(0.0, '#E8DFF5') // Zenith: Soft ethereal lavender
    grad.addColorStop(0.35, '#DDD1F2') // Upper sky
    grad.addColorStop(0.50, '#FDE2E4') // Horizon: Dawn blush rose glow
    grad.addColorStop(0.55, '#FAF8FD') // Bright horizon line
    grad.addColorStop(0.70, '#ECE4F7') // Lower ground reflection
    grad.addColorStop(1.0, '#DED6EC') // Nadir
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, width, height)

    // Soft warm sunlight disc in upper-right quadrant
    const sunGrad = ctx.createRadialGradient(width * 0.75, height * 0.35, 5, width * 0.75, height * 0.35, 90)
    sunGrad.addColorStop(0.0, 'rgba(255, 245, 235, 0.95)')
    sunGrad.addColorStop(0.4, 'rgba(253, 226, 228, 0.4)')
    sunGrad.addColorStop(1.0, 'rgba(232, 223, 245, 0.0)')
    ctx.fillStyle = sunGrad
    ctx.fillRect(0, 0, width, height)
  }

  const equirectTexture = new THREE.CanvasTexture(canvas)
  equirectTexture.mapping = THREE.EquirectangularReflectionMapping

  const pmremGenerator = new THREE.PMREMGenerator(renderer)
  pmremGenerator.compileEquirectangularShader()
  const renderTarget = pmremGenerator.fromEquirectangular(equirectTexture)
  const envMap = renderTarget.texture

  // Clean up intermediate generator and equirect texture
  pmremGenerator.dispose()
  equirectTexture.dispose()

  return {
    envMap,
    dispose: () => {
      renderTarget.dispose()
      envMap.dispose()
    },
  }
}
