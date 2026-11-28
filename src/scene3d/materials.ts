import * as THREE from 'three'
import type { MpcTheme } from './types'

function createSoftboxTexture(tint = [255, 252, 245]): THREE.CanvasTexture {
  const S = 128
  const c = document.createElement('canvas')
  c.width = S
  c.height = S
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(S / 2, S / 2, S * 0.06, S / 2, S / 2, S * 0.5)
  g.addColorStop(0, `rgb(${tint[0]}, ${tint[1]}, ${tint[2]})`)
  g.addColorStop(0.45, `rgba(${tint[0]}, ${tint[1]}, ${tint[2]}, 0.74)`)
  g.addColorStop(0.78, `rgba(${tint[0]}, ${tint[1]}, ${tint[2]}, 0.24)`)
  g.addColorStop(1, `rgba(${tint[0]}, ${tint[1]}, ${tint[2]}, 0)`)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, S, S)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/**
 * Product photography studio environment with feathered softboxes & negative fill,
 * giving the powder-coated steel chassis and rubber pads tactile studio reflections.
 */
export function createStudioEnvironment(
  renderer: THREE.WebGLRenderer,
  theme: MpcTheme = 'beige',
): {
  texture: THREE.Texture
  dispose: () => void
} {
  const pmrem = new THREE.PMREMGenerator(renderer)
  pmrem.compileEquirectangularShader()

  const envScene = new THREE.Scene()
  envScene.background = new THREE.Color(theme === 'blue' ? 0x2a3342 : 0x5c5850)

  const warmSoftTex = createSoftboxTexture(theme === 'blue' ? [246, 248, 255] : [255, 251, 243])
  const coolSoftTex = createSoftboxTexture([224, 236, 255])

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(110, 110).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: theme === 'blue' ? 0x3b485e : 0xbdb7ab }),
  )
  floor.position.y = -14
  envScene.add(floor)

  const backWall = new THREE.Mesh(
    new THREE.PlaneGeometry(100, 48),
    new THREE.MeshBasicMaterial({ color: theme === 'blue' ? 0x344156 : 0x9e988e }),
  )
  backWall.position.set(0, 6, -34)
  envScene.add(backWall)

  // Overhead diffused studio softbox
  const topSoftbox = new THREE.Mesh(
    new THREE.PlaneGeometry(54, 42).rotateX(Math.PI / 2),
    new THREE.MeshBasicMaterial({
      map: warmSoftTex,
      transparent: true,
      color: theme === 'blue' ? new THREE.Color(1.75, 1.8, 1.92) : new THREE.Color(1.85, 1.82, 1.76),
    }),
  )
  topSoftbox.position.set(-2, 26, 2)
  envScene.add(topSoftbox)

  // Left-front warm key softbox
  const keyStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 24),
    new THREE.MeshBasicMaterial({
      map: warmSoftTex,
      transparent: true,
      color: new THREE.Color(2.1, 2.04, 1.94),
    }),
  )
  keyStrip.position.set(-26, 18, 20)
  keyStrip.lookAt(0, 0, 0)
  envScene.add(keyStrip)

  // Cool right-rear rim strip
  const rimStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 16),
    new THREE.MeshBasicMaterial({
      map: coolSoftTex,
      transparent: true,
      color: new THREE.Color(1.45, 1.54, 1.72),
    }),
  )
  rimStrip.position.set(26, 15, -20)
  rimStrip.lookAt(0, 0, 0)
  envScene.add(rimStrip)

  // Subtle front fill card
  const frontFill = new THREE.Mesh(
    new THREE.PlaneGeometry(38, 18),
    new THREE.MeshBasicMaterial({
      map: warmSoftTex,
      transparent: true,
      color: new THREE.Color(1.08, 1.06, 1.02),
    }),
  )
  frontFill.position.set(4, 10, 30)
  frontFill.lookAt(0, 0, 0)
  envScene.add(frontFill)

  // Negative fill flags for crisp hardware edge contour
  const flagMat = new THREE.MeshBasicMaterial({ color: theme === 'blue' ? 0x161c26 : 0x35332f })
  const leftFlag = new THREE.Mesh(new THREE.PlaneGeometry(28, 16), flagMat)
  leftFlag.position.set(-34, 2, -6)
  leftFlag.lookAt(0, 2, 0)
  envScene.add(leftFlag)

  const rightFlag = new THREE.Mesh(new THREE.PlaneGeometry(28, 16), flagMat)
  rightFlag.position.set(34, 2, 8)
  rightFlag.lookAt(0, 2, 0)
  envScene.add(rightFlag)

  const rt = pmrem.fromScene(envScene, 0.055)
  pmrem.dispose()
  warmSoftTex.dispose()
  coolSoftTex.dispose()

  envScene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose()
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose())
      else obj.material.dispose()
    }
  })

  return {
    texture: rt.texture,
    dispose() {
      rt.dispose()
    },
  }
}

