import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import knobsWoodUrl from '../assets/knobs-wood.webp'
import { PROP_CATALOG, type PlacedProp, type PropId } from '../ui/deskProps'
import { addHandTargets, type HandTarget } from '../ui/handTargets'
import { IS_PHONE } from '../ui/phone'
import type { SurfaceMode } from '../ui/SideDrawer'
import { buildMpc2000 } from './buildMpc2000'
import { buildProp3D, COASTER_H, PROP_FOOTPRINT_3D, type PropRig3D } from './buildProps3D'
import { buildStudioRoom } from './buildStudioRoom'
import {
  MPC_D,
  MPC_W,
  Y_FRONT_CREASE,
  Y_REAR_TOP,
  Z_FRONT_CREASE,
  Z_FRONT_NOSE,
  Z_REAR,
  Z_REAR_CHAMFER,
  getChassisPalette,
} from './chassisSpec'
import {
  createStudioEnvironment,
  createStudioFloorTexture,
  createWoodStudioEnvironment,
  createWoodTablePbrMaps,
} from './materials'
import type { ControlAction, Mpc3DCallbacks, Mpc3DState, MpcTheme } from './types'

export type CameraPreset = 'desk' | 'front' | 'pads' | 'screen' | 'right' | 'top' | 'rear'

const PRESETS: { id: CameraPreset; label: string }[] = [
  { id: 'desk', label: '3/4 Hero' },
  { id: 'front', label: 'Front' },
  { id: 'pads', label: 'Pads' },
  { id: 'screen', label: 'Screen' },
  { id: 'right', label: 'Right' },
  { id: 'top', label: 'Top' },
  { id: 'rear', label: 'Rear' },
]

const PROP_LABEL_BY_ID = new Map<PropId, string>(PROP_CATALOG.map((p) => [p.id, p.label]))

function fitDistance(aspect: number) {
  const tanHalfV = Math.tan(THREE.MathUtils.degToRad(32) / 2)
  const tanHalfH = tanHalfV * aspect
  const margin = aspect < 1 ? 0.58 : 0.68
  const distForW = (MPC_W * margin) / tanHalfH
  const distForD = (MPC_D * (aspect > 2 ? 0.84 : 0.7)) / tanHalfV
  return Math.max(distForW, distForD, 58)
}

function presetPose(preset: CameraPreset, aspect: number): { pos: THREE.Vector3; target: THREE.Vector3 } {
  const base = fitDistance(aspect)
  const portrait = aspect < 1

  if (preset === 'front') {
    const d = base * 0.94
    return {
      pos: new THREE.Vector3(0, d * 0.34, d * 0.92),
      target: new THREE.Vector3(0, 4.8, 1.0),
    }
  }
  if (preset === 'pads') {
    const d = Math.max(36, base * 0.62)
    return {
      pos: new THREE.Vector3(10.5, d * 0.78, d * 0.54 + 4.0),
      target: new THREE.Vector3(10.8, 6.8, 3.6),
    }
  }
  if (preset === 'screen') {
    const d = Math.max(34, base * 0.58)
    return {
      pos: new THREE.Vector3(-8.0, d * 0.68, d * 0.56 - 2.0),
      target: new THREE.Vector3(-8.2, 7.8, -6.5),
    }
  }
  if (preset === 'right') {
    const d = base * 1.12
    return {
      pos: new THREE.Vector3(d * 0.56, d * 0.52, d * 0.68),
      target: new THREE.Vector3(0, 4.9, 1.0),
    }
  }
  if (preset === 'top') {
    const d = base * 1.08
    // ~7.8 deg forward of vertical: dead-perpendicular to the slanted play surface & never flips from Rear
    return {
      pos: new THREE.Vector3(0, d * 0.99, d * 0.14),
      target: new THREE.Vector3(0, 7.2, 0),
    }
  }
  if (preset === 'rear') {
    const d = base * 0.92
    return {
      pos: new THREE.Vector3(0, d * 0.16, -d * 0.96),
      target: new THREE.Vector3(0, 4.9, 0),
    }
  }
  // 'desk' hero 3/4 view framing the MPC2000XL, walnut workbench, desk props, and sunlit studio room
  const d = base * 1.16
  return {
    pos: portrait
      ? new THREE.Vector3(-d * 0.16, d * 0.78, d * 0.62)
      : new THREE.Vector3(-d * 0.3, d * 0.5, d * 0.8),
    target: new THREE.Vector3(0, 5.2, aspect > 2 ? 2.2 : 0.8),
  }
}

function sceneBgHex(theme: MpcTheme) {
  return getChassisPalette(theme).sceneBg
}

interface PropLive3D {
  rig: PropRig3D
  x: number
  z: number
  rot: number
  liftY: number
  curY: number
  dirty: boolean
}

interface Obb2D {
  cx: number
  cz: number
  ux: number
  uz: number
  vx: number
  vz: number
  halfW: number
  halfD: number
}

function mpcSurfaceYAt(x: number, z: number): number {
  const hw = MPC_W * 0.5
  if (Math.abs(x) > hw + 0.15 || z < Z_REAR - 0.15 || z > Z_FRONT_NOSE + 0.15) return 0
  const t = THREE.MathUtils.clamp((z - Z_REAR_CHAMFER) / (Z_FRONT_CREASE - Z_REAR_CHAMFER), 0, 1)
  const deckY = THREE.MathUtils.lerp(Y_REAR_TOP, Y_FRONT_CREASE, t)
  // Extra clearance over the black LCD pod (top-left) and rotary knobs/data wheel
  const inLcd = x >= -16.5 && x <= -0.5 && z <= -7.2
  if (inLcd) return deckY + 1.55
  return deckY + 0.55
}

