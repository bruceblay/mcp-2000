import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { REAR_PLATE_H, REAR_PLATE_W } from '../chassisSpec'
import { tagControl } from '../types'

export interface RearPanelRig {
  group: THREE.Group
  setPoweredOn: (on: boolean) => void
  dispose: () => void
}

// Local rearGroup coordinates: u in [-19.5..+19.5] (left->right facing back), v in [-3.75..+3.75] (bot->top)
const TOP_JACKS_U = [-18.35, -16.5, -14.65, -12.8, -10.95] as const // PHONES, ST-R, ST-L, REC-R, REC-L
const TOP_JACK_V = 2.08

const MIDI_U = [-8.7, -6.7, -4.65, -2.65] as const // OUT B, OUT A, IN 2, IN 1
const MIDI_V = 1.82

const SCSI_U = 1.05
const SCSI_V = 2.42

const DIGITAL_U = [-17.9, -16.45] as const // OUT, IN
const ASSIGNABLE_U = [-14.48, -12.67, -10.86, -9.05, -7.24, -5.43, -3.62, -1.81] as const // 8..1
const SMPTE_U = [2.75, 5.05] as const // OUT, IN
const BOT_ROW_V = -1.62

const POWER_U = 15.1
const POWER_V = 2.08

const IEC_U = 15.4
const IEC_V = -1.78

/**
 * Ultra-crisp 1:1 MPC2000XL rear panel silkscreen canvas matching mpc2000xl_back_reference.jpg.
 */