/**
 * Warm walnut workbench & mid-century studio room PMREM environment, matching te-cd-player.
 */
export function createWoodStudioEnvironment(renderer: THREE.WebGLRenderer): {
  texture: THREE.Texture
  dispose: () => void
} {
  const pmrem = new THREE.PMREMGenerator(renderer)
  pmrem.compileEquirectangularShader()

  const envScene = new THREE.Scene()
  envScene.background = new THREE.Color(0x423a33)

  const warmSoftTex = createSoftboxTexture([255, 246, 234])
  const coolSoftTex = createSoftboxTexture([232, 240, 255])

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(90, 90).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x876f58 }),
  )
  floor.position.y = -12
  envScene.add(floor)

  const backWall = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 38),
    new THREE.MeshBasicMaterial({ color: 0x62564b }),
  )
  backWall.position.set(0, 4, -28)
  envScene.add(backWall)

  const topSoftbox = new THREE.Mesh(
    new THREE.PlaneGeometry(46, 36).rotateX(Math.PI / 2),
    new THREE.MeshBasicMaterial({
      map: warmSoftTex,
      transparent: true,
      color: new THREE.Color(1.85, 1.83, 1.79),
    }),
  )
  topSoftbox.position.set(-2, 22, 2)
  envScene.add(topSoftbox)

  const keyStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(26, 22),
    new THREE.MeshBasicMaterial({
      map: warmSoftTex,
      transparent: true,
      color: new THREE.Color(2.15, 2.1, 2.0),
    }),
  )
  keyStrip.position.set(-22, 16, 16)
  keyStrip.lookAt(0, 0, 0)
  envScene.add(keyStrip)

  const rimStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(26, 14),
    new THREE.MeshBasicMaterial({
      map: coolSoftTex,
      transparent: true,
      color: new THREE.Color(1.4, 1.48, 1.62),
    }),
  )
  rimStrip.position.set(22, 13, -16)
  rimStrip.lookAt(0, 0, 0)
  envScene.add(rimStrip)

  const frontFill = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 16),
    new THREE.MeshBasicMaterial({
      map: warmSoftTex,
      transparent: true,
      color: new THREE.Color(1.1, 1.08, 1.04),
    }),
  )
  frontFill.position.set(4, 8, 26)
  frontFill.lookAt(0, 0, 0)
  envScene.add(frontFill)

  const flagMat = new THREE.MeshBasicMaterial({ color: 0x353432 })
  const leftFlag = new THREE.Mesh(new THREE.PlaneGeometry(24, 14), flagMat)
  leftFlag.position.set(-28, 2, -6)
  leftFlag.lookAt(0, 2, 0)
  envScene.add(leftFlag)

  const rightFlag = new THREE.Mesh(new THREE.PlaneGeometry(24, 14), flagMat)
  rightFlag.position.set(28, 2, 8)
  rightFlag.lookAt(0, 2, 0)
  envScene.add(rightFlag)

  const rt = pmrem.fromScene(envScene, 0.055)
  pmrem.dispose()
  warmSoftTex.dispose()
  coolSoftTex.dispose()

  envScene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose()
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose())
      else obj.material.dispose()
    }
  })

  return {
    texture: rt.texture,
    dispose() {
      rt.dispose()
    },
  }
}

