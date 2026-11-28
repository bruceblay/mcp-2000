import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {
  DECK_CENTER_Y,
  DECK_CENTER_Z,
  DECK_SLOPE_LEN,
  DECK_SLOPE_RAD,
  MPC_D,
  MPC_FOOT_H,
  MPC_W,
  REAR_PLATE_CENTER_Y,
  REAR_PLATE_H,
  REAR_PLATE_W,
  Y_BOTTOM,
  Y_FRONT_CREASE,
  Y_REAR_FLANGE_BOT,
  Y_REAR_SHOULDER,
  Y_REAR_TOP,
  Z_FRONT_CREASE,
  Z_FRONT_NOSE,
  Z_REAR,
  Z_REAR_CHAMFER,
  getChassisPalette,
} from '../chassisSpec'
import { createContactShadowTexture, createPowderCoatMaps } from '../materials'
import { tagControl, type MpcTheme } from '../types'

export interface MainBodyRig {
  group: THREE.Group
  /** Transform group aligned dead-flush with the slanted top play surface (+Y normal, -Z rear, +Z front). */
  panelGroup: THREE.Group
  /** Transform group aligned flush with the dark rear steel backplate (facing -Z). */
  rearGroup: THREE.Group
  /** Briefly blink the 3.5" floppy drive green activity LED (e.g. on bank switch). */
  setFloppyLed: (intensity: number) => void
  applyTheme: (theme: MpcTheme) => void
  dispose: () => void
}

/**
 * Crisp front-right lower fascia print: "AKAI professional" matching mpc2000xl_front_reference.jpg.
 */
function createFrontAkaiLogoTexture(theme: MpcTheme): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 768
  c.height = 144
  const ctx = c.getContext('2d')!
  ctx.clearRect(0, 0, c.width, c.height)

  const pal = getChassisPalette(theme)
  ctx.fillStyle = pal.akaiFrontInk
  ctx.textBaseline = 'middle'

  // Bold wide Akai serif wordmark
  ctx.font = '900 84px Georgia, "Times New Roman", serif'
  ctx.textAlign = 'left'
  ctx.fillText('AKAI', 18, 74)

  // Italic "professional" beside AKAI
  ctx.font = 'italic 500 42px Georgia, "Times New Roman", serif'
  ctx.fillText('professional', 286, 82)

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

/**
 * White FCC / Canadian ICES-003 compliance sticker on the right side wall
 * (matches mpc2000xl_right_reference.jpg).
 */
function createRightFccStickerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 160
  const ctx = c.getContext('2d')!

  ctx.fillStyle = '#f3f2ee'
  ctx.fillRect(0, 0, c.width, c.height)

  // Subtle paper sticker border
  ctx.strokeStyle = 'rgba(0,0,0,0.16)'
  ctx.lineWidth = 3
  ctx.strokeRect(2, 2, c.width - 4, c.height - 4)

  ctx.fillStyle = '#2d2e30'
  ctx.font = '600 17px "Helvetica Neue", Helvetica, Arial, sans-serif'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'
  const lines = [
    'THIS DEVICE COMPLIES WITH PART 15 OF THE FCC RULES. OPERATION IS SUBJECT TO THE FOLLOWING TWO CONDITIONS:',
    '(1) THIS DEVICE MAY NOT CAUSE HARMFUL INTERFERENCE, AND (2) THIS DEVICE MUST ACCEPT ANY INTERFERENCE',
    'RECEIVED, INCLUDING INTERFERENCE THAT MAY CAUSE UNDESIRED OPERATION.',
    '',
    'THIS CLASS B DIGITAL APPARATUS COMPLIES WITH CANADIAN ICES-003.',
    'CET APPAREIL NUMERIQUE DE LA CLASSE B EST CONFORME A LA NORME NMB-003 DU CANADA.',
  ]
  lines.forEach((line, i) => {
    ctx.fillText(line, 24, 16 + i * 21)
  })

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