function createRearPanelSilkscreenTexture(): THREE.CanvasTexture {
  const S = 50 // 1950 x 375 px
  const W = Math.round(REAR_PLATE_W * S)
  const H = Math.round(REAR_PLATE_H * S)
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')!

  const toX = (u: number) => (u + REAR_PLATE_W / 2) * S
  const toY = (v: number) => (REAR_PLATE_H / 2 - v) * S

  // Matte charcoal/black painted steel plate
  ctx.fillStyle = '#292b2e'
  ctx.fillRect(0, 0, W, H)

  // Subtle metallic satin horizontal brushed sheen
  const g = ctx.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, 'rgba(255,255,255,0.03)')
  g.addColorStop(0.5, 'rgba(255,255,255,0)')
  g.addColorStop(1, 'rgba(0,0,0,0.08)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)

  const ink = '#e6e4dc'
  const inkSoft = '#c8c6be'
  ctx.strokeStyle = inkSoft
  ctx.fillStyle = ink
  ctx.lineWidth = 2.2

  const text = (
    str: string,
    u: number,
    v: number,
    pxSize: number,
    align: CanvasTextAlign = 'center',
    weight = '700',
    color = ink,
  ) => {
    ctx.fillStyle = color
    ctx.font = `${weight} ${pxSize}px "Helvetica Neue", Helvetica, Arial, sans-serif`
    ctx.textAlign = align
    ctx.textBaseline = 'middle'
    ctx.fillText(str, toX(u), toY(v))
  }

  const line = (u1: number, v1: number, u2: number, v2: number, lw = 2.2) => {
    ctx.strokeStyle = inkSoft
    ctx.lineWidth = lw
    ctx.beginPath()
    ctx.moveTo(toX(u1), toY(v1))
    ctx.lineTo(toX(u2), toY(v2))
    ctx.stroke()
  }

  /* ---- 1. Top-Left Audio Jacks Framing & Labels (PHONES, STEREO OUT, RECORD IN) ---- */
  // Rounded grouping box around PHONES + STEREO OUT + RECORD IN
  ctx.strokeStyle = inkSoft
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.roundRect(toX(-19.15), toY(3.12), toX(-13.85) - toX(-19.15), toY(1.02) - toY(3.12), 10)
  ctx.stroke()
  ctx.beginPath()
  ctx.roundRect(toX(-13.65), toY(3.12), toX(-10.15) - toX(-13.65), toY(1.02) - toY(3.12), 10)
  ctx.stroke()

  // Clear tiny gaps behind top labels for crisp Akai look
  const labelPill = (str: string, u: number, v: number, wUnits: number, px = 13) => {
    ctx.fillStyle = '#292b2e'
    ctx.fillRect(toX(u - wUnits / 2), toY(v + 0.24), wUnits * S, 0.48 * S)
    text(str, u, v, px, 'center', '700', ink)
  }
  labelPill('PHONES', -18.35, 3.12, 1.5, 11)
  labelPill('RIGHT', -16.5, 3.12, 1.15, 11)
  labelPill('LEFT', -14.65, 3.12, 0.95, 11)
  labelPill('RIGHT', -12.8, 3.12, 1.15, 11)
  labelPill('LEFT', -10.95, 3.12, 0.95, 11)

  labelPill('STEREO', -15.58, 1.02, 1.65, 12)
  text('OUT', -15.58, 0.52, 12)
  labelPill('RECORD', -11.88, 1.02, 1.75, 12)
  text('IN', -11.88, 0.52, 12)

  /* ---- 2. MIDI OUT (B, A) & MIDI IN (2, 1) ---- */
  ctx.strokeStyle = inkSoft
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.roundRect(toX(-9.75), toY(3.12), toX(-1.6) - toX(-9.75), toY(0.7) - toY(3.12), 10)
  ctx.stroke()
  labelPill('B', -8.7, 3.12, 0.55, 13)
  labelPill('A', -6.7, 3.12, 0.55, 13)
  labelPill('2', -4.65, 3.12, 0.55, 13)
  labelPill('1', -2.65, 3.12, 0.55, 13)
  labelPill('MIDI', -7.7, 0.7, 1.15, 12)
  text('OUT', -7.7, 0.24, 12)
  labelPill('MIDI', -3.65, 0.7, 1.15, 12)
  text('IN', -3.65, 0.24, 12)

  /* ---- 3. SCSI & White Serial Number Label ---- */
  text('SCSI', SCSI_U, 3.25, 14)

  // Authentic white serial number sticker cleanly centered directly below SCSI (C0025-00347)
  const stX = toX(-1.28)
  const stY = toY(1.62)
  const stW = 4.75 * S
  const stH = 1.34 * S
  ctx.fillStyle = '#ece9df'
  ctx.beginPath()
  ctx.roundRect(stX, stY, stW, stH, 5)
  ctx.fill()
  ctx.strokeStyle = 'rgba(0,0,0,0.22)'
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.fillStyle = '#252628'
  ctx.font = '700 22px "SF Mono", Menlo, Consolas, monospace'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('C0025-00347', stX + stW / 2, stY + stH / 2 + 2)

  /* ---- 4. Bottom-Left DIGITAL & ASSIGNABLE MIX OUT (8..1) ---- */
  ctx.strokeStyle = inkSoft
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.roundRect(toX(-18.85), toY(-0.28), toX(-15.5) - toX(-18.85), toY(-3.08) - toY(-0.28), 8)
  ctx.stroke()
  labelPill('DIGITAL', -17.18, -3.08, 1.75, 12)
  text('OUT', -17.9, -0.68, 11)
  text('IN', -16.45, -0.68, 11)

  ctx.beginPath()
  ctx.roundRect(toX(-15.32), toY(-0.28), toX(-0.9) - toX(-15.32), toY(-2.72) - toY(-0.28), 8)
  ctx.stroke()
  labelPill('ASSIGNABLE MIX OUT', -8.1, -2.72, 4.6, 12)
  ASSIGNABLE_U.forEach((u, idx) => {
    text(String(8 - idx), u, -0.65, 13)
  })

  // Japanese caution & Akai company footer line along bottom
  text('AKAI professional M.I.Corp.', -1.2, -3.4, 14, 'center', '700', ink)
  text('CAUTION: DO NOT OPEN CHASSIS — REFER SERVICING TO QUALIFIED PERSONNEL', -10.8, -3.4, 10, 'center', '500', inkSoft)

  /* ---- 5. SMPTE OUT / IN ---- */
  ctx.strokeStyle = inkSoft
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.roundRect(toX(1.6), toY(-0.22), toX(6.2) - toX(1.6), toY(-2.95) - toY(-0.22), 8)
  ctx.stroke()
  labelPill('SMPTE', 3.9, -2.95, 1.55, 12)
  text('OUT', SMPTE_U[0], -0.58, 12)
  text('IN', SMPTE_U[1], -0.58, 12)

  // MODEL NUMBER MPC2000XL white rectangular badge below SMPTE
  ctx.fillStyle = ink
  ctx.fillRect(toX(1.55), toY(-3.2), 4.7 * S, 0.44 * S)
  text('MODEL NUMBER MPC2000XL', 3.9, -3.42, 12, 'center', '800', '#232528')

  /* ---- 6. Center-Right WARNING / AVIS / VORSICHT & Compliance Badges ---- */
  text('WARNING', 4.15, 3.12, 16, 'left', '800')
  text('SHOCK HAZARD-DO NOT OPEN!', 4.15, 2.7, 11, 'left', '600', inkSoft)
  text('AVIS:', 4.15, 2.22, 15, 'left', '800')
  text('RISQUE DE CHOC ELECTRIQUE-NE PAS OUVRIR!', 4.15, 1.82, 10.5, 'left', '600', inkSoft)
  text('VORSICHT:', 4.15, 1.32, 15, 'left', '800')
  text('BERÜHRUNGSGEFAHR-NICHT ÖFFNEN!', 4.15, 0.92, 10.5, 'left', '600', inkSoft)

  // Compliance emblems: (N), CE, CSA box
  ctx.strokeStyle = ink
  ctx.lineWidth = 2.4
  ctx.beginPath()
  ctx.arc(toX(7.1), toY(-0.32), 17, 0, Math.PI * 2)
  ctx.stroke()
  text('N', 7.1, -0.32, 18, 'center', '800')
  text('CE', 8.55, -0.32, 26, 'center', '800')

  ctx.strokeStyle = ink
  ctx.lineWidth = 2.4
  ctx.strokeRect(toX(9.55), toY(0.28), 1.65 * S, 1.9 * S)
  ctx.beginPath()
  ctx.arc(toX(10.38), toY(-0.32), 18, 0, Math.PI * 2)
  ctx.stroke()
  text('SP', 10.38, -0.32, 16, 'center', '800')
  text('NRTL/C', 10.38, -1.08, 10, 'center', '700')
  text('LR55887', 10.38, -1.42, 9.5, 'center', '600')

  text('WARNING', 6.55, -1.35, 13, 'left', '700')
  text('TO REDUCE THE RISK OF FIRE OR ELECTRIC SHOCK,', 6.55, -1.75, 8.8, 'left', '600', inkSoft)
  text('DO NOT EXPOSE THIS PRODUCT TO RAIN OR MOISTURE.', 6.55, -2.08, 8.8, 'left', '600', inkSoft)

  // CAUTION box flanked by two warning triangles
  const drawTri = (u: number, v: number, glyph: string) => {
    const cx = toX(u)
    const cy = toY(v)
    ctx.strokeStyle = ink
    ctx.lineWidth = 2.2
    ctx.beginPath()
    ctx.moveTo(cx, cy - 18)
    ctx.lineTo(cx + 18, cy + 14)
    ctx.lineTo(cx - 18, cy + 14)
    ctx.closePath()
    ctx.stroke()
    text(glyph, u, v - 0.08, 16, 'center', '800')
  }
  drawTri(7.55, -2.85, '⚡')
  ctx.strokeStyle = ink
  ctx.lineWidth = 2
  ctx.strokeRect(toX(8.18), toY(-2.45), 2.35 * S, 0.92 * S)
  ctx.fillStyle = ink
  ctx.fillRect(toX(8.22), toY(-2.49), 2.27 * S, 0.34 * S)
  text('CAUTION', 9.35, -2.66, 12, 'center', '800', '#232528')
  text('RISK OF ELECTRIC SHOCK', 9.35, -3.0, 7.5, 'center', '700', ink)
  text('DO NOT OPEN', 9.35, -3.24, 7.5, 'center', '700', ink)
  drawTri(11.15, -2.85, '!')

  /* ---- 7. Right Side: POWER Switch & AC IN Specs ---- */
  text('POWER', POWER_U, 3.15, 14)
  text('ON', POWER_U - 1.15, 2.75, 11)
  text('OFF', POWER_U + 1.15, 2.75, 11)
  line(POWER_U - 0.55, 2.75, POWER_U - 0.15, 2.75, 2)
  line(POWER_U + 0.15, 2.75, POWER_U + 0.55, 2.75, 2)

  text('AC120V', POWER_U - 0.35, 0.58, 13, 'left', '700')
  text('60Hz ~', POWER_U - 0.35, 0.18, 13, 'left', '700')
  text('23W', POWER_U - 0.35, -0.22, 13, 'left', '700')

  text('MADE IN CHINA', IEC_U, -3.4, 11, 'center', '700', inkSoft)

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 16
  return tex
}