/**
 * Procedural fine powder-coated steel micro-grain PBR maps (Akai 90s enamel chassis finish).
 */
export function createPowderCoatMaps(repeatX = 6, repeatY = 5): {
  normalMap: THREE.DataTexture
  roughnessMap: THREE.DataTexture
  dispose: () => void
} {
  const size = 256
  const height = new Float32Array(size * size)

  let seed = 2000
  const rand = () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }
  for (let i = 0; i < size * size; i++) {
    height[i] = rand()
  }

  // Two light blur passes create subtle Akai powder-coat stipple rather than sharp static noise
  const blurOnce = (src: Float32Array) => {
    const out = new Float32Array(size * size)
    const at = (x: number, y: number) => src[((y + size) % size) * size + ((x + size) % size)]
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        out[y * size + x] =
          at(x, y) * 0.44 +
          (at(x - 1, y) + at(x + 1, y) + at(x, y - 1) + at(x, y + 1)) * 0.14
      }
    }
    return out
  }
  const smooth = blurOnce(blurOnce(height))

  const normalData = new Uint8Array(size * size * 4)
  const roughData = new Uint8Array(size * size * 4)
  const strength = 2.1
  const sAt = (x: number, y: number) => smooth[((y + size) % size) * size + ((x + size) % size)]

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4
      const dx = (sAt(x + 1, y) - sAt(x - 1, y)) * strength
      const dy = (sAt(x, y + 1) - sAt(x, y - 1)) * strength
      const invLen = 1 / Math.hypot(dx, dy, 1)
      normalData[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255)
      normalData[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255)
      normalData[idx + 2] = Math.round((invLen * 0.5 + 0.5) * 255)
      normalData[idx + 3] = 255

      const rVal = Math.round((0.84 + (smooth[y * size + x] - 0.5) * 0.22) * 255)
      roughData[idx] = rVal
      roughData[idx + 1] = rVal
      roughData[idx + 2] = rVal
      roughData[idx + 3] = 255
    }
  }

  const normalMap = new THREE.DataTexture(normalData, size, size, THREE.RGBAFormat)
  normalMap.wrapS = THREE.RepeatWrapping
  normalMap.wrapT = THREE.RepeatWrapping
  normalMap.repeat.set(repeatX, repeatY)
  normalMap.needsUpdate = true

  const roughnessMap = new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat)
  roughnessMap.wrapS = THREE.RepeatWrapping
  roughnessMap.wrapT = THREE.RepeatWrapping
  roughnessMap.repeat.set(repeatX, repeatY)
  roughnessMap.needsUpdate = true

  return {
    normalMap,
    roughnessMap,
    dispose() {
      normalMap.dispose()
      roughnessMap.dispose()
    },
  }
}

/**
 * Fine matte silicone rubber texture for the iconic thick Akai MPC2000 drum pads.
 */
export function createRubberPadMaps(): {
  normalMap: THREE.DataTexture
  dispose: () => void
} {
  const size = 128
  const height = new Float32Array(size * size)
  let seed = 8080
  const rand = () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }
  for (let i = 0; i < size * size; i++) height[i] = rand()

  const normalData = new Uint8Array(size * size * 4)
  const at = (x: number, y: number) => height[((y + size) % size) * size + ((x + size) % size)]
  const strength = 0.85

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength
      const invLen = 1 / Math.hypot(dx, dy, 1)
      normalData[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255)
      normalData[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255)
      normalData[idx + 2] = Math.round((invLen * 0.5 + 0.5) * 255)
      normalData[idx + 3] = 255
    }
  }

  const normalMap = new THREE.DataTexture(normalData, size, size, THREE.RGBAFormat)
  normalMap.wrapS = THREE.RepeatWrapping
  normalMap.wrapT = THREE.RepeatWrapping
  normalMap.repeat.set(2.5, 2.5)
  normalMap.needsUpdate = true

  return {
    normalMap,
    dispose() {
      normalMap.dispose()
    },
  }
}