/**
 * Builds Section 1 — 1:1 Akai MPC2000XL Main Body & Enclosure verified against all 5 reference photos:
 *  - Sleek 405 x 92.5 x 331 mm warm-beige stamped steel wedge body with 7.8° slope & rear top chamfer
 *  - Clean flat stamped side walls with 2 circular countersunk Phillips screws each side
 *    + white FCC/ICES-003 compliance sticker on the right side wall
 *  - Molded warm-beige front endcap with flat angled brow, vertical front lip strip, recessed left
 *    3.5" 2HD floppy disk drive bay, and smooth diagonal S-curve sweep into the slightly deeper
 *    right lower cheek stamped with "AKAI professional"
 *  - Rear folded beige perimeter frame (top flange with 3 screws + left/right side tabs with 1 screw each)
 *    surrounding the recessed matte-charcoal steel backplate ready for Section 2
 *  - Recessed bottom steel pan, 4 rubber feet, and studio contact AO shadow
 */
export function buildMainBody(initialTheme: MpcTheme, onFloppyClick?: () => void): MainBodyRig {
  const group = new THREE.Group()
  group.name = 'mpc2000xl-main-body'

  const geometries: THREE.BufferGeometry[] = []
  const materials: THREE.Material[] = []
  const textures: THREE.Texture[] = []
  const disposables: { dispose: () => void }[] = []

  const trackGeo = <T extends THREE.BufferGeometry>(g: T) => {
    geometries.push(g)
    return g
  }
  const trackMat = <T extends THREE.Material>(m: T) => {
    materials.push(m)
    return m
  }
  const trackTex = <T extends THREE.Texture>(t: T) => {
    textures.push(t)
    return t
  }

  let currentTheme = initialTheme
  const pal = getChassisPalette(initialTheme)
  const powderMaps = createPowderCoatMaps(7.5, 6.0)
  disposables.push(powderMaps)

  const halfW = MPC_W / 2 // 20.25

  /* ---------------- Shared PBR Materials ---------------- */
  const shellMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: pal.shellHex,
      metalness: 0.14,
      roughness: 0.56,
      normalMap: powderMaps.normalMap,
      normalScale: new THREE.Vector2(0.16, 0.16),
      roughnessMap: powderMaps.roughnessMap,
      clearcoat: 0.04,
      clearcoatRoughness: 0.72,
    }),
  )

  const browMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: pal.browHex,
      metalness: 0.08,
      roughness: 0.52,
      normalMap: powderMaps.normalMap,
      normalScale: new THREE.Vector2(0.11, 0.11),
      clearcoat: 0.05,
      clearcoatRoughness: 0.68,
    }),
  )

  const recessValanceMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: pal.recessValanceHex,
      metalness: 0.06,
      roughness: 0.62,
      normalMap: powderMaps.normalMap,
      normalScale: new THREE.Vector2(0.12, 0.12),
    }),
  )

  const lowerFasciaMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: pal.lowerFasciaHex,
      metalness: 0.08,
      roughness: 0.54,
      normalMap: powderMaps.normalMap,
      normalScale: new THREE.Vector2(0.12, 0.12),
      clearcoat: 0.05,
      clearcoatRoughness: 0.68,
    }),
  )

  const rearPlateMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: pal.rearPlateHex,
      metalness: 0.28,
      roughness: 0.58,
      normalMap: powderMaps.normalMap,
      normalScale: new THREE.Vector2(0.14, 0.14),
    }),
  )

  const bottomPanMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: pal.bottomPanHex,
      metalness: 0.35,
      roughness: 0.68,
    }),
  )

  const steelScrewMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc2c6cc, metalness: 0.86, roughness: 0.24 }),
  )
  const brushedLipMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb6b9bc, metalness: 0.72, roughness: 0.38 }),
  )
  const darkRecessMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x202124, roughness: 0.72, metalness: 0.22 }))
  const blackSlotMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x090a0c }))

  /* ---------------- 1. Grounded Contact Shadow & 4 Rubber Feet ---------------- */
  const aoTex = trackTex(createContactShadowTexture())
  const aoPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(MPC_W * 1.18, MPC_D * 1.18)).rotateX(-Math.PI / 2),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: aoTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.76,
      }),
    ),
  )
  aoPlane.position.set(0.18, 0.008, 0.22)
  group.add(aoPlane)

  const footMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1b1c1f, roughness: 0.92, metalness: 0.04 }))
  const footGeo = trackGeo(new THREE.CylinderGeometry(1.5, 1.68, MPC_FOOT_H + 0.08, 24))
  const footCoords: [number, number][] = [
    [-13.4, -12.6],
    [13.4, -12.6],
    [-13.4, 11.4],
    [13.4, 11.4],
  ]
  for (const [fx, fz] of footCoords) {
    const foot = new THREE.Mesh(footGeo, footMat)
    foot.position.set(fx, (MPC_FOOT_H + 0.08) / 2, fz)
    foot.castShadow = true
    foot.receiveShadow = true
    group.add(foot)
  }

  // Dark recessed bottom steel pan
  const bottomPan = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(MPC_W - 0.6, 0.36, 30.6, 2, 0.05)),
    bottomPanMat,
  )
  bottomPan.position.set(0, Y_BOTTOM + 0.18, -0.9)
  bottomPan.castShadow = true
  bottomPan.receiveShadow = true
  group.add(bottomPan)

  /* ---------------- 2. Main Stamped-Steel Wedge Body with Rear Top Chamfer ---------------- */
  // Matches mpc2000xl_side_reference.jpg & mpc2000xl_right_reference.jpg:
  // Clean 7.8 deg top deck, crisp 45 deg rear-top shoulder chamfer, flat smooth steel side walls.
  const uBev = 0.12
  const bodyShape = new THREE.Shape()
  bodyShape.moveTo(Z_REAR + uBev, Y_BOTTOM + 0.22 + uBev)
  bodyShape.lineTo(Z_FRONT_CREASE - uBev, Y_BOTTOM + 0.22 + uBev)
  bodyShape.lineTo(Z_FRONT_CREASE - uBev, Y_FRONT_CREASE - uBev)
  bodyShape.lineTo(Z_REAR_CHAMFER, Y_REAR_TOP - uBev)
  bodyShape.lineTo(Z_REAR + uBev, Y_REAR_SHOULDER - uBev * 0.5)
  bodyShape.closePath()

  const bodyGeo = trackGeo(
    new THREE.ExtrudeGeometry(bodyShape, {
      depth: MPC_W - uBev * 2,
      bevelEnabled: true,
      bevelThickness: uBev,
      bevelSize: uBev,
      bevelSegments: 3,
    }),
  )
  bodyGeo.translate(0, 0, -(MPC_W - uBev * 2) / 2)
  bodyGeo.rotateY(-Math.PI / 2)
  const mainWedge = new THREE.Mesh(bodyGeo, shellMat)
  mainWedge.castShadow = true
  mainWedge.receiveShadow = true
  group.add(mainWedge)

  // Clean vertical wrap-around seam separating metal shell from molded front bezel (z = Z_FRONT_CREASE)
  for (const side of [-1, 1]) {
    const seamLine = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.032, Y_FRONT_CREASE - Y_BOTTOM - 0.34, 0.055)),
      darkRecessMat,
    )
    seamLine.position.set(side * (halfW + 0.004), (Y_FRONT_CREASE + Y_BOTTOM + 0.18) / 2, Z_FRONT_CREASE)
    group.add(seamLine)
  }

  /* ---------------- 3 & 4. Unified Single-Piece Molded Front Endcap ---------------- */
  // Rebuilt directly from high-magnification crops of mpc2000xl_front/side/right_reference.jpg:
  // ONE continuous seamless molded shell wrapping across the full width with:
  //   - Crisp top crease meeting the metal top deck at Z_FRONT_CREASE (14.70)
  //   - Flat ~35 deg angled upper brow dropping to a clean horizontal nose ridge (y = 4.28)
  //   - Continuous ~6.3 deg inward-undercut lower front face (ZERO horizontal seam on right half!)
  //   - Single smoothly carved recessed pocket on lower-left/center (x = -18.95..+5.7) with a
  //     straight overhang roof at y = 3.12 sweeping cleanly down-right via a smooth S-curve ramp
  //     into the flush right front cheek, plus gently rounded left/right vertical wrap corners!
  const Y_RIDGE = 4.28
  const UNDERCUT_SLOPE = 0.11 // ~6.28 deg inward taper toward bottom
  const UNDERCUT_RAD = Math.atan(UNDERCUT_SLOPE)
  const POCKET_DEPTH = 0.88 // 8.8 mm recessed pocket depth
  const X_LEFT_PILLAR = -18.45 // 18 mm left vertical cheek pillar matching front reference
  const Y_ROOF_LEFT = 3.12 // horizontal overhang ceiling above floppy bay
  const X_RAMP_START = 1.55 // where overhang roof begins sweeping down-right
  const X_RAMP_END = 5.65 // where diagonal sweep merges flush into bottom edge
  const BEVEL_W = 0.34 // 3.4 mm smooth rounded inner bevel around pocket & diagonal ramp

  const smoothstep = (edge0: number, edge1: number, x: number) => {
    const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)))
    return t * t * (3 - 2 * t)
  }

  const bowAtX = (x: number) => 0.15 * Math.cos((x / halfW) * (Math.PI / 2))

  // Corner wrap pullback at far-left/right vertical edges (2.5 mm soft vertical corner fillet)
  const cornerPullback = (x: number) => {
    const edgeDist = halfW - Math.abs(x)
    const r = 0.28
    if (edgeDist >= r) return 0
    const d = r - edgeDist
    return r - Math.sqrt(Math.max(0, r * r - d * d))
  }

  // Slight bottom silhouette rise on left-center (2.4 mm clearance under floppy bay)
  const bottomYAtX = (x: number) => {
    const t = smoothstep(2.4, 5.8, x)
    return (Y_BOTTOM + 0.34) * (1 - t) + (Y_BOTTOM + 0.10) * t
  }

  // Height of the carved pocket's top/diagonal ceiling at x
  const pocketRoofY = (x: number) => {
    if (x <= X_RAMP_START) return Y_ROOF_LEFT
    if (x >= X_RAMP_END) return bottomYAtX(x) - 0.5
    const t = smoothstep(X_RAMP_START, X_RAMP_END, x)
    return Y_ROOF_LEFT * (1 - t) + bottomYAtX(x) * t
  }

  const zFlushAt = (x: number, y: number) => {
    const zRidge = Z_FRONT_NOSE - 0.08 + bowAtX(x) - cornerPullback(x)
    if (y >= Y_RIDGE) {
      // Smooth upper brow plane from (Z_FRONT_CREASE, Y_FRONT_CREASE) to (zRidge, Y_RIDGE)
      const t = (Y_FRONT_CREASE - y) / (Y_FRONT_CREASE - Y_RIDGE)
      const zCrease = Z_FRONT_CREASE + 0.01 - cornerPullback(x) * 0.25
      return zCrease + (zRidge - zCrease) * t
    }
    return zRidge - UNDERCUT_SLOPE * (Y_RIDGE - y)
  }

  const frontZAt = (x: number, y: number) => {
    const zf = zFlushAt(x, y)
    if (y >= Y_RIDGE) return zf
    const dTop = pocketRoofY(x) - y
    const dLeft = x - X_LEFT_PILLAR
    const mask = smoothstep(0, BEVEL_W, dTop) * smoothstep(0, BEVEL_W, dLeft)
    return zf - POCKET_DEPTH * mask
  }

  // Non-uniform X samples: dense at vertical corners, left pillar step, and S-curve ramp
  const xSamplesSet = new Set<number>()
  const addRange = (a: number, b: number, n: number) => {
    for (let i = 0; i <= n; i++) {
      xSamplesSet.add(Number((a + ((b - a) * i) / n).toFixed(4)))
    }
  }
  addRange(-halfW, -halfW + 0.35, 6)
  addRange(-halfW + 0.35, X_LEFT_PILLAR - 0.15, 6)
  addRange(X_LEFT_PILLAR - 0.15, X_LEFT_PILLAR + BEVEL_W + 0.15, 10)
  addRange(X_LEFT_PILLAR + BEVEL_W + 0.15, X_RAMP_START - 0.2, 24)
  addRange(X_RAMP_START - 0.2, X_RAMP_END + 0.4, 34)
  addRange(X_RAMP_END + 0.4, halfW - 0.35, 20)
  addRange(halfW - 0.35, halfW, 6)
  const xs = Array.from(xSamplesSet).sort((a, b) => a - b)

  // Normalized V rows: 0..1 on upper brow (with sharp ridge split), 0..1 on lower front face
  const browRows = 6
  const lowerRows = 38

  const buildStripSurface = (
    rows: number,
    yForRow: (x: number, r: number) => number,
    zForPoint: (x: number, y: number) => number,
  ) => {
    const nX = xs.length
    const nY = rows + 1
    const pos = new Float32Array(nX * nY * 3)
    const idx: number[] = []
    for (let j = 0; j < nY; j++) {
      for (let i = 0; i < nX; i++) {
        const x = xs[i]
        const y = yForRow(x, j / rows)
        const z = zForPoint(x, y)
        const k = (j * nX + i) * 3
        pos[k] = x
        pos[k + 1] = y
        pos[k + 2] = z
      }
    }
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < nX - 1; i++) {
        const a = j * nX + i
        const b = a + 1
        const c = a + nX
        const d = c + 1
        // j increases downward (-Y), i increases rightward (+X) => (a, c, b) faces +Z/+Y outward!
        idx.push(a, c, b, b, c, d)
      }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setIndex(idx)
    g.computeVertexNormals()
    return trackGeo(g)
  }

  // Upper angled brow surface (separate vertex strip from lower face so the ridge at Y_RIDGE stays crisp!)
  const upperBrowGeo = buildStripSurface(
    browRows,
    (_x, t) => Y_FRONT_CREASE - t * (Y_FRONT_CREASE - Y_RIDGE),
    (x, y) => zFlushAt(x, y),
  )
  const upperBrowMesh = new THREE.Mesh(upperBrowGeo, browMat)
  upperBrowMesh.castShadow = true
  upperBrowMesh.receiveShadow = true
  group.add(upperBrowMesh)

  // Continuous lower sculpted front face (seamless S-curve pocket carved right into the shell!)
  const lowerFrontGeo = buildStripSurface(
    lowerRows,
    (x, t) => Y_RIDGE - t * (Y_RIDGE - bottomYAtX(x)),
    (x, y) => frontZAt(x, y),
  )
  const lowerFrontMesh = new THREE.Mesh(lowerFrontGeo, lowerFasciaMat)
  lowerFrontMesh.castShadow = true
  lowerFrontMesh.receiveShadow = true
  group.add(lowerFrontMesh)

  // Bottom closing surface of front molded endcap (connects front bottom edge back to Z_FRONT_CREASE)
  const bottomCapGeo = buildStripSurface(
    1,
    (x, _t) => bottomYAtX(x),
    (_x, y) => y, // placeholder overwritten below
  )
  {
    const nX = xs.length
    const pArr = bottomCapGeo.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < nX; i++) {
      const x = xs[i]
      const by = bottomYAtX(x)
      // Row 0 = front bottom edge, Row 1 = back seam at Z_FRONT_CREASE (normals face -Y!)
      pArr.setXYZ(i, x, by, frontZAt(x, by))
      pArr.setXYZ(nX + i, x, by, Z_FRONT_CREASE - 0.04)
    }
    pArr.needsUpdate = true
    bottomCapGeo.computeVertexNormals()
  }
  const bottomCapMesh = new THREE.Mesh(bottomCapGeo, lowerFasciaMat)
  bottomCapMesh.castShadow = true
  group.add(bottomCapMesh)

  // Left (-X) and Right (+X) molded endcap side cheeks wrapping cleanly back to Z_FRONT_CREASE
  for (const side of [-1, 1]) {
    const ex = side * halfW
    const by = bottomYAtX(ex)
    const sideProfile: [number, number][] = [
      [Z_FRONT_CREASE - 0.04, Y_FRONT_CREASE - 0.01],
      [zFlushAt(ex, Y_RIDGE), Y_RIDGE],
      [zFlushAt(ex, by), by],
      [Z_FRONT_CREASE - 0.04, by],
    ]
    const sPos = new Float32Array(sideProfile.length * 3)
    sideProfile.forEach(([pz, py], i) => {
      sPos[i * 3] = ex
      sPos[i * 3 + 1] = py
      sPos[i * 3 + 2] = pz
    })
    const sGeo = trackGeo(new THREE.BufferGeometry())
    sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3))
    // Outward winding: -X for left, +X for right
    sGeo.setIndex(side === -1 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3])
    sGeo.computeVertexNormals()
    const cheekMesh = new THREE.Mesh(sGeo, lowerFasciaMat)
    cheekMesh.castShadow = true
    cheekMesh.receiveShadow = true
    group.add(cheekMesh)
  }

  // "AKAI professional" print conformed vertex-by-vertex to the gently bowed, undercut front cheek!
  const akaiFrontTexBeige = trackTex(createFrontAkaiLogoTexture('beige'))
  const akaiFrontTexBlue = trackTex(createFrontAkaiLogoTexture('blue'))
  const akaiFrontMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: initialTheme === 'blue' ? akaiFrontTexBlue : akaiFrontTexBeige,
      transparent: true,
      depthWrite: false,
    }),
  )
  const akaiX = 12.6
  const akaiY = 1.98
  const akaiW = 8.8
  const akaiH = 1.65
  const akaiGeo = trackGeo(new THREE.PlaneGeometry(akaiW, akaiH, 18, 2))
  {
    const pArr = akaiGeo.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < pArr.count; i++) {
      const lx = pArr.getX(i)
      const ly = pArr.getY(i)
      const wx = akaiX + lx
      const wy = akaiY + ly
      pArr.setXYZ(i, wx, wy, zFlushAt(wx, wy) + 0.026)
    }
    pArr.needsUpdate = true
    akaiGeo.computeVertexNormals()
  }
  const akaiFrontBadge = new THREE.Mesh(akaiGeo, akaiFrontMat)
  group.add(akaiFrontBadge)

  /* ---------------- 5. Flush-Mounted Left-Side 3.5" 2HD Floppy Disk Drive ---------------- */
  // Mounted dead-flush inside the recessed pocket wall (tilted at UNDERCUT_RAD to match wall!)
  const floppyX = -12.65
  const floppyY = 1.84
  const floppyWallZ = frontZAt(floppyX, floppyY)
  const floppyGroup = new THREE.Group()
  floppyGroup.position.set(floppyX, floppyY, floppyWallZ + 0.01)
  floppyGroup.rotation.x = UNDERCUT_RAD

  // Crisp dark hairline bay cutout outline matching mpc2000xl_front_reference.jpg
  const floppyFrame = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(10.42, 2.08, 0.08)),
    darkRecessMat,
  )
  floppyFrame.position.z = 0.02
  floppyGroup.add(floppyFrame)

  const floppyBezelMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: pal.floppyBezelHex,
      roughness: 0.46,
      metalness: 0.04,
      clearcoat: 0.08,
    }),
  )
  const floppyBezel = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(10.16, 1.88, 0.24, 2, 0.03)),
    floppyBezelMat,
  )
  floppyBezel.position.z = 0.09
  floppyBezel.castShadow = true
  floppyBezel.receiveShadow = true
  floppyGroup.add(floppyBezel)

  // Full-width horizontal disk slot near upper third
  const floppySlot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.0, 0.22, 0.08)), blackSlotMat)
  floppySlot.position.set(0, 0.38, 0.19)
  floppyGroup.add(floppySlot)

  // Centered rectangular thumb recess directly below disk slot
  const floppyThumbRecess = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(3.15, 0.74, 0.1, 2, 0.04)),
    recessValanceMat,
  )
  floppyThumbRecess.position.set(0.05, -0.06, 0.175)
  floppyGroup.add(floppyThumbRecess)

  // Lower-right eject pocket & neat protruding eject button
  const ejectPocket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.38, 0.62, 0.08)), darkRecessMat)
  ejectPocket.position.set(3.25, -0.36, 0.19)
  floppyGroup.add(ejectPocket)

  const floppyEjectMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: pal.floppyEjectHex,
      roughness: 0.45,
      metalness: 0.04,
    }),
  )
  const ejectButton = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(1.16, 0.44, 0.2, 2, 0.03)),
    floppyEjectMat,
  )
  ejectButton.position.set(3.25, -0.36, 0.25)
  ejectButton.castShadow = true
  floppyGroup.add(ejectButton)

  // Tiny lower-left green activity LED
  const floppyLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2a4a29,
      emissive: new THREE.Color(0x32eb4a),
      emissiveIntensity: 0.05,
      roughness: 0.25,
    }),
  )
  const floppyLed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.15, 0.06)), floppyLedMat)
  floppyLed.position.set(-3.35, -0.4, 0.21)
  floppyGroup.add(floppyLed)

  if (onFloppyClick) {
    tagControl(floppyGroup, {
      kind: 'button',
      keyId: 'floppy-disk',
      label: '3.5" Floppy Drive (Export Kit)',
      onDown: onFloppyClick,
    })
  }

  group.add(floppyGroup)

  /* ---------------- 6. Flat Stamped Side Walls: Countersunk Screws + Right FCC Sticker ---------------- */
  // Matches mpc2000xl_side_reference.jpg & mpc2000xl_right_reference.jpg (smooth steel, NO ribs!)
  const dimpleRingGeo = trackGeo(new THREE.RingGeometry(0.28, 0.48, 20))
  const screwHeadGeo = trackGeo(new THREE.CylinderGeometry(0.27, 0.27, 0.12, 18)).rotateZ(Math.PI / 2)
  const crossBarGeo = trackGeo(new THREE.BoxGeometry(0.05, 0.26, 0.055))

  for (const side of [-1, 1]) {
    const sx = side * halfW
    for (const [sz, sy] of [[-11.2, 1.85], [10.2, 1.65]]) {
      const sg = new THREE.Group()
      sg.position.set(sx, sy, sz)

      // Subtle shaded countersunk recess ring
      const dimple = new THREE.Mesh(dimpleRingGeo, recessValanceMat)
      dimple.rotation.y = side === 1 ? Math.PI / 2 : -Math.PI / 2
      dimple.position.x = side * 0.012
      sg.add(dimple)

      const bore = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.29, 18)), darkRecessMat)
      bore.rotation.y = side === 1 ? Math.PI / 2 : -Math.PI / 2
      bore.position.x = side * 0.014
      sg.add(bore)

      const head = new THREE.Mesh(screwHeadGeo, steelScrewMat)
      head.position.x = side * 0.02
      sg.add(head)

      const crossV = new THREE.Mesh(crossBarGeo, darkRecessMat)
      crossV.position.x = side * 0.075
      sg.add(crossV)

      const crossH = new THREE.Mesh(crossBarGeo, darkRecessMat)
      crossH.rotation.x = Math.PI / 2
      crossH.position.x = side * 0.075
      sg.add(crossH)

      group.add(sg)
    }
  }

  // White FCC / ICES-003 compliance sticker on the right side wall (mpc2000xl_right_reference.jpg)
  const fccTex = trackTex(createRightFccStickerTexture())
  const fccSticker = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(16.2, 2.35)),
    trackMat(new THREE.MeshStandardMaterial({ map: fccTex, roughness: 0.42, metalness: 0.02 })),
  )
  fccSticker.rotation.y = Math.PI / 2
  fccSticker.position.set(halfW + 0.014, 2.52, -0.6)
  group.add(fccSticker)

  /* ---------------- 7. Rear Beige Perimeter Frame & Matte-Charcoal Backplate ---------------- */
  // Matches mpc2000xl_back_reference.jpg pixel-for-pixel:
  // - Folded top beige flange (9.5 mm) with 3 Phillips screws
  // - Folded left & right beige side tabs (7.5 mm each) with 1 screw near bottom each
  // - Recessed matte-charcoal steel backplate (390 x 75 mm)
  // - Subtle brushed-steel bottom lip strip
  const topFlangeH = Y_REAR_SHOULDER - Y_REAR_FLANGE_BOT // 0.95
  const topFlange = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(MPC_W - 0.14, topFlangeH, 0.24, 2, 0.04)),
    shellMat,
  )
  topFlange.position.set(0, Y_REAR_FLANGE_BOT + topFlangeH / 2, Z_REAR - 0.02)
  topFlange.castShadow = true
  topFlange.receiveShadow = true
  group.add(topFlange)

  const sideTabW = (MPC_W - REAR_PLATE_W) / 2 // 0.75 (7.5 mm)
  for (const side of [-1, 1]) {
    const tab = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(sideTabW, REAR_PLATE_H + 0.3, 0.24, 2, 0.04)),
      shellMat,
    )
    tab.position.set(side * (halfW - sideTabW / 2 - 0.04), REAR_PLATE_CENTER_Y, Z_REAR - 0.02)
    tab.castShadow = true
    tab.receiveShadow = true
    group.add(tab)
  }

  // Brushed metallic lower steel lip peeking under rear backplate
  const rearBottomLip = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(REAR_PLATE_W + 0.1, 0.22, 0.12)),
    brushedLipMat,
  )
  rearBottomLip.position.set(0, Y_BOTTOM + 0.16, Z_REAR - 0.03)
  group.add(rearBottomLip)

  // Matte-charcoal steel rear backplate (Section 2 will mount all 1:1 ports directly onto rearGroup)
  const backplateMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(REAR_PLATE_W, REAR_PLATE_H)),
    rearPlateMat,
  )
  backplateMesh.position.set(0, REAR_PLATE_CENTER_Y, Z_REAR - 0.015)
  backplateMesh.rotation.y = Math.PI
  backplateMesh.receiveShadow = true
  group.add(backplateMesh)

  // 5 perimeter beige-frame Phillips screws matching mpc2000xl_back_reference.jpg
  // (3 across top flange: left/center/right; 1 on left side tab; 1 on right side tab)
  const rearScrewGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.1, 16)).rotateX(Math.PI / 2)
  const phillipsBarGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.05, 0.04))
  const addRearFrameScrew = (x: number, y: number) => {
    const sg = new THREE.Group()
    sg.position.set(x, y, Z_REAR - 0.13)
    sg.add(new THREE.Mesh(rearScrewGeo, steelScrewMat))
    const bh = new THREE.Mesh(phillipsBarGeo, darkRecessMat)
    bh.position.z = -0.05
    sg.add(bh)
    const bv = new THREE.Mesh(phillipsBarGeo, darkRecessMat)
    bv.rotation.z = Math.PI / 2
    bv.position.z = -0.05
    sg.add(bv)
    group.add(sg)
  }
  addRearFrameScrew(-18.6, Y_REAR_FLANGE_BOT + 0.35)
  addRearFrameScrew(0.5, Y_REAR_FLANGE_BOT + 0.35)
  addRearFrameScrew(18.6, Y_REAR_FLANGE_BOT + 0.35)
  addRearFrameScrew(-19.55, Y_BOTTOM + 1.4)
  addRearFrameScrew(19.55, Y_BOTTOM + 1.4)

  /* ---------------- 8. Mounting Groups for Rear Panel (Sec 2) & Play Surface (Sec 3-6) ---------------- */
  const panelGroup = new THREE.Group()
  panelGroup.name = 'mpc2000xl-play-surface'
  panelGroup.position.set(0, DECK_CENTER_Y, DECK_CENTER_Z)
  panelGroup.rotation.x = DECK_SLOPE_RAD
  group.add(panelGroup)

  const topDeckSurface = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(MPC_W - 0.44, DECK_SLOPE_LEN - 0.24)).rotateX(-Math.PI / 2),
    shellMat,
  )
  topDeckSurface.position.y = 0.01
  topDeckSurface.receiveShadow = true
  panelGroup.add(topDeckSurface)

  const rearGroup = new THREE.Group()
  rearGroup.name = 'mpc2000xl-rear-panel'
  rearGroup.position.set(0, REAR_PLATE_CENTER_Y, Z_REAR - 0.02)
  rearGroup.rotation.y = Math.PI
  group.add(rearGroup)

  /* ---------------- Theme Switcher & Disposal ---------------- */
  const applyTheme = (theme: MpcTheme) => {
    if (theme === currentTheme) return
    currentTheme = theme
    const p = getChassisPalette(theme)
    shellMat.color.setHex(p.shellHex)
    browMat.color.setHex(p.browHex)
    recessValanceMat.color.setHex(p.recessValanceHex)
    lowerFasciaMat.color.setHex(p.lowerFasciaHex)
    rearPlateMat.color.setHex(p.rearPlateHex)
    bottomPanMat.color.setHex(p.bottomPanHex)
    floppyBezelMat.color.setHex(p.floppyBezelHex)
    floppyEjectMat.color.setHex(p.floppyEjectHex)
    akaiFrontMat.map = theme === 'blue' ? akaiFrontTexBlue : akaiFrontTexBeige
    akaiFrontMat.needsUpdate = true
  }

  const setFloppyLed = (intensity: number) => {
    floppyLedMat.emissiveIntensity = intensity
  }

  const dispose = () => {
    geometries.forEach((g) => g.dispose())
    materials.forEach((m) => m.dispose())
    textures.forEach((t) => t.dispose())
    disposables.forEach((d) => d.dispose())
  }

  return {
    group,
    panelGroup,
    rearGroup,
    setFloppyLed,
    applyTheme,
    dispose,
  }
}