/**
 * Builds Section 2 — 1:1 Akai MPC2000XL Rear Panel mounted onto MainBodyRig.rearGroup.
 * Every jack, DIN port, HD50 SCSI connector, knockout plug, SMPTE jack, power button,
 * IEC power socket, and mounting screw is placed directly from mpc2000xl_back_reference.jpg.
 */
export function buildRearPanel(onTogglePower?: () => void): RearPanelRig {
  const group = new THREE.Group()
  group.name = 'mpc2000xl-rear-panel-details'

  const geometries: THREE.BufferGeometry[] = []
  const materials: THREE.Material[] = []
  const textures: THREE.Texture[] = []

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

  /* ---- 1. Silkscreen Graphic Plate ---- */
  const silkTex = trackTex(createRearPanelSilkscreenTexture())
  const silkPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(REAR_PLATE_W - 0.04, REAR_PLATE_H - 0.04)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: silkTex,
        roughness: 0.56,
        metalness: 0.24,
      }),
    ),
  )
  silkPlane.position.z = 0.014
  silkPlane.receiveShadow = true
  group.add(silkPlane)

  /* ---- Shared Hardware Materials ---- */
  const chromeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd0d4da, metalness: 0.88, roughness: 0.2 }))
  const darkPlasticMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x18191c, roughness: 0.44, metalness: 0.08 }))
  const matteBlackMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x101114, roughness: 0.6, metalness: 0.1 }))
  const boreMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x040405 }))
  const plugMat = trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0xdad9d4, roughness: 0.42, metalness: 0.04, clearcoat: 0.08 }),
  )
  const brassMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc2a868, metalness: 0.85, roughness: 0.28 }))

  // Helper: small recessed silver Phillips mounting screw
  const screwGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.09, 14)).rotateX(Math.PI / 2)
  const screwSlotGeo = trackGeo(new THREE.BoxGeometry(0.2, 0.04, 0.03))
  const addScrew = (u: number, v: number, z = 0.04) => {
    const sg = new THREE.Group()
    sg.position.set(u, v, z)
    sg.add(new THREE.Mesh(screwGeo, chromeMat))
    const h = new THREE.Mesh(screwSlotGeo, matteBlackMat)
    h.position.z = 0.045
    sg.add(h)
    const vv = new THREE.Mesh(screwSlotGeo, matteBlackMat)
    vv.rotation.z = Math.PI / 2
    vv.position.z = 0.045
    sg.add(vv)
    group.add(sg)
  }

  /* ---- 2. Top-Left 5x Black-Collar 1/4" Audio Jacks (PHONES, STEREO OUT R/L, RECORD IN R/L) ---- */
  const blackNutGeo = trackGeo(new THREE.CylinderGeometry(0.56, 0.6, 0.16, 24)).rotateX(Math.PI / 2)
  const innerSleeveGeo = trackGeo(new THREE.CylinderGeometry(0.42, 0.42, 0.24, 24)).rotateX(Math.PI / 2)
  const jackBoreGeo = trackGeo(new THREE.CircleGeometry(0.32, 20))

  for (const u of TOP_JACKS_U) {
    const jg = new THREE.Group()
    jg.position.set(u, TOP_JACK_V, 0.02)
    const nut = new THREE.Mesh(blackNutGeo, darkPlasticMat)
    nut.position.z = 0.08
    nut.castShadow = true
    jg.add(nut)
    const sleeve = new THREE.Mesh(innerSleeveGeo, chromeMat)
    sleeve.position.z = 0.12
    jg.add(sleeve)
    const bore = new THREE.Mesh(jackBoreGeo, boreMat)
    bore.position.z = 0.245
    jg.add(bore)
    group.add(jg)
  }
  addScrew(-18.35, 1.02)
  addScrew(-10.95, 1.02)

  /* ---- 3. 4x 5-Pin DIN MIDI Ports (MIDI OUT B/A, MIDI IN 2/1) ---- */
  const dinOuterGeo = trackGeo(new THREE.CylinderGeometry(0.76, 0.78, 0.14, 28)).rotateX(Math.PI / 2)
  const dinShieldGeo = trackGeo(new THREE.RingGeometry(0.54, 0.68, 28))
  const dinCavityGeo = trackGeo(new THREE.CircleGeometry(0.54, 24))
  const dinPinGeo = trackGeo(new THREE.CircleGeometry(0.075, 10))

  for (const u of MIDI_U) {
    const mg = new THREE.Group()
    mg.position.set(u, MIDI_V, 0.02)
    const outer = new THREE.Mesh(dinOuterGeo, darkPlasticMat)
    outer.position.z = 0.06
    mg.add(outer)
    const shield = new THREE.Mesh(dinShieldGeo, chromeMat)
    shield.position.z = 0.132
    mg.add(shield)
    const cavity = new THREE.Mesh(dinCavityGeo, boreMat)
    cavity.position.z = 0.131
    mg.add(cavity)
    // Standard 5-pin 180° DIN arc (lower half arc)
    for (let p = 0; p < 5; p++) {
      const a = Math.PI + Math.PI * (0.12 + (p / 4) * 0.76)
      const pin = new THREE.Mesh(dinPinGeo, chromeMat)
      pin.position.set(Math.cos(a) * 0.34, Math.sin(a) * 0.34 + 0.04, 0.136)
      mg.add(pin)
    }
    group.add(mg)
    addScrew(u, 0.56)
  }

  /* ---- 4. High-Density 50-Pin Mini-Centronics SCSI Port ---- */
  const scsiGroup = new THREE.Group()
  scsiGroup.position.set(SCSI_U, SCSI_V, 0.02)
  const scsiFlange = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(4.5, 0.96, 0.18, 2, 0.08)), chromeMat)
  scsiFlange.position.z = 0.09
  scsiFlange.castShadow = true
  scsiGroup.add(scsiFlange)
  const scsiShell = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(3.45, 0.72, 0.32, 2, 0.08)), chromeMat)
  scsiShell.position.z = 0.2
  scsiGroup.add(scsiShell)
  const scsiSlot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.12, 0.44, 0.1)), boreMat)
  scsiSlot.position.z = 0.34
  scsiGroup.add(scsiSlot)
  const scsiBlade = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.86, 0.12, 0.14)), plugMat)
  scsiBlade.position.z = 0.33
  scsiGroup.add(scsiBlade)
  // Left & right spring bail clips
  for (const s of [-1, 1]) {
    const clip = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.24, 0.56, 0.28, 2, 0.04)), chromeMat)
    clip.position.set(s * 1.98, 0, 0.18)
    scsiGroup.add(clip)
  }
  group.add(scsiGroup)

  /* ---- 5. Bottom-Left Knockout Plugs: DIGITAL (2) + ASSIGNABLE MIX OUT (8..1) ---- */
  const plugGeo = trackGeo(new THREE.CylinderGeometry(0.56, 0.58, 0.12, 24)).rotateX(Math.PI / 2)
  for (const u of [...DIGITAL_U, ...ASSIGNABLE_U]) {
    const plug = new THREE.Mesh(plugGeo, plugMat)
    plug.position.set(u, BOT_ROW_V, 0.05)
    plug.castShadow = true
    plug.receiveShadow = true
    group.add(plug)
  }
  addScrew(-18.5, -1.62)
  addScrew(-0.25, -1.62)

  /* ---- 6. Bottom-Center SMPTE OUT / IN Chrome Hex-Nut 1/4" Jacks ---- */
  const smpteWasherGeo = trackGeo(new THREE.CylinderGeometry(0.84, 0.86, 0.1, 28)).rotateX(Math.PI / 2)
  const smpteHexGeo = trackGeo(new THREE.CylinderGeometry(0.64, 0.64, 0.18, 6)).rotateX(Math.PI / 2)
  const smpteRingGeo = trackGeo(new THREE.CylinderGeometry(0.44, 0.44, 0.26, 24)).rotateX(Math.PI / 2)

  for (const u of SMPTE_U) {
    const sg = new THREE.Group()
    sg.position.set(u, BOT_ROW_V, 0.02)
    const washer = new THREE.Mesh(smpteWasherGeo, plugMat)
    washer.position.z = 0.05
    sg.add(washer)
    const hex = new THREE.Mesh(smpteHexGeo, chromeMat)
    hex.position.z = 0.12
    hex.castShadow = true
    sg.add(hex)
    const sleeve = new THREE.Mesh(smpteRingGeo, chromeMat)
    sleeve.position.z = 0.16
    sg.add(sleeve)
    const bore = new THREE.Mesh(jackBoreGeo, boreMat)
    bore.position.z = 0.295
    sg.add(bore)
    group.add(sg)
  }

  /* ---- 7. Right Top: Round Black POWER Push-Button Switch ---- */
  const pwrGroup = new THREE.Group()
  pwrGroup.position.set(POWER_U, POWER_V, 0.02)
  const pwrBezel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.62, 0.66, 0.14, 24)).rotateX(Math.PI / 2), matteBlackMat)
  pwrBezel.position.z = 0.06
  pwrGroup.add(pwrBezel)
  const pwrBtn = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.46, 0.48, 0.42, 24)).rotateX(Math.PI / 2), darkPlasticMat)
  pwrBtn.position.z = 0.16
  pwrBtn.castShadow = true
  pwrGroup.add(pwrBtn)
  if (onTogglePower) {
    tagControl(pwrGroup, {
      kind: 'button',
      keyId: 'rear-power',
      label: 'POWER Switch',
      onDown: onTogglePower,
    })
  }
  group.add(pwrGroup)
  addScrew(POWER_U - 2.35, POWER_V)
  addScrew(POWER_U + 2.35, POWER_V)

  /* ---- 8. Right Bottom: Recessed 3-Prong IEC AC IN Socket ---- */
  const iecGroup = new THREE.Group()
  iecGroup.position.set(IEC_U, IEC_V, 0.02)
  const iecFlange = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(4.4, 2.05, 0.16, 2, 0.14)), darkPlasticMat)
  iecFlange.position.z = 0.06
  iecGroup.add(iecFlange)
  const iecCavity = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(2.65, 1.65, 0.12, 2, 0.1)), boreMat)
  iecCavity.position.z = 0.12
  iecGroup.add(iecCavity)
  // 3 metallic IEC prongs (top center ground + lower left/right live/neutral)
  const prongGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.44, 0.24))
  for (const [px, py] of [[0, 0.34], [-0.62, -0.22], [0.62, -0.22]]) {
    const prong = new THREE.Mesh(prongGeo, brassMat)
    prong.position.set(px, py, 0.14)
    iecGroup.add(prong)
  }
  group.add(iecGroup)
  addScrew(IEC_U - 1.85, IEC_V)
  addScrew(IEC_U + 1.85, IEC_V)

  const setPoweredOn = (on: boolean) => {
    // Latching push switch: pressed inward when ON, popped outward when OFF
    pwrBtn.position.z = on ? 0.14 : 0.28
  }

  const dispose = () => {
    geometries.forEach((g) => g.dispose())
    materials.forEach((m) => m.dispose())
    textures.forEach((t) => t.dispose())
  }

  return { group, setPoweredOn, dispose }
}