export function Mpc3DScene({
  state,
  callbacks,
  surface,
  propsOn,
  deskProps,
  onUpdateProps,
  onFallbackTo2D,
}: {
  state: Mpc3DState
  callbacks: Mpc3DCallbacks
  surface: SurfaceMode
  propsOn: boolean
  deskProps: PlacedProp[]
  onUpdateProps: (updater: (cur: PlacedProp[]) => PlacedProp[]) => void
  onFallbackTo2D?: () => void
}) {
  const hostRef = useRef<HTMLDivElement>(null)
  const [preset, setPreset] = useState<CameraPreset>('desk')
  const [webglState, setWebglState] = useState<'ok' | 'lost' | 'unavailable'>('ok')
  const [contextKey, setContextKey] = useState(0)
  const [hoverInfo, setHoverInfo] = useState<{ label: string; hint?: string } | null>(null)

  const stateRef = useRef(state)
  stateRef.current = state
  const callbacksRef = useRef(callbacks)
  callbacksRef.current = callbacks
  const scenePropsRef = useRef({ surface, propsOn, deskProps, onUpdateProps })
  scenePropsRef.current = { surface, propsOn, deskProps, onUpdateProps }

  const cameraGoalRef = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 } | null>(null)
  const aspectRef = useRef(16 / 9)
  const presetRef = useRef<CameraPreset>('desk')
  presetRef.current = preset

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    const width = host.clientWidth || window.innerWidth
    const height = host.clientHeight || window.innerHeight
    aspectRef.current = width / Math.max(1, height)

    const initTheme = stateRef.current.theme
    const initSurface = scenePropsRef.current.surface

    const maxDpr = IS_PHONE ? 1.5 : 2

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: IS_PHONE ? 'default' : 'high-performance',
      })
    } catch {
      setWebglState('unavailable')
      return
    }
    setWebglState('ok')

    const scene = new THREE.Scene()
    const initBg = initSurface === 'wood' ? 0x26201a : sceneBgHex(initTheme)
    scene.background = new THREE.Color(initBg)
    scene.fog = new THREE.Fog(initBg, 145, 360)

    const camera = new THREE.PerspectiveCamera(32, aspectRef.current, 2.0, 420)
    const initPose = presetPose('desk', aspectRef.current)
    camera.position.copy(initPose.pos)

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr))
    renderer.setSize(width, height)
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.03
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.domElement.style.display = 'block'
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    renderer.domElement.style.touchAction = 'none'
    host.appendChild(renderer.domElement)

    // Pre-build environments & cyclorama textures
    const envBeige = createStudioEnvironment(renderer, 'beige')
    const envBlue = createStudioEnvironment(renderer, 'blue')
    const envWood = createWoodStudioEnvironment(renderer)
    const floorTexBeige = createStudioFloorTexture('beige')
    const floorTexBlue = createStudioFloorTexture('blue')

    // Studio key / fill / rim / hemisphere lighting
    const hemi = new THREE.HemisphereLight(0xfefbf4, 0xbab3a6, 0.38)
    scene.add(hemi)

    const keyLight = new THREE.DirectionalLight(0xfffaf0, 1.55)
    keyLight.position.set(-28, 48, 28)
    keyLight.castShadow = true
    const shadowSize = IS_PHONE ? 1024 : 2048
    keyLight.shadow.mapSize.set(shadowSize, shadowSize)
    keyLight.shadow.camera.near = 10
    keyLight.shadow.camera.far = 165
    keyLight.shadow.camera.left = -64
    keyLight.shadow.camera.right = 64
    keyLight.shadow.camera.top = 46
    keyLight.shadow.camera.bottom = -46
    keyLight.shadow.bias = -0.00045
    keyLight.shadow.normalBias = 0.035
    keyLight.shadow.radius = IS_PHONE ? 2.0 : 2.8
    scene.add(keyLight)

    const fillLight = new THREE.DirectionalLight(0xd8e6fa, 0.45)
    fillLight.position.set(34, 22, -26)
    scene.add(fillLight)

    const rimLight = new THREE.DirectionalLight(0xfff4e0, 0.28)
    rimLight.position.set(8, 18, -36)
    scene.add(rimLight)

    // ---- Studio cyclorama floor + surround (visible when surface === 'studio') ----
    const studioFloorGroup = new THREE.Group()
    const floorMat = new THREE.MeshStandardMaterial({
      map: initTheme === 'blue' ? floorTexBlue : floorTexBeige,
      roughness: 0.92,
      metalness: 0,
      envMapIntensity: 0.16,
    })
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(300, 300).rotateX(-Math.PI / 2),
      floorMat,
    )
    floor.receiveShadow = true
    studioFloorGroup.add(floor)

    const surroundMat = new THREE.MeshStandardMaterial({
      color: initTheme === 'blue' ? '#1e2839' : '#d3ccbe',
      roughness: 0.92,
      metalness: 0,
      envMapIntensity: 0.16,
    })
    const surround = new THREE.Mesh(
      new THREE.RingGeometry(200, 1000, 4, 1).rotateX(-Math.PI / 2).rotateY(Math.PI / 4),
      surroundMat,
    )
    surround.position.y = -0.03
    studioFloorGroup.add(surround)
    scene.add(studioFloorGroup)

    // ---- Weathered walnut workbench + mid-century studio room (visible when surface === 'wood') ----
    const TABLE_W = 128
    const TABLE_D = 72
    const TABLE_H = 3.6
    const FLOOR_Y = -74

    const woodMaps = createWoodTablePbrMaps(knobsWoodUrl)
    const slabTopMat = new THREE.MeshStandardMaterial({
      map: woodMaps.map,
      normalMap: woodMaps.normalMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap: woodMaps.roughnessMap,
      roughness: 0.94,
      metalness: 0.0,
      envMapIntensity: 0.34,
    })
    const slabEdgeMat = new THREE.MeshStandardMaterial({
      color: 0xbda892,
      map: woodMaps.edgeMap,
      roughness: 0.88,
      metalness: 0.0,
      envMapIntensity: 0.25,
    })
    const steelMat = new THREE.MeshStandardMaterial({
      color: 0x22201e,
      roughness: 0.55,
      metalness: 0.65,
    })

    const woodTableGroup = new THREE.Group()
    woodTableGroup.name = 'walnut-workbench'
    const slabGeo = new THREE.BoxGeometry(TABLE_W, TABLE_H, TABLE_D)
    const slab = new THREE.Mesh(slabGeo, [
      slabEdgeMat,
      slabEdgeMat,
      slabTopMat,
      slabEdgeMat,
      slabEdgeMat,
      slabEdgeMat,
    ])
    slab.position.set(0, -TABLE_H / 2, 0)
    slab.receiveShadow = true
    slab.castShadow = true
    woodTableGroup.add(slab)

    // Industrial steel underframe & 4 square legs down to the oak floor
    const apronH = 3.2
    const legH = Math.abs(FLOOR_Y) - TABLE_H
    const legGeo = new THREE.BoxGeometry(4.0, legH, 4.0)
    const longBeamGeo = new THREE.BoxGeometry(TABLE_W - 14, apronH, 2.2)
    const shortBeamGeo = new THREE.BoxGeometry(2.2, apronH, TABLE_D - 14)

    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const leg = new THREE.Mesh(legGeo, steelMat)
        leg.position.set(sx * (TABLE_W / 2 - 7), -TABLE_H - legH / 2, sz * (TABLE_D / 2 - 7))
        leg.castShadow = true
        leg.receiveShadow = true
        woodTableGroup.add(leg)
      }
      const shortBeam = new THREE.Mesh(shortBeamGeo, steelMat)
      shortBeam.position.set(sx * (TABLE_W / 2 - 7), -TABLE_H - apronH / 2, 0)
      woodTableGroup.add(shortBeam)
    }
    for (const sz of [-1, 1]) {
      const longBeam = new THREE.Mesh(longBeamGeo, steelMat)
      longBeam.position.set(0, -TABLE_H - apronH / 2, sz * (TABLE_D / 2 - 7))
      woodTableGroup.add(longBeam)
    }
    scene.add(woodTableGroup)

    // Full mid-century studio room from te-cd-player
    const studioRoom = buildStudioRoom()
    scene.add(studioRoom.group)

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.target.copy(initPose.target)
    controls.enableDamping = true
    controls.dampingFactor = 0.08
    controls.minPolarAngle = 0.02
    controls.maxPolarAngle = Math.PI * 0.49
    controls.minDistance = 20
    controls.maxDistance = 128
    controls.panSpeed = 0.85
    controls.rotateSpeed = 0.72

    const applyDepth = () => {
      const base = fitDistance(aspectRef.current)
      const isWood = scenePropsRef.current.surface === 'wood'
      camera.far = isWood ? 440 : Math.max(260, base + 220)
      camera.updateProjectionMatrix()
      const fog = scene.fog as THREE.Fog
      if (isWood) {
        fog.near = 210
        fog.far = 420
        controls.maxDistance = 124
      } else {
        fog.near = Math.max(130, base + 55)
        fog.far = Math.max(310, base + 220)
        controls.maxDistance = Math.max(130, base * 1.65)
      }
    }
    applyDepth()
    controls.update()

    const cancelGoal = () => {
      cameraGoalRef.current = null
    }
    controls.addEventListener('start', cancelGoal)

    // Build interactive 1:1 Akai MPC2000XL hardware rig
    const mpcRig = buildMpc2000(
      initTheme,
      () => stateRef.current,
      () => callbacksRef.current,
    )
    scene.add(mpcRig.group)

    // ---- Surface, theme, and night-mode lighting ----
    let appliedTheme: MpcTheme | null = null
    let appliedSurface: SurfaceMode | null = null
    let nightOn = false
    let night = 0
    const woodDayBg = new THREE.Color(0x26201a)
    const woodNightBg = new THREE.Color(0x0c0e16)
    const tmpColor = new THREE.Color()
    const keyDayColor = new THREE.Color(0xfffaf0)
    const keyNightColor = new THREE.Color(0x8aa2d8)

    const syncEnvironment = (theme: MpcTheme, surf: SurfaceMode) => {
      if (theme === appliedTheme && surf === appliedSurface) return
      appliedTheme = theme
      appliedSurface = surf

      const isWood = surf === 'wood'
      studioFloorGroup.visible = !isWood
      woodTableGroup.visible = isWood
      studioRoom.group.visible = isWood

      if (isWood) {
        scene.environment = envWood.texture
        tmpColor.copy(woodDayBg).lerp(woodNightBg, night)
        scene.background = tmpColor.clone()
        ;(scene.fog as THREE.Fog).color.copy(tmpColor)
      } else {
        const bg = sceneBgHex(theme)
        scene.background = new THREE.Color(bg)
        ;(scene.fog as THREE.Fog).color.set(bg)
        scene.environment = theme === 'blue' ? envBlue.texture : envBeige.texture
        floorMat.map = theme === 'blue' ? floorTexBlue : floorTexBeige
        floorMat.needsUpdate = true
        surroundMat.color.set(theme === 'blue' ? '#1e2839' : '#d3ccbe')
      }
      applyDepth()
    }

    const applyLighting = (dt: number) => {
      const isWood = scenePropsRef.current.surface === 'wood'
      const targetNight = isWood && nightOn ? 1 : 0
      if (Math.abs(targetNight - night) > 0.001) {
        night += (targetNight - night) * Math.min(1, dt * 4.5)
        if (Math.abs(targetNight - night) < 0.002) night = targetNight
      }

      if (isWood) {
        studioRoom.setNight(night)
        tmpColor.copy(woodDayBg).lerp(woodNightBg, night)
        if (scene.background instanceof THREE.Color) scene.background.copy(tmpColor)
        ;(scene.fog as THREE.Fog).color.copy(tmpColor)
        scene.environmentIntensity = THREE.MathUtils.lerp(0.84, 0.22, night)
        hemi.intensity = THREE.MathUtils.lerp(0.46, 0.14, night)
        keyLight.color.copy(keyDayColor).lerp(keyNightColor, night)
        keyLight.intensity = THREE.MathUtils.lerp(1.52, 0.34, night)
        fillLight.intensity = THREE.MathUtils.lerp(0.48, 0.18, night)
        rimLight.intensity = THREE.MathUtils.lerp(0.32, 0.12, night)
      } else {
        const isBlue = stateRef.current.theme === 'blue'
        scene.environmentIntensity = isBlue ? 0.92 : 0.86
        hemi.intensity = isBlue ? 0.42 : 0.38
        keyLight.color.copy(keyDayColor)
        keyLight.intensity = 1.55
        fillLight.intensity = 0.45
        rimLight.intensity = 0.24
      }
    }

    syncEnvironment(initTheme, initSurface)
    applyLighting(1)

    /* ---------------- Interactive 3D Desk Props ---------------- */
    const propsGroup = new THREE.Group()
    propsGroup.name = 'desk-props-3d'
    scene.add(propsGroup)
    const propRigs = new Map<PropId, PropLive3D>()

    const clampTable = (x: number, z: number): [number, number] => [
      Math.max(-58, Math.min(58, x)),
      Math.max(-32, Math.min(32, z)),
    ]

    const propObb = (id: PropId, x: number, z: number, rotDeg: number): Obb2D => {
      const fp = PROP_FOOTPRINT_3D[id]
      const theta = THREE.MathUtils.degToRad(-rotDeg)
      const cos = Math.cos(theta)
      const sin = Math.sin(theta)
      const ux = cos
      const uz = -sin
      const vx = sin
      const vz = cos
      const localCX = id === 'tea' ? 1.12 : 0
      const pad = 0.14
      return {
        cx: x + localCX * ux,
        cz: z + localCX * uz,
        ux,
        uz,
        vx,
        vz,
        halfW: fp.halfW + pad,
        halfD: fp.halfD + pad,
      }
    }

    const obbOverlap = (a: Obb2D, b: Obb2D): { nx: number; nz: number; pen: number } | null => {
      const dx = b.cx - a.cx
      const dz = b.cz - a.cz
      let minPen = Infinity
      let bestNx = 1
      let bestNz = 0

      const axes: [number, number][] = [
        [a.ux, a.uz],
        [a.vx, a.vz],
        [b.ux, b.uz],
        [b.vx, b.vz],
      ]
      for (const [ax, az] of axes) {
        const projA = a.halfW * Math.abs(a.ux * ax + a.uz * az) + a.halfD * Math.abs(a.vx * ax + a.vz * az)
        const projB = b.halfW * Math.abs(b.ux * ax + b.uz * az) + b.halfD * Math.abs(b.vx * ax + b.vz * az)
        const d = dx * ax + dz * az
        const pen = projA + projB - Math.abs(d)
        if (pen <= 0) return null
        if (pen < minPen) {
          minPen = pen
          const sign = d >= 0 ? 1 : -1
          bestNx = ax * sign
          bestNz = az * sign
        }
      }
      return { nx: bestNx, nz: bestNz, pen: minPen }
    }

    const isOnCoaster = (id: PropId, x: number, z: number, coaster: PropLive3D): boolean => {
      if (id === 'coaster') return false
      const dx = x - coaster.x
      const dz = z - coaster.z
      const reach = id === 'tea' ? 5.2 : 4.7
      return Math.hypot(dx, dz) <= reach
    }

    const coasterRiders = (coaster: PropLive3D): PropId[] => {
      const riders: PropId[] = []
      for (const [id, live] of propRigs) {
        if (id !== 'coaster' && isOnCoaster(id, live.x, live.z, coaster)) riders.push(id)
      }
      return riders
    }

    const centerOverMpc = (x: number, z: number) =>
      Math.abs(x) <= MPC_W * 0.5 && z >= Z_REAR && z <= Z_FRONT_NOSE

    const surfaceYForProp = (id: PropId, x: number, z: number, rotDeg: number): number => {
      const obb = propObb(id, x, z, rotDeg)
      const ex = Math.abs(obb.ux) * obb.halfW + Math.abs(obb.vx) * obb.halfD
      const ez = Math.abs(obb.uz) * obb.halfW + Math.abs(obb.vz) * obb.halfD
      const nearMpc =
        Math.abs(obb.cx) <= MPC_W * 0.5 + ex + 0.15 &&
        obb.cz >= Z_REAR - ez - 0.15 &&
        obb.cz <= Z_FRONT_NOSE + ez + 0.15

      let maxY = 0
      if (nearMpc) {
        const step = 0.5
        const stepsU = Math.max(2, Math.ceil((obb.halfW * 2) / step))
        const stepsV = Math.max(2, Math.ceil((obb.halfD * 2) / step))
        for (let iu = 0; iu <= stepsU; iu++) {
          const u = -obb.halfW + (iu / stepsU) * (obb.halfW * 2)
          const bx = obb.cx + obb.ux * u
          const bz = obb.cz + obb.uz * u
          for (let iv = 0; iv <= stepsV; iv++) {
            const v = -obb.halfD + (iv / stepsV) * (obb.halfD * 2)
            const h = mpcSurfaceYAt(bx + obb.vx * v, bz + obb.vz * v)
            if (h > maxY) maxY = h
          }
        }
      }

      if (id !== 'coaster') {
        const coaster = propRigs.get('coaster')
        if (coaster && isOnCoaster(id, x, z, coaster)) {
          const topY = coaster.curY + COASTER_H
          if (topY > maxY) maxY = topY
        }
      }

      return maxY > 0 ? maxY + 0.015 : 0
    }

    const clampDeskPropOutOfMpc = (id: PropId, x: number, z: number, rotDeg: number): [number, number] => {
      const obb = propObb(id, x, z, rotDeg)
      const ex = Math.abs(obb.ux) * obb.halfW + Math.abs(obb.vx) * obb.halfD
      const ez = Math.abs(obb.uz) * obb.halfW + Math.abs(obb.vz) * obb.halfD
      const ox = obb.cx - x
      const oz = obb.cz - z
      let nx = x
      let nz = z

      const hw = MPC_W * 0.5 + 0.35
      const hd = MPC_D * 0.5 + 0.35
      const dx = nx + ox
      const dz = nz + oz
      const penX = hw + ex - Math.abs(dx)
      const penZ = hd + ez - Math.abs(dz)
      if (penX > 0 && penZ > 0) {
        if (penX < penZ) nx += (dx >= 0 ? 1 : -1) * penX
        else nz += (dz >= 0 ? 1 : -1) * penZ
      }
      return clampTable(nx, nz)
    }

    const resolvePropCollisions = (draggedId: PropId | null) => {
      const list = Array.from(propRigs.values())
      if (list.length < 2) return

      const moveProp = (live: PropLive3D, dx: number, dz: number, keepOffGear: boolean): [number, number] => {
        const prevX = live.x
        const prevZ = live.z
        let [nx, nz] = clampTable(prevX + dx, prevZ + dz)
        if (keepOffGear && live.curY < 0.8) {
          ;[nx, nz] = clampDeskPropOutOfMpc(live.rig.id, nx, nz, live.rot)
        }
        live.x = nx
        live.z = nz
        if (Math.abs(nx - prevX) > 1e-4 || Math.abs(nz - prevZ) > 1e-4) live.dirty = true
        return [nx - prevX, nz - prevZ]
      }

      for (let pass = 0; pass < 4; pass++) {
        let anyHit = false
        for (let i = 0; i < list.length; i++) {
          for (let j = i + 1; j < list.length; j++) {
            const a = list[i]
            const b = list[j]
            if (a.rig.id === 'coaster' || b.rig.id === 'coaster') continue
            const hA = PROP_FOOTPRINT_3D[a.rig.id].height
            const hB = PROP_FOOTPRINT_3D[b.rig.id].height
            if (a.curY + hA <= b.curY + 0.05 || b.curY + hB <= a.curY + 0.05) continue

            const obbA = propObb(a.rig.id, a.x, a.z, a.rot)
            const obbB = propObb(b.rig.id, b.x, b.z, b.rot)
            const hit = obbOverlap(obbA, obbB)
            if (!hit || hit.pen <= 1e-4) continue
            anyHit = true

            const mA = PROP_FOOTPRINT_3D[a.rig.id].mass
            const mB = PROP_FOOTPRINT_3D[b.rig.id].mass
            let wA: number
            let wB: number
            if (a.rig.id === draggedId) {
              wA = mB > mA * 2.4 ? 0.84 : 0.08
              wB = 1 - wA
            } else if (b.rig.id === draggedId) {
              wB = mA > mB * 2.4 ? 0.84 : 0.08
              wA = 1 - wB
            } else {
              const total = mA + mB
              wA = mB / total
              wB = mA / total
            }

            const wantAx = -hit.nx * hit.pen * wA
            const wantAz = -hit.nz * hit.pen * wA
            const wantBx = hit.nx * hit.pen * wB
            const wantBz = hit.nz * hit.pen * wB

            const [gotAx, gotAz] = moveProp(a, wantAx, wantAz, a.rig.id !== draggedId)
            const [gotBx, gotBz] = moveProp(b, wantBx, wantBz, b.rig.id !== draggedId)

            const remAx = wantAx - gotAx
            const remAz = wantAz - gotAz
            const remBx = wantBx - gotBx
            const remBz = wantBz - gotBz
            if (Math.hypot(remBx, remBz) > 1e-3) {
              moveProp(a, -remBx, -remBz, a.rig.id !== draggedId)
            }
            if (Math.hypot(remAx, remAz) > 1e-3) {
              moveProp(b, -remAx, -remAz, b.rig.id !== draggedId)
            }

            if (pass === 0 && hit.pen > 0.03) {
              const rdx = obbB.cx - obbA.cx
              const rdz = obbB.cz - obbA.cz
              const cross = rdx * hit.nz - rdz * hit.nx
              const twist = Math.max(-1.6, Math.min(1.6, cross * hit.pen * 0.28))
              if (b.rig.id !== draggedId && wB > 0.25) b.rot += twist
              if (a.rig.id !== draggedId && wA > 0.25) a.rot -= twist
            }
          }
        }
        if (!anyHit) break
      }
    }

    const persistProp = (id: PropId, patch: Partial<Pick<PlacedProp, 'x3d' | 'z3d' | 'rot' | 'face'>>) => {
      scenePropsRef.current.onUpdateProps((cur) => cur.map((p) => (p.id === id ? { ...p, ...patch } : p)))
    }

    const rollDieFace = (id: PropId, avoid: number): number => {
      const max = id === 'die' ? 6 : 20
      let v = 1 + Math.floor(Math.random() * max)
      if (v === avoid) v = (v % max) + 1
      return v
    }

    const launchDieRoll3D = (id: PropId, onDrop: boolean) => {
      const live = propRigs.get(id)
      if (!live || !live.rig.isDie) return
      const nextFace = rollDieFace(id, live.rig.face)
      const dir = Math.random() > 0.5 ? 1 : -1
      const rotDelta = onDrop
        ? dir * (18 + Math.round(Math.random() * 44))
        : dir * (35 + Math.round(Math.random() * 110))
      live.rot += rotDelta
      live.rig.root.rotation.y = THREE.MathUtils.degToRad(-live.rot)
      live.rig.roll(nextFace, onDrop, (dx, dz) => {
        const [nx, nz] = clampTable(live.x + dx, live.z + dz)
        live.x = nx
        live.z = nz
        live.curY = surfaceYForProp(id, nx, nz, live.rot)
        live.rig.root.position.set(nx, live.curY, nz)
        live.dirty = true
      })
      persistProp(id, { x3d: live.x, z3d: live.z, rot: live.rot, face: nextFace })
    }

    /* ---------------- Unified Raycast Pointer & Hand Tracking Interaction ---------------- */
    const raycaster = new THREE.Raycaster()
    const ndc = new THREE.Vector2()
    const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
    const planeHit = new THREE.Vector3()

    type PickResult =
      | { kind: 'control'; ctrl: ControlAction; hit: THREE.Intersection }
      | { kind: 'prop'; id: PropId; hit: THREE.Intersection }

    const pickScene = (clientX: number, clientY: number): PickResult | null => {
      const rect = renderer.domElement.getBoundingClientRect()
      ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1
      ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1
      raycaster.setFromCamera(ndc, camera)
      const targets: THREE.Object3D[] = [mpcRig.group]
      if (scenePropsRef.current.propsOn && propsGroup.visible) targets.push(propsGroup)
      const hits = raycaster.intersectObjects(targets, true)
      for (const hit of hits) {
        const propId = hit.object.userData?.propId as PropId | undefined
        if (propId) return { kind: 'prop', id: propId, hit }
        const ctrl = hit.object.userData?.control as ControlAction | undefined
        if (ctrl) return { kind: 'control', ctrl, hit }
      }
      return null
    }

    const hitLightSwitch = (clientX: number, clientY: number): boolean => {
      if (!studioRoom.group.visible) return false
      const rect = renderer.domElement.getBoundingClientRect()
      ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1
      ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1
      raycaster.setFromCamera(ndc, camera)
      return raycaster.intersectObject(studioRoom.lightSwitch, true).length > 0
    }

    const intersectDragPlane = (clientX: number, clientY: number, y: number): THREE.Vector3 | null => {
      const rect = renderer.domElement.getBoundingClientRect()
      ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1
      ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1
      raycaster.setFromCamera(ndc, camera)
      dragPlane.constant = -y
      return raycaster.ray.intersectPlane(dragPlane, planeHit)
    }

    // Hand-tracking snap targets: project every interactive MPC control, desk prop & light switch
    const snapBox = new THREE.Box3()
    const snapCorner = new THREE.Vector3()
    const snapCenter = new THREE.Vector3()
    const removeHandTargets = addHandTargets(() => {
      const rect = renderer.domElement.getBoundingClientRect()
      const roots: THREE.Object3D[] = [mpcRig.group]
      if (scenePropsRef.current.propsOn && propsGroup.visible) roots.push(propsGroup)
      if (studioRoom.group.visible) roots.push(studioRoom.lightSwitch)
      const out: HandTarget[] = []
      camera.updateMatrixWorld()
      for (const root of roots) {
        root.traverseVisible((obj) => {
          const tag = obj.userData?.control ?? obj.userData?.propId ?? obj.userData?.lightSwitch
          if (
            !tag ||
            (obj.parent &&
              (obj.parent.userData?.control ?? obj.parent.userData?.propId ?? obj.parent.userData?.lightSwitch) === tag)
          ) {
            return
          }
          snapBox.setFromObject(obj)
          if (snapBox.isEmpty()) return
          let left = Infinity
          let top = Infinity
          let right = -Infinity
          let bottom = -Infinity
          for (let i = 0; i < 8; i++) {
            snapCorner.set(
              i & 1 ? snapBox.max.x : snapBox.min.x,
              i & 2 ? snapBox.max.y : snapBox.min.y,
              i & 4 ? snapBox.max.z : snapBox.min.z,
            )
            snapCorner.project(camera)
            if (snapCorner.z > 1) return
            const sx = rect.left + ((snapCorner.x + 1) / 2) * rect.width
            const sy = rect.top + ((1 - snapCorner.y) / 2) * rect.height
            left = Math.min(left, sx)
            right = Math.max(right, sx)
            top = Math.min(top, sy)
            bottom = Math.max(bottom, sy)
          }
          const ctrl = obj.userData?.control as ControlAction | undefined
          const propId = obj.userData?.propId as PropId | undefined
          // Keep full-area aiming on the interactive LCD screen, its outer tilt bezel, and the coaster;
          // snap all other 3D pads, buttons, knobs, wheel, fader & props to their true projected 3D center
          // so oblique/circular/diagonal meshes never miss raycasts in empty AABB corners.
          const useCenterHit =
            ctrl?.kind !== 'lcd' &&
            !(ctrl?.kind === 'button' && ctrl.keyId === 'lcd-tilt') &&
            propId !== 'coaster'
          if (useCenterHit) {
            snapBox.getCenter(snapCenter).project(camera)
            if (snapCenter.z <= 1) {
              const hitX = rect.left + ((snapCenter.x + 1) / 2) * rect.width
              const hitY = rect.top + ((1 - snapCenter.y) / 2) * rect.height
              out.push({ left, top, right, bottom, hitX, hitY })
              return
            }
          }
          out.push({ left, top, right, bottom })
        })
      }
      return out
    })

    type DragState =
      | { kind: 'pad'; action: Extract<ControlAction, { kind: 'pad' }> }
      | { kind: 'button'; action: Extract<ControlAction, { kind: 'button' }> }
      | { kind: 'knob'; action: Extract<ControlAction, { kind: 'knob' }>; startY: number; startVal: number }
      | { kind: 'fader'; action: Extract<ControlAction, { kind: 'fader' }>; startY: number; startVal: number }
      | { kind: 'wheel'; action: Extract<ControlAction, { kind: 'wheel' }>; lastY: number; accum: number }
      | {
          kind: 'prop'
          id: PropId
          startClientX: number
          startClientY: number
          planeY: number
          offsetX: number
          offsetZ: number
          moved: boolean
          riders: PropId[]
        }

    // Track drags per pointerId so two tracked hands (101 & 102) can drum two pads
    // or hold a pad while riding a knob/fader/prop simultaneously!
    const activeDrags = new Map<number, DragState>()
    let lastTap: { action: ControlAction; time: number } | null = null

    const dom = renderer.domElement
    const origSetCapture = dom.setPointerCapture.bind(dom)
    const origReleaseCapture = dom.releasePointerCapture.bind(dom)
    dom.setPointerCapture = (id: number) => {
      try {
        origSetCapture(id)
      } catch {
        /* synthetic hand-tracking pointer */
      }
    }
    dom.releasePointerCapture = (id: number) => {
      try {
        if (dom.hasPointerCapture(id)) origReleaseCapture(id)
      } catch {
        /* synthetic hand-tracking pointer */
      }
    }

    const isHandPointer = (e: PointerEvent) => e.pointerId === 101 || e.pointerId === 102

    const finishDragState = (drag: DragState) => {
      if (drag.kind === 'prop') {
        const live = propRigs.get(drag.id)
        if (live) {
          if (!drag.moved) {
            if (live.rig.isDie) launchDieRoll3D(drag.id, false)
            else live.rig.onClick?.()
          } else if (live.rig.isDie) {
            launchDieRoll3D(drag.id, true)
          } else {
            const nudge = Math.round((Math.random() - 0.5) * 12)
            const prevX = live.x
            const prevZ = live.z
            live.rot += nudge
            if (!centerOverMpc(live.x, live.z)) {
              ;[live.x, live.z] = clampDeskPropOutOfMpc(live.rig.id, live.x, live.z, live.rot)
            }
            const clampDx = live.x - prevX
            const clampDz = live.z - prevZ
            if (drag.riders.length) {
              const rad = THREE.MathUtils.degToRad(nudge)
              const cos = Math.cos(rad)
              const sin = Math.sin(rad)
              for (const rid of drag.riders) {
                const rider = propRigs.get(rid)
                if (!rider) continue
                const rx0 = rider.x + clampDx - live.x
                const rz0 = rider.z + clampDz - live.z
                const [rx, rz] = clampTable(live.x + rx0 * cos - rz0 * sin, live.z + rx0 * sin + rz0 * cos)
                rider.x = rx
                rider.z = rz
                rider.rot += nudge
                rider.rig.settle()
                persistProp(rid, { x3d: rider.x, z3d: rider.z, rot: rider.rot })
              }
            }
            resolvePropCollisions(null)
            live.rig.settle()
            persistProp(drag.id, { x3d: live.x, z3d: live.z, rot: live.rot })
          }
        }
        dom.style.cursor = 'grab'
      } else if (drag.kind === 'pad') {
        mpcRig.setPadPressed(drag.action.padId, false)
        drag.action.onUp()
      } else if (drag.kind === 'button') {
        mpcRig.setPressed(drag.action.keyId, false)
        drag.action.onUp?.()
      }
    }

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return
      const picked = pickScene(e.clientX, e.clientY)
      if (!picked && hitLightSwitch(e.clientX, e.clientY)) {
        nightOn = !nightOn
        e.stopPropagation()
        e.preventDefault()
        return
      }
      if (!picked) {
        if (isHandPointer(e)) {
          e.stopPropagation()
          e.preventDefault()
        }
        return
      }

      // Release any stale drag on this same pointerId before starting a new one
      const prevDrag = activeDrags.get(e.pointerId)
      if (prevDrag) {
        finishDragState(prevDrag)
        activeDrags.delete(e.pointerId)
      }

      if (picked.kind === 'prop') {
        const live = propRigs.get(picked.id)
        if (!live) return
        controls.enabled = false
        dom.setPointerCapture(e.pointerId)
        e.stopPropagation()
        const planeY = live.curY
        const hitPt = intersectDragPlane(e.clientX, e.clientY, planeY)
        const offsetX = hitPt ? live.x - hitPt.x : 0
        const offsetZ = hitPt ? live.z - hitPt.z : 0
        activeDrags.set(e.pointerId, {
          kind: 'prop',
          id: picked.id,
          startClientX: e.clientX,
          startClientY: e.clientY,
          planeY,
          offsetX,
          offsetZ,
          moved: false,
          riders: picked.id === 'coaster' ? coasterRiders(live) : [],
        })
        dom.style.cursor = 'grabbing'
        return
      }

      const { ctrl, hit } = picked
      controls.enabled = false
      dom.setPointerCapture(e.pointerId)
      e.stopPropagation()

      if (ctrl.kind === 'pad') {
        // Compute velocity from vertical strike position on the pad (bottom/center = hard, top edge = soft ghost note)
        const localHit = hit.object.worldToLocal(hit.point.clone())
        const velocity = THREE.MathUtils.clamp(0.72 + (localHit.z / 1.6) * 0.34, 0.38, 1.0)
        mpcRig.setPadPressed(ctrl.padId, true)
        ctrl.onDown(velocity)
        activeDrags.set(e.pointerId, { kind: 'pad', action: ctrl })
      } else if (ctrl.kind === 'button') {
        mpcRig.setPressed(ctrl.keyId, true)
        ctrl.onDown()
        activeDrags.set(e.pointerId, { kind: 'button', action: ctrl })
      } else if (ctrl.kind === 'lcd') {
        if (hit.uv) ctrl.onClickUv(hit.uv.x, hit.uv.y)
        if (activeDrags.size === 0) controls.enabled = true
      } else if (ctrl.kind === 'knob') {
        const now = performance.now()
        if (lastTap && lastTap.action === ctrl && now - lastTap.time < 320 && ctrl.onReset) {
          ctrl.onReset()
          lastTap = null
          if (activeDrags.size === 0) controls.enabled = true
          return
        }
        lastTap = { action: ctrl, time: now }
        activeDrags.set(e.pointerId, { kind: 'knob', action: ctrl, startY: e.clientY, startVal: ctrl.getValue() })
      } else if (ctrl.kind === 'fader') {
        const now = performance.now()
        if (lastTap && lastTap.action === ctrl && now - lastTap.time < 320 && ctrl.onReset) {
          ctrl.onReset()
          lastTap = null
          if (activeDrags.size === 0) controls.enabled = true
          return
        }
        lastTap = { action: ctrl, time: now }
        // If clicked directly on the fader track slot (not the cap), jump immediately to that value!
        const trackMeta = hit.object.userData?.faderTrack as { halfTravel: number } | undefined
        let startVal = ctrl.getValue()
        if (trackMeta) {
          const localPt = hit.object.worldToLocal(hit.point.clone())
          const frac = THREE.MathUtils.clamp(0.5 - localPt.z / (trackMeta.halfTravel * 2), 0, 1)
          const { min, max } = ctrl.getRange()
          startVal = min + frac * (max - min)
          ctrl.setValue(startVal)
        }
        activeDrags.set(e.pointerId, { kind: 'fader', action: ctrl, startY: e.clientY, startVal })
      } else if (ctrl.kind === 'wheel') {
        activeDrags.set(e.pointerId, { kind: 'wheel', action: ctrl, lastY: e.clientY, accum: 0 })
      }
    }

    let lastHoverKey = ''
    const updateHoverInfo = (next: { label: string; hint?: string } | null) => {
      const key = next ? `${next.label}\u0000${next.hint ?? ''}` : ''
      if (key === lastHoverKey) return
      lastHoverKey = key
      setHoverInfo(next)
    }

    const onPointerMove = (e: PointerEvent) => {
      const drag = activeDrags.get(e.pointerId)
      if (!drag) {
        if (activeDrags.size > 0 || isHandPointer(e)) return
        const picked = pickScene(e.clientX, e.clientY)
        if (!picked) {
          const onSwitch = hitLightSwitch(e.clientX, e.clientY)
          dom.style.cursor = onSwitch ? 'pointer' : 'grab'
          dom.title = ''
          updateHoverInfo(
            onSwitch
              ? { label: 'Wall Switch', hint: nightOn ? 'click for daylight' : 'click for night mode' }
              : null,
          )
        } else if (picked.kind === 'prop') {
          const isDie = picked.id === 'die' || picked.id === 'd20'
          const propHint = isDie
            ? 'click to roll · drag to move · scroll to rotate'
            : picked.id === 'candle'
              ? 'click to light / blow out · drag to move · scroll to rotate'
              : 'drag to move · scroll to rotate'
          dom.title = ''
          dom.style.cursor = 'grab'
          updateHoverInfo({
            label: PROP_LABEL_BY_ID.get(picked.id) ?? picked.id,
            hint: propHint,
          })
        } else {
          const ctrl = picked.ctrl
          const k = ctrl.kind
          dom.title = ''
          dom.style.cursor = k === 'knob' || k === 'fader' || k === 'wheel' ? 'ns-resize' : 'pointer'
          if (k === 'pad') {
            const cur = stateRef.current
            const pad = cur.pads[ctrl.padIndex]
            const keyPart = pad?.keyTrigger ? `key ${pad.keyTrigger}` : ''
            if (cur.is16LevelsOn) {
              const semi = ctrl.padIndex - 7
              const sign = semi >= 0 ? '+' : ''
              updateHoverInfo({
                label: `${ctrl.label} · 16 Levels (${sign}${semi} st)`,
                hint: keyPart || undefined,
              })
            } else {
              updateHoverInfo({
                label: pad ? `${ctrl.label} · ${pad.label}` : ctrl.label,
                hint: keyPart ? `${keyPart} · hit lower for louder` : 'hit lower for louder',
              })
            }
          } else if (k === 'knob') {
            updateHoverInfo({ label: ctrl.label, hint: 'drag up/down · Shift fine · double-click reset' })
          } else if (k === 'fader') {
            updateHoverInfo({ label: ctrl.label, hint: 'drag or click track · Shift fine · double-click reset' })
          } else if (k === 'wheel') {
            updateHoverInfo({ label: ctrl.label, hint: 'drag or scroll · Shift fine' })
          } else if (k === 'lcd') {
            updateHoverInfo({ label: 'MPC2000XL LCD', hint: 'click tabs/steps · scroll BPM' })
          } else {
            updateHoverInfo({ label: ctrl.label })
          }
        }
        return
      }

      if (drag.kind === 'prop') {
        if (!drag.moved && Math.hypot(e.clientX - drag.startClientX, e.clientY - drag.startClientY) > 4) {
          drag.moved = true
        }
        if (!drag.moved) return
        const live = propRigs.get(drag.id)
        if (!live) return
        const hitPt = intersectDragPlane(e.clientX, e.clientY, drag.planeY)
        if (!hitPt) return
        const prevX = live.x
        const prevZ = live.z
        const [nx, nz] = clampTable(hitPt.x + drag.offsetX, hitPt.z + drag.offsetZ)
        live.x = nx
        live.z = nz
        live.curY = surfaceYForProp(live.rig.id, nx, nz, live.rot)
        if (drag.riders.length) {
          const dx = nx - prevX
          const dz = nz - prevZ
          for (const rid of drag.riders) {
            const rider = propRigs.get(rid)
            if (!rider) continue
            const [rx, rz] = clampTable(rider.x + dx, rider.z + dz)
            rider.x = rx
            rider.z = rz
            rider.curY = surfaceYForProp(rid, rx, rz, rider.rot)
            rider.dirty = true
          }
        }
        return
      }

      if (drag.kind === 'knob') {
        const dy = drag.startY - e.clientY
        const { min, max } = drag.action
        const sens = e.shiftKey ? 0.14 : 0.65
        const next = Math.min(max, Math.max(min, drag.startVal + dy * sens * ((max - min) / 100)))
        drag.action.setValue(next)
      } else if (drag.kind === 'fader') {
        const dy = drag.startY - e.clientY
        const { min, max } = drag.action.getRange()
        const sens = e.shiftKey ? 0.25 : 1.0
        const next = Math.min(max, Math.max(min, drag.startVal + (dy / 130) * (max - min) * sens))
        drag.action.setValue(next)
      } else if (drag.kind === 'wheel') {
        const dy = drag.lastY - e.clientY
        drag.lastY = e.clientY
        drag.accum += dy
        const threshold = e.shiftKey ? 18 : 7
        const steps = Math.trunc(drag.accum / threshold)
        if (steps !== 0) {
          drag.accum -= steps * threshold
          drag.action.onStep(steps)
        }
      }
    }

    const endDrag = (e?: PointerEvent) => {
      if (e) {
        const drag = activeDrags.get(e.pointerId)
        if (drag) {
          finishDragState(drag)
          activeDrags.delete(e.pointerId)
        }
        dom.releasePointerCapture(e.pointerId)
      } else {
        for (const drag of activeDrags.values()) finishDragState(drag)
        activeDrags.clear()
      }
      if (activeDrags.size === 0) controls.enabled = true
    }

    const onWheel = (e: WheelEvent) => {
      const picked = pickScene(e.clientX, e.clientY)
      if (!picked) return
      if (picked.kind === 'prop') {
        e.preventDefault()
        e.stopPropagation()
        const live = propRigs.get(picked.id)
        if (!live) return
        const step = e.shiftKey ? 5 : 15
        const delta = e.deltaY > 0 ? step : -step
        live.rot += delta
        live.rig.root.rotation.y = THREE.MathUtils.degToRad(-live.rot)
        if (picked.id === 'coaster') {
          const rad = THREE.MathUtils.degToRad(delta)
          const cos = Math.cos(rad)
          const sin = Math.sin(rad)
          for (const rid of coasterRiders(live)) {
            const rider = propRigs.get(rid)
            if (!rider) continue
            const dx = rider.x - live.x
            const dz = rider.z - live.z
            const [rx, rz] = clampTable(live.x + dx * cos - dz * sin, live.z + dx * sin + dz * cos)
            rider.x = rx
            rider.z = rz
            rider.rot += delta
            rider.rig.root.position.set(rx, rider.curY + rider.liftY, rz)
            rider.rig.root.rotation.y = THREE.MathUtils.degToRad(-rider.rot)
            persistProp(rid, { x3d: rx, z3d: rz, rot: rider.rot })
          }
        }
        persistProp(picked.id, { rot: live.rot })
        return
      }
      if (picked.ctrl.kind === 'wheel') {
        e.preventDefault()
        e.stopPropagation()
        picked.ctrl.onStep(e.deltaY > 0 ? -1 : 1)
      } else if (picked.ctrl.kind === 'lcd') {
        e.preventDefault()
        e.stopPropagation()
        picked.ctrl.onWheel(e.deltaY)
      }
    }

    const onPointerLeave = () => {
      updateHoverInfo(null)
    }

    dom.addEventListener('pointerdown', onPointerDown, true)
    dom.addEventListener('pointermove', onPointerMove)
    dom.addEventListener('pointerup', endDrag)
    dom.addEventListener('pointercancel', endDrag)
    dom.addEventListener('pointerleave', onPointerLeave)
    dom.addEventListener('wheel', onWheel, { passive: false, capture: true })

    const ro = new ResizeObserver(() => {
      const w = host.clientWidth || window.innerWidth
      const h = host.clientHeight || window.innerHeight
      const prev = aspectRef.current
      aspectRef.current = w / Math.max(1, h)
      camera.aspect = aspectRef.current
      camera.updateProjectionMatrix()
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr))
      renderer.setSize(w, h)
      applyDepth()
      if (Math.abs(Math.log(aspectRef.current / prev)) > 0.15) {
        cameraGoalRef.current = presetPose(presetRef.current, aspectRef.current)
      }
    })
    ro.observe(host)

    let lastDeskPropsRef: PlacedProp[] | null = null
    let propFlushAccum = 0

    const updateProps3D = (dt: number) => {
      const { propsOn: pOn, deskProps: items } = scenePropsRef.current
      propsGroup.visible = pOn
      if (!pOn) return

      if (items !== lastDeskPropsRef) {
        lastDeskPropsRef = items
        const keepIds = new Set(items.map((p) => p.id))
        for (const [id, live] of propRigs) {
          if (!keepIds.has(id)) {
            propsGroup.remove(live.rig.root)
            live.rig.dispose()
            propRigs.delete(id)
          }
        }
        for (const p of items) {
          let live = propRigs.get(p.id)
          const tx = p.x3d
          const tz = p.z3d
          if (!live) {
            const rig = buildProp3D(p.id, p.face ?? 1)
            const curY = surfaceYForProp(p.id, tx, tz, p.rot)
            rig.root.position.set(tx, curY, tz)
            rig.root.rotation.y = THREE.MathUtils.degToRad(-p.rot)
            propsGroup.add(rig.root)
            live = { rig, x: tx, z: tz, rot: p.rot, liftY: 0, curY, dirty: false }
            propRigs.set(p.id, live)
          } else {
            let isDragging = false
            for (const d of activeDrags.values()) {
              if (d.kind === 'prop' && d.id === p.id) {
                isDragging = true
                break
              }
            }
            if (!isDragging && !live.dirty) {
              live.x = tx
              live.z = tz
              live.rot = p.rot
              live.rig.setFace(p.face ?? 1)
            }
          }
        }
      }

      let anyAnimating = false
      let anyDirty = false
      const liftLerp = Math.min(1, dt * 18)

      let draggedPropId: PropId | null = null
      for (const [id, live] of propRigs) {
        let draggingThis = false
        let ridingCoaster = false
        for (const d of activeDrags.values()) {
          if (d.kind === 'prop' && d.moved) {
            if (d.id === id) {
              draggingThis = true
              draggedPropId = id
            }
            if (d.riders.includes(id)) ridingCoaster = true
          }
        }
        if (live.rig.update(dt)) anyAnimating = true

        const targetLift = draggingThis || ridingCoaster ? 1.55 : 0
        live.liftY += (targetLift - live.liftY) * liftLerp
        const targetTilt = draggingThis ? 0.08 : 0
        live.rig.body.rotation.x += (targetTilt - live.rig.body.rotation.x) * liftLerp
      }

      resolvePropCollisions(draggedPropId)

      for (const [, live] of propRigs) {
        const baseY = surfaceYForProp(live.rig.id, live.x, live.z, live.rot)
        if (baseY > live.curY) live.curY = baseY
        else live.curY += (baseY - live.curY) * Math.min(1, dt * 22)
        live.rig.root.position.set(live.x, live.curY + live.liftY, live.z)
        live.rig.root.rotation.y = THREE.MathUtils.degToRad(-live.rot)
        if (live.dirty) anyDirty = true
      }

      if (anyDirty && !anyAnimating) {
        propFlushAccum += dt
        if (propFlushAccum > 0.14) {
          propFlushAccum = 0
          const updates = new Map<PropId, { x3d: number; z3d: number; rot: number }>()
          for (const [id, live] of propRigs) {
            if (live.dirty) {
              live.dirty = false
              updates.set(id, { x3d: live.x, z3d: live.z, rot: live.rot })
            }
          }
          if (updates.size) {
            scenePropsRef.current.onUpdateProps((cur) =>
              cur.map((p) => {
                const u = updates.get(p.id)
                return u ? { ...p, ...u } : p
              }),
            )
          }
        }
      }
    }

    let raf = 0
    let contextLost = false
    let windowFocused = typeof document !== 'undefined' ? document.hasFocus() : true
    let lastInteractionAt = performance.now()
    let lastRenderAt = 0
    let lastTime = performance.now()

    const bumpActivity = () => {
      lastInteractionAt = performance.now()
    }

    const stopLoop = () => {
      if (raf) {
        cancelAnimationFrame(raf)
        raf = 0
      }
    }

    const tick = (now: number) => {
      if (contextLost || document.hidden) {
        raf = 0
        return
      }
      raf = requestAnimationFrame(tick)

      const curState = stateRef.current
      // When the window is unfocused (e.g. multiple 3D tabs/windows open side by side),
      // throttle rendering heavily so background WebGL windows don't spin up laptop fans.
      if (!windowFocused && now - lastInteractionAt > 1500 && !cameraGoalRef.current && activeDrags.size === 0) {
        const minInterval = curState.isSequencePlaying || curState.isPerformanceRecording ? 100 : 500
        if (now - lastRenderAt < minInterval) {
          return
        }
      }

      const dt = Math.min(0.05, (now - lastTime) / 1000)
      lastTime = now
      lastRenderAt = now

      syncEnvironment(curState.theme, scenePropsRef.current.surface)
      applyLighting(dt)
      mpcRig.update(curState, dt, now)
      updateProps3D(dt)

      if (cameraGoalRef.current) {
        const camLerp = Math.min(1, dt * 6.5)
        camera.position.lerp(cameraGoalRef.current.pos, camLerp)
        controls.target.lerp(cameraGoalRef.current.target, camLerp)
        if (
          camera.position.distanceTo(cameraGoalRef.current.pos) < 0.05 &&
          controls.target.distanceTo(cameraGoalRef.current.target) < 0.05
        ) {
          cameraGoalRef.current = null
        }
      }

      controls.update()
      renderer.render(scene, camera)
    }

    const startLoop = () => {
      if (contextLost || document.hidden || raf !== 0) return
      lastTime = performance.now()
      raf = requestAnimationFrame(tick)
    }

    const onVisibilityChange = () => {
      if (document.hidden) {
        stopLoop()
      } else {
        bumpActivity()
        startLoop()
      }
    }

    const onWindowFocus = () => {
      windowFocused = true
      bumpActivity()
    }

    const onWindowBlur = () => {
      windowFocused = false
    }

    const onContextLost = (e: Event) => {
      e.preventDefault()
      contextLost = true
      stopLoop()
      setWebglState('lost')
    }

    const onContextRestored = () => {
      contextLost = false
      setWebglState('ok')
      setContextKey((k) => k + 1)
    }

    dom.addEventListener('webglcontextlost', onContextLost, false)
    dom.addEventListener('webglcontextrestored', onContextRestored, false)
    dom.addEventListener('pointerdown', bumpActivity, true)
    dom.addEventListener('pointermove', bumpActivity)
    dom.addEventListener('wheel', bumpActivity, { passive: true, capture: true })
    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('focus', onWindowFocus)
    window.addEventListener('blur', onWindowBlur)

    startLoop()

    return () => {
      stopLoop()
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('focus', onWindowFocus)
      window.removeEventListener('blur', onWindowBlur)
      dom.removeEventListener('pointerdown', bumpActivity, true)
      dom.removeEventListener('pointermove', bumpActivity)
      dom.removeEventListener('wheel', bumpActivity, true)
      dom.removeEventListener('webglcontextlost', onContextLost, false)
      dom.removeEventListener('webglcontextrestored', onContextRestored, false)
      ro.disconnect()
      controls.removeEventListener('start', cancelGoal)
      controls.dispose()
      dom.removeEventListener('pointerdown', onPointerDown, true)
      dom.removeEventListener('pointermove', onPointerMove)
      dom.removeEventListener('pointerup', endDrag)
      dom.removeEventListener('pointercancel', endDrag)
      dom.removeEventListener('pointerleave', onPointerLeave)
      dom.removeEventListener('wheel', onWheel, true)
      removeHandTargets()
      mpcRig.dispose()
      studioRoom.dispose()
      for (const live of propRigs.values()) live.rig.dispose()
      propRigs.clear()
      floor.geometry.dispose()
      floorMat.dispose()
      surround.geometry.dispose()
      surroundMat.dispose()
      slabGeo.dispose()
      legGeo.dispose()
      longBeamGeo.dispose()
      shortBeamGeo.dispose()
      slabTopMat.dispose()
      slabEdgeMat.dispose()
      steelMat.dispose()
      woodMaps.dispose()
      floorTexBeige.dispose()
      floorTexBlue.dispose()
      envBeige.dispose()
      envBlue.dispose()
      envWood.dispose()
      renderer.dispose()
      dom.remove()
    }
  }, [contextKey])

  const rootClass = `studio3d ${surface === 'wood' ? 'is-wood' : state.theme === 'blue' ? 'is-blue' : ''}`

  return (
    <div className={rootClass}>
      <div className="studio3d-canvas" ref={hostRef} />

      {webglState !== 'ok' && (
        <div className="studio3d-fallback" role="alert">
          <div className="studio3d-fallback-card">
            <p className="studio3d-fallback-title">
              {webglState === 'unavailable' ? '3D view unavailable' : '3D graphics context interrupted'}
            </p>
            <p className="studio3d-fallback-body">
              {webglState === 'unavailable'
                ? 'WebGL could not be initialized in this browser or device.'
                : 'The browser paused WebGL rendering. You can retry 3D or continue in 2D mode.'}
            </p>
            <div className="studio3d-fallback-actions">
              <button
                type="button"
                className="studio3d-fallback-btn"
                onClick={() => {
                  setWebglState('ok')
                  setContextKey((k) => k + 1)
                }}
              >
                Retry 3D
              </button>
              {onFallbackTo2D && (
                <button
                  type="button"
                  className="studio3d-fallback-btn primary"
                  onClick={onFallbackTo2D}
                >
                  Switch to 2D
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="studio3d-hud">
        {hoverInfo && webglState === 'ok' && (
          <div className="hud-hint" aria-live="polite">
            <span className="hud-hint-label">{hoverInfo.label}</span>
            {hoverInfo.hint && <span className="hud-hint-sub">{hoverInfo.hint}</span>}
          </div>
        )}

        <div className="cam-bar" role="group" aria-label="Camera angles">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={preset === p.id ? 'on' : ''}
              onClick={() => {
                setPreset(p.id)
                cameraGoalRef.current = presetPose(p.id, aspectRef.current)
              }}
            >
              {p.label}
            </button>
          ))}
          {onFallbackTo2D && (
            <>
              <span className="cam-bar-sep" aria-hidden="true" />
              <button
                type="button"
                className="cam-bar-mode"
                onClick={onFallbackTo2D}
                title="Switch to 2D editor, mixer, and AI generator"
              >
                2D
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