/**
 * Radial fluted knurling bump texture for Akai rotary knobs and the Data Wheel rim.
 */
export function createKnurlBumpTexture(ribs = 48): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 64
  const ctx = c.getContext('2d')!
  for (let i = 0; i < ribs; i++) {
    const x = (i / ribs) * c.width
    const w = c.width / ribs
    const g = ctx.createLinearGradient(x, 0, x + w, 0)
    g.addColorStop(0, '#1e1e1e')
    g.addColorStop(0.32, '#e8e8e8')
    g.addColorStop(0.68, '#ffffff')
    g.addColorStop(1, '#1e1e1e')
    ctx.fillStyle = g
    ctx.fillRect(x, 0, w + 0.5, c.height)
  }
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.ClampToEdgeWrapping
  tex.anisotropy = 4
  return tex
}

/**
 * Soft multi-layered ambient-occlusion contact shadow grounding the MPC2000 on the desk.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const S = 256
  const c = document.createElement('canvas')
  c.width = S
  c.height = S
  const ctx = c.getContext('2d')!
  ctx.clearRect(0, 0, S, S)

  const roundRect = (x: number, y: number, w: number, h: number, r: number) => {
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, r)
    ctx.fill()
  }

  ctx.save()
  ctx.filter = 'blur(20px)'
  ctx.fillStyle = 'rgba(28, 22, 16, 0.28)'
  roundRect(34, 38, S - 68, S - 68, 16)
  ctx.restore()

  ctx.save()
  ctx.filter = 'blur(6px)'
  ctx.fillStyle = 'rgba(18, 15, 12, 0.48)'
  roundRect(42, 42, S - 84, S - 84, 10)
  ctx.restore()

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/**
 * Seamless photographic studio cyclorama paper surface with soft overhead light pool.
 */
export function createStudioFloorTexture(theme: MpcTheme): THREE.CanvasTexture {
  const S = 1024
  const c = document.createElement('canvas')
  c.width = S
  c.height = S
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(S * 0.46, S * 0.46, S * 0.04, S * 0.5, S * 0.5, S * 0.56)
  if (theme === 'blue') {
    g.addColorStop(0, '#36465f')
    g.addColorStop(0.52, '#2a384e')
    g.addColorStop(1, '#1e2839')
  } else {
    g.addColorStop(0, '#ece7dd')
    g.addColorStop(0.52, '#e2dcd0')
    g.addColorStop(1, '#d3ccbe')
  }
  ctx.fillStyle = g
  ctx.fillRect(0, 0, S, S)

  let seed = 4201
  const rand = () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }
  for (let i = 0; i < 14000; i++) {
    const x = rand() * S
    const y = rand() * S
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.025)'
    ctx.fillRect(x, y, 1.5, 1.5)
  }

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

/**
 * Loads the weathered walnut/oak tabletop photo and derives genuine PBR maps
 * (albedo with mild corner-vignette normalization, Sobel grain-pore normalMap, and
 * open-pore roughnessMap) so real 3D studio lighting rakes across every wood pore.
 */
export function createWoodTablePbrMaps(url: string): {
  map: THREE.CanvasTexture
  edgeMap: THREE.CanvasTexture
  normalMap: THREE.DataTexture
  roughnessMap: THREE.DataTexture
  dispose: () => void
} {
  const W = 1280
  const H = 720

  const albedoCanvas = document.createElement('canvas')
  albedoCanvas.width = W
  albedoCanvas.height = H
  const ctx = albedoCanvas.getContext('2d', { willReadFrequently: true })!
  ctx.fillStyle = '#806b55'
  ctx.fillRect(0, 0, W, H)

  const map = new THREE.CanvasTexture(albedoCanvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 16

  const edgeMap = new THREE.CanvasTexture(albedoCanvas)
  edgeMap.colorSpace = THREE.SRGBColorSpace
  edgeMap.anisotropy = 8
  edgeMap.repeat.set(1, 0.08)
  edgeMap.offset.set(0, 0.46)

  const normalData = new Uint8Array(W * H * 4)
  const roughData = new Uint8Array(W * H * 4)
  for (let i = 0; i < W * H; i++) {
    normalData[i * 4] = 128
    normalData[i * 4 + 1] = 128
    normalData[i * 4 + 2] = 255
    normalData[i * 4 + 3] = 255
    roughData[i * 4] = 225
    roughData[i * 4 + 1] = 225
    roughData[i * 4 + 2] = 225
    roughData[i * 4 + 3] = 255
  }

  const normalMap = new THREE.DataTexture(normalData, W, H, THREE.RGBAFormat)
  normalMap.anisotropy = 8
  normalMap.needsUpdate = true

  const roughnessMap = new THREE.DataTexture(roughData, W, H, THREE.RGBAFormat)
  roughnessMap.anisotropy = 8
  roughnessMap.needsUpdate = true

  let disposed = false
  const img = new Image()
  img.onload = () => {
    if (disposed) return
    ctx.drawImage(img, 0, 0, W, H)

    const imgData = ctx.getImageData(0, 0, W, H)
    const px = imgData.data
    const lum = new Float32Array(W * H)

    const cx = W * 0.5
    const cy = H * 0.5
    for (let y = 0; y < H; y++) {
      const ny = (y - cy) / cy
      for (let x = 0; x < W; x++) {
        const nx = (x - cx) / cx
        const r2 = nx * nx + ny * ny
        const lift = 1 + Math.min(0.22, r2 * 0.12)
        const idx = (y * W + x) * 4
        const r = Math.min(255, px[idx] * lift)
        const g = Math.min(255, px[idx + 1] * lift)
        const b = Math.min(255, px[idx + 2] * lift)
        px[idx] = r
        px[idx + 1] = g
        px[idx + 2] = b
        lum[y * W + x] = (r * 0.299 + g * 0.587 + b * 0.114) / 255
      }
    }
    ctx.putImageData(imgData, 0, 0)
    map.needsUpdate = true
    edgeMap.needsUpdate = true

    const at = (x: number, y: number) => {
      const cx2 = x < 0 ? 0 : x >= W ? W - 1 : x
      const cy2 = y < 0 ? 0 : y >= H ? H - 1 : y
      return lum[cy2 * W + cx2]
    }
    const strength = 3.2
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const tl = at(x - 1, y - 1)
        const t = at(x, y - 1)
        const tr = at(x + 1, y - 1)
        const l = at(x - 1, y)
        const r = at(x + 1, y)
        const bl = at(x - 1, y + 1)
        const b = at(x, y + 1)
        const br = at(x + 1, y + 1)

        const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength
        const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength
        const inv = 1 / Math.hypot(dx, dy, 1)

        const idx = (y * W + x) * 4
        normalData[idx] = Math.round((-dx * inv * 0.5 + 0.5) * 255)
        normalData[idx + 1] = Math.round((dy * inv * 0.5 + 0.5) * 255)
        normalData[idx + 2] = Math.round((inv * 0.5 + 0.5) * 255)
        normalData[idx + 3] = 255

        const lVal = lum[y * W + x]
        const rough = Math.max(0.74, Math.min(0.98, 1.04 - lVal * 0.44))
        const rByte = Math.round(rough * 255)
        roughData[idx] = rByte
        roughData[idx + 1] = rByte
        roughData[idx + 2] = rByte
        roughData[idx + 3] = 255
      }
    }
    normalMap.needsUpdate = true
    roughnessMap.needsUpdate = true
  }
  img.src = url

  return {
    map,
    edgeMap,
    normalMap,
    roughnessMap,
    dispose() {
      disposed = true
      map.dispose()
      edgeMap.dispose()
      normalMap.dispose()
      roughnessMap.dispose()
    },
  }
}

/**
 * Glossy red resin material for the 3D d6 and d20 dice.
 */
export function createResinDiceMaterial(_thickness: number, _clarity = 1): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: '#c4121e',
    roughness: 0.22,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    sheen: 0.4,
    sheenColor: new THREE.Color('#ff6a5a'),
    sheenRoughness: 0.5,
    envMapIntensity: 1.1,
  })
}
