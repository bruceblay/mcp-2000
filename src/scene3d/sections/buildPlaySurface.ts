import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { bankIds, type WorkView } from '../../types'
import { DECK_D_MM, DECK_W_MM, UNIT, deckX, deckZ } from '../chassisSpec'
import { createKnurlBumpTexture, createPowderCoatMaps, createRubberPadMaps } from '../materials'
import {
  AFTER_KEY,
  BANK_KEYS,
  CURSOR_CENTER,
  DATA_WHEEL,
  F_KEYS,
  KNOBS,
  LCD_POD,
  LOCATE_KEYS,
  NUMPAD_KEYS,
  PAD_SIZE,
  PAD_SLOTS,
  SCREEN_UTILITY_KEYS,
  SEQ_EDIT_KEYS,
  SLIDER_ZONE,
  TOP_RIGHT_MODES,
  TRANSPORT_KEYS,
  type KeyDef,
} from '../playSurfaceLayout'
import {
  createLcdInnerBezelTexture,
  createMpc2000xlPlateTexture,
  createMpcLcdUpdater,
  getPlaySurfacePalette,
} from '../playSurfaceTextures'
import {
  createRoundedTopPlane,
  tagControl,
  type Mpc3DCallbacks,
  type Mpc3DState,
  type MpcLcdPage,
  type MpcTheme,
} from '../types'

export interface PlaySurfaceRig {
  group: THREE.Group
  update: (state: Mpc3DState, dt: number, now: number) => void
  setPressed: (keyId: string, down: boolean) => void
  setPadPressed: (padId: string, down: boolean) => void
  applyTheme: (theme: MpcTheme) => void
  dispose: () => void
}

function workViewToLcdPage(view: WorkView | null): MpcLcdPage {
  if (view === 'sequence') return 'sequence'
  if (view === 'mixer') return 'mixer'
  if (view === 'effects') return 'effects'
  return 'sample'
}

function createArrowCapTexture(arrow: string, fg: string): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 128
  const ctx = c.getContext('2d')!
  ctx.clearRect(0, 0, 128, 128)
  ctx.strokeStyle = fg
  ctx.lineWidth = 9
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  if (arrow === 'up') {
    ctx.moveTo(40, 76); ctx.lineTo(64, 52); ctx.lineTo(88, 76)
  } else if (arrow === 'down') {
    ctx.moveTo(40, 52); ctx.lineTo(64, 76); ctx.lineTo(88, 52)
  } else if (arrow === 'left') {
    ctx.moveTo(76, 40); ctx.lineTo(52, 64); ctx.lineTo(76, 88)
  } else {
    ctx.moveTo(52, 40); ctx.lineTo(76, 64); ctx.lineTo(52, 88)
  }
  ctx.stroke()
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/**
 * Builds Sections 3-6 — Complete 1:1 Akai MPC2000XL Play Surface mounted onto MainBodyRig.panelGroup:
 *  - 6x Retina faceplate silkscreen (0.00 mm aligned)
 *  - Hinged matte-black tilting LCD pod with live interactive 248x60 backlit LCD + F1-F6 keys
 *  - Top-right grey control block: FULL LEVEL, 16 LEVELS, NEXT SEQ, TRACK MUTE, coral-red REC GAIN
 *    & cream MAIN VOLUME knobs, and individual PAD BANK A-D buttons with LEDs
 *  - 16 thick taupe-grey rubber drum pads (PAD 1-16) with live hit depression & feedback
 *  - Cobalt-blue 0-9 numeric keypad, cream SHIFT/ENTER/MAIN SCREEN, bright orange OPEN WINDOW,
 *    chunky matte-black DATA wheel, and sculpted 4-quadrant white CURSOR cluster
 *  - Upright white/blue-stripe NOTE VARIATION slider, AFTER, TAP TEMPO, UNDO SEQ, ERASE,
 *    5 LOCATE keys, and 5 large transport keys (red REC & OVER DUB, cream STOP/PLAY/PLAY START)
 */
export function buildPlaySurface(
  initialTheme: MpcTheme,
  getState: () => Mpc3DState,
  getCallbacks: () => Mpc3DCallbacks,
): PlaySurfaceRig {
  const group = new THREE.Group()
  group.name = 'mpc2000xl-play-surface-controls'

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
  let lcdPage: MpcLcdPage = workViewToLcdPage(getState().workView)
  let lastSyncedWorkView = getState().workView
  let wheelAngle = 0
  let wheelTargetAngle = 0
  let lcdTilted = false
  let lcdTiltAngle = 0

  const pal = getPlaySurfacePalette(initialTheme)
  const powderMaps = createPowderCoatMaps(7.5, 6.0)
  const rubberMaps = createRubberPadMaps()
  const knurlTex = trackTex(createKnurlBumpTexture(52))
  disposables.push(powderMaps, rubberMaps)

  /* ---------------- 1. 6x Retina Silkscreened Top Faceplate ---------------- */
  const plateTexBeige = trackTex(createMpc2000xlPlateTexture('beige'))
  const plateTexBlue = trackTex(createMpc2000xlPlateTexture('blue'))
  const plateMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: initialTheme === 'blue' ? plateTexBlue : plateTexBeige,
      metalness: 0.12,
      roughness: 0.56,
      normalMap: powderMaps.normalMap,
      normalScale: new THREE.Vector2(0.14, 0.14),
      roughnessMap: powderMaps.roughnessMap,
      clearcoat: 0.04,
      clearcoatRoughness: 0.72,
    }),
  )
  const plateMesh = new THREE.Mesh(
    trackGeo(
      createRoundedTopPlane(
        DECK_W_MM * UNIT - 0.36,
        DECK_D_MM * UNIT - 0.2,
        0.16,
        6,
        DECK_W_MM * UNIT,
        DECK_D_MM * UNIT,
      ),
    ),
    plateMat,
  )
  plateMesh.position.y = 0.018
  plateMesh.receiveShadow = true
  group.add(plateMesh)

  /* ---------------- 2. Hinged Matte-Black Tilting LCD Pod (Top-Left) ---------------- */
  const lcdUpdater = createMpcLcdUpdater()
  disposables.push(lcdUpdater)

  // Pivot group anchored at the FRONT (bottom) hinge edge of the LCD pod (real MPC2000XL pulls rear edge UP toward user!)
  const podW = LCD_POD.w * UNIT // 17.3
  const podD = LCD_POD.h * UNIT // 6.6
  const podH = 0.88 // proud ~8.8 mm above top deck matching front/side/back photos!
  const hingePivot = new THREE.Group()
  hingePivot.position.set(deckX(LCD_POD.cx), 0.04, deckZ(LCD_POD.y1))
  group.add(hingePivot)

  const lcdBodyMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x222327,
      roughness: 0.44,
      metalness: 0.08,
      clearcoat: 0.12,
      clearcoatRoughness: 0.5,
    }),
  )

  // Main black tilting pod housing (offset -podD/2 backward from front hinge)
  const podMesh = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(podW, podH, podD, 3, 0.14)),
    lcdBodyMat,
  )
  podMesh.position.set(0, podH / 2, -podD / 2)
  podMesh.castShadow = true
  podMesh.receiveShadow = true
  tagControl(podMesh, {
    kind: 'button',
    keyId: 'lcd-tilt',
    label: 'Tilt LCD Screen',
    onDown() {
      lcdTilted = !lcdTilted
    },
  })
  hingePivot.add(podMesh)

  // Subtle rear lip ridge along back edge of pod (visible in mpc2000xl_back_reference.jpg)
  const rearHingeBar = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(podW - 0.6, 0.36, 0.72, 2, 0.08)),
    lcdBodyMat,
  )
  rearHingeBar.position.set(0, podH - 0.12, -podD + 0.36)
  hingePivot.add(rearHingeBar)

  // Inner dark navy-slate screen surround plate
  const innerBezelTex = trackTex(createLcdInnerBezelTexture())
  const innerBezelMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(LCD_POD.bezelW * UNIT, LCD_POD.bezelH * UNIT)).rotateX(-Math.PI / 2),
    trackMat(new THREE.MeshStandardMaterial({ map: innerBezelTex, roughness: 0.42, metalness: 0.06 })),
  )
  innerBezelMesh.position.set(0, podH + 0.008, -podD / 2)
  hingePivot.add(innerBezelMesh)

  // Live backlit 248x60 LCD screen plane
  const sw = LCD_POD.screenW * UNIT
  const sd = LCD_POD.screenH * UNIT
  const lcdScreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: lcdUpdater.texture,
      emissiveMap: lcdUpdater.texture,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.32,
      roughness: 0.4,
      metalness: 0.02,
    }),
  )
  const lcdScreenMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(sw, sd)).rotateX(-Math.PI / 2),
    lcdScreenMat,
  )
  lcdScreenMesh.position.set(0, podH + 0.014, -podD / 2 - 0.04)
  tagControl(lcdScreenMesh, {
    kind: 'lcd',
    label: 'MPC2000XL 248×60 LCD (click tabs/steps, scroll BPM)',
    onClickUv(u, v) {
      const st = getState()
      const cb = getCallbacks()
      if (v < 0.18) {
        const idx = Math.min(5, Math.max(0, Math.floor(u * 6)))
        handleFKey(idx)
        return
      }
      if (lcdPage === 'sequence') {
        const labelFrac = 144 / 744
        if (u > labelFrac && v > 0.18 && v < 0.8) {
          const steps = Math.min(16, st.currentSequenceLength)
          const stepIdx = Math.min(steps - 1, Math.max(0, Math.floor(((u - labelFrac) / (1 - labelFrac - 16 / 744)) * steps)))
          const selIdx = Math.max(0, st.pads.findIndex((p) => p.id === st.selectedPad.id))
          const startTrack = Math.min(Math.max(0, selIdx - 1), Math.max(0, st.pads.length - 4))
          const rowIdx = Math.min(3, Math.max(0, Math.floor((0.78 - v) / 0.15)))
          const targetPad = st.pads[startTrack + rowIdx]
          if (targetPad) cb.onToggleStep(targetPad.id, stepIdx)
        }
      } else if (lcdPage === 'sample') {
        cb.onTriggerPad(st.selectedPad.id)
        window.setTimeout(() => cb.onReleasePad(st.selectedPad.id), 140)
      }
    },
    onWheel(deltaY) {
      const st = getState()
      getCallbacks().onChangeTempo(Math.max(40, Math.min(220, st.sequenceTempo + (deltaY > 0 ? -1 : 1))))
    },
  })
  hingePivot.add(lcdScreenMesh)

  // Protective satin glass pane over inner LCD bezel
  const lcdGlass = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(LCD_POD.bezelW * UNIT, LCD_POD.bezelH * UNIT)).rotateX(-Math.PI / 2),
    trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.09,
        roughness: 0.1,
        metalness: 0.04,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
        depthWrite: false,
      }),
    ),
  )
  lcdGlass.position.set(0, podH + 0.036, -podD / 2)
  lcdGlass.raycast = () => {}
  hingePivot.add(lcdGlass)

  /* ---------------- 3. 16 Thick Taupe-Grey Rubber Pads (Right DRUMS Block) ---------------- */
  interface PadEntry {
    mesh: THREE.Mesh
    mat: THREE.MeshPhysicalMaterial
    baseY: number
    pointerDown: boolean
    pressAmount: number
  }
  const padEntries = new Map<string, PadEntry>()
  const padW = PAD_SIZE * UNIT
  const padH = 0.4 // 4.0 mm thick authentic rubber pad
  const padGeo = trackGeo(new RoundedBoxGeometry(padW, padH, padW, 3, 0.09))

  for (const slot of PAD_SLOTS) {
    const padMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: pal.padHex,
        roughness: 0.82,
        metalness: 0.02,
        normalMap: rubberMaps.normalMap,
        normalScale: new THREE.Vector2(0.18, 0.18),
        emissive: new THREE.Color(0x000000),
        emissiveIntensity: 0,
      }),
    )
    const mesh = new THREE.Mesh(padGeo, padMat)
    const baseY = padH / 2 + 0.02
    mesh.position.set(deckX(slot.x), baseY, deckZ(slot.y))
    mesh.castShadow = true
    mesh.receiveShadow = true
    tagControl(mesh, {
      kind: 'pad',
      padId: slot.padId,
      padIndex: slot.padIndex,
      label: `PAD ${String(slot.padNumber).padStart(2, '0')}`,
      onDown(velocity) {
        if (!getState().isPoweredOn) return
        getCallbacks().onTriggerPad(slot.padId, { velocity, padIndex: slot.padIndex })
      },
      onUp() {
        getCallbacks().onReleasePad(slot.padId, { padIndex: slot.padIndex })
      },
    })
    group.add(mesh)
    padEntries.set(slot.padId, { mesh, mat: padMat, baseY, pointerDown: false, pressAmount: 0 })
  }

  /* ---------------- 4. Tactile Hardware Buttons & Emissive LEDs ---------------- */
  interface ButtonEntry {
    mesh: THREE.Mesh
    baseY: number
    pressed: boolean
    pressAmount: number
  }
  const buttonEntries = new Map<string, ButtonEntry>()
  const ledMaterials = new Map<string, THREE.MeshStandardMaterial>()

  const darkCollarMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x262628, roughness: 0.65, metalness: 0.1 }))
  const ledBezelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x222224, roughness: 0.5 }))
  const ledGeo = trackGeo(new THREE.CylinderGeometry(0.15, 0.17, 0.09, 14))
  const ledBezelGeo = trackGeo(new THREE.RingGeometry(0.15, 0.23, 16)).rotateX(-Math.PI / 2)

  const keyMats: Record<KeyDef['style'], THREE.MeshPhysicalMaterial> = {
    cream: trackMat(new THREE.MeshPhysicalMaterial({ color: pal.creamBtnHex, roughness: 0.44, metalness: 0.03, clearcoat: 0.1 })),
    fkey: trackMat(new THREE.MeshPhysicalMaterial({ color: pal.creamBtnHex, roughness: 0.44, metalness: 0.03, clearcoat: 0.1 })),
    blue: trackMat(new THREE.MeshPhysicalMaterial({ color: pal.blueBtnHex, roughness: 0.4, metalness: 0.04, clearcoat: 0.16 })),
    orange: trackMat(new THREE.MeshPhysicalMaterial({ color: pal.orangeBtnHex, roughness: 0.38, metalness: 0.04, clearcoat: 0.18 })),
    red: trackMat(new THREE.MeshPhysicalMaterial({ color: pal.redBtnHex, roughness: 0.38, metalness: 0.04, clearcoat: 0.18 })),
  }

  const addKey = (
    def: KeyDef,
    onDown: () => void,
    options?: { height?: number; ledColor?: number; onUp?: () => void },
  ) => {
    const kw = def.w * UNIT
    const kd = def.h * UNIT
    const kh = options?.height ?? (def.style === 'fkey' ? 0.24 : def.h >= 11 ? 0.44 : 0.3)

    // Subtle recessed dark bezel shadow around key
    const collar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(kw + 0.12, 0.05, kd + 0.12)), darkCollarMat)
    collar.position.set(deckX(def.x), 0.025, deckZ(def.y))
    group.add(collar)

    const mesh = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(kw, kh, kd, 2, Math.min(0.055, kh * 0.22))),
      keyMats[def.style],
    )
    const baseY = kh / 2 + 0.03
    mesh.position.set(deckX(def.x), baseY, deckZ(def.y))
    mesh.castShadow = true
    mesh.receiveShadow = true
    tagControl(mesh, {
      kind: 'button',
      keyId: def.id,
      label: def.subLabel ? `${def.label} (${def.subLabel})` : def.label,
      onDown: () => {
        if (!getState().isPoweredOn) return
        onDown()
      },
      ...(options?.onUp ? { onUp: options.onUp } : {}),
    })
    group.add(mesh)
    buttonEntries.set(def.id, { mesh, baseY, pressed: false, pressAmount: 0 })

    if (def.ledX !== undefined && def.ledY !== undefined) {
      const ledBezel = new THREE.Mesh(ledBezelGeo, ledBezelMat)
      ledBezel.position.set(deckX(def.ledX), 0.024, deckZ(def.ledY))
      group.add(ledBezel)

      const ledMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x3a1818,
          emissive: new THREE.Color(options?.ledColor ?? 0xff281e),
          emissiveIntensity: 0.04,
          roughness: 0.26,
        }),
      )
      const led = new THREE.Mesh(ledGeo, ledMat)
      led.position.set(deckX(def.ledX), 0.06, deckZ(def.ledY))
      group.add(led)
      ledMaterials.set(def.id, ledMat)
    }
  }

  // F1-F6 Soft Key handler
  const handleFKey = (idx: number) => {
    const st = getState()
    const cb = getCallbacks()
    if (idx === 0) {
      lcdPage = 'sample'
      cb.onSetWorkView('editor')
    } else if (idx === 1) {
      lcdPage = 'sequence'
      cb.onSetWorkView('sequence')
    } else if (idx === 2) {
      lcdPage = 'mixer'
      cb.onSetWorkView('mixer')
    } else if (idx === 3) {
      lcdPage = 'effects'
      cb.onSetWorkView('effects')
    } else if (idx === 4) {
      if (lcdPage === 'sample') cb.onCyclePlaybackMode(st.selectedPad.id)
      else if (lcdPage === 'sequence') {
        if (st.canUndoSequence) cb.onUndoSequence()
        else cb.onClearSequence()
      } else if (lcdPage === 'mixer') cb.onToggleBankMute(st.currentBankId)
      else cb.onToggleBankEffect(st.currentBankId)
    } else if (idx === 5) {
      if (lcdPage === 'sequence') cb.onTogglePlay()
      else if (lcdPage === 'mixer') cb.onToggleMetronome()
      else cb.onTogglePadReverse(st.selectedPad.id)
    }
  }

  F_KEYS.forEach((fk, idx) => addKey(fk, () => handleFKey(idx)))

  // Top-right 2x2 Mode Keys: real FULL LEVEL, real 16 LEVELS, real NEXT SEQ, TRACK MUTE
  addKey(TOP_RIGHT_MODES[0], () => getCallbacks().onToggleFullLevel())
  addKey(TOP_RIGHT_MODES[1], () => getCallbacks().onToggle16Levels())
  addKey(TOP_RIGHT_MODES[2], () => {
    const st = getState()
    lcdPage = 'sequence'
    getCallbacks().onSetWorkView('sequence')
    getCallbacks().onNextSequence(st.isShiftHeld)
  })
  addKey(TOP_RIGHT_MODES[3], () => getCallbacks().onToggleBankMute(getState().currentBankId))

  // Top-right PAD BANK A / B / C / D
  for (const bk of BANK_KEYS) {
    addKey(bk, () => getCallbacks().onSwitchBank(bk.bankId))
  }

  // Cobalt-blue Numeric / Mode Keypad + SHIFT + ENTER
  for (const nk of NUMPAD_KEYS) {
    if (nk.id === 'shift') {
      addKey(
        nk,
        () => getCallbacks().onSetShiftHeld(!getState().isShiftHeld),
      )
      continue
    }
    addKey(nk, () => {
      const cb = getCallbacks()
      const st = getState()
      if (nk.id === 'enter') {
        if (lcdPage === 'sequence') {
          cb.onToggleStep(st.selectedPad.id, st.locateStep % Math.max(1, st.currentSequenceLength))
        } else if (lcdPage === 'effects') {
          cb.onToggleBankEffect(st.currentBankId)
        } else if (lcdPage === 'mixer') {
          cb.onToggleBankMute(st.currentBankId)
        } else {
          cb.onTriggerPad(st.selectedPad.id)
          window.setTimeout(() => cb.onReleasePad(st.selectedPad.id), 140)
        }
      } else if (nk.id === 'num-3') {
        cb.onExportKit()
      } else if (nk.id === 'num-4' || nk.id === 'num-5') {
        lcdPage = 'sample'
        cb.onSetWorkView('editor')
      } else if (nk.id === 'num-1') {
        lcdPage = 'sequence'
        cb.onSetWorkView('sequence')
      } else if (nk.id === 'num-7') {
        lcdPage = 'mixer'
        cb.onSetWorkView('mixer')
      } else if (nk.id === 'num-8') {
        lcdPage = 'effects'
        cb.onSetWorkView('effects')
      } else if (nk.id === 'num-6') {
        cb.onCyclePlaybackMode(st.selectedPad.id)
      } else if (nk.id === 'num-9') {
        cb.onToggleMetronome()
      }
    })
  }

  // MAIN SCREEN (returns to MAIN SEQ like a real MPC2000XL) & Orange OPEN WINDOW
  addKey(SCREEN_UTILITY_KEYS[0], () => {
    lcdPage = 'sequence'
    getCallbacks().onSetWorkView('sequence')
  })
  addKey(SCREEN_UTILITY_KEYS[1], () => {
    const order: MpcLcdPage[] = ['sequence', 'sample', 'mixer', 'effects']
    const next = order[(order.indexOf(lcdPage) + 1) % order.length]
    lcdPage = next
    getCallbacks().onSetWorkView(next === 'sample' ? 'editor' : next)
  })

  // AFTER (cycles NOTE VARIATION fader assignment), TAP TEMPO / NOTE REPEAT, UNDO SEQ, ERASE
  addKey(AFTER_KEY, () => getCallbacks().onCycleSliderAssign())
  addKey(
    SEQ_EDIT_KEYS[0],
    () => {
      if (getState().isShiftHeld) getCallbacks().onCycleNoteRepeatRate()
      else getCallbacks().onTapTempoDown()
    },
    {
      height: 0.42,
      onUp: () => getCallbacks().onTapTempoUp(),
    },
  )
  addKey(SEQ_EDIT_KEYS[1], () => getCallbacks().onUndoSequence())
  addKey(SEQ_EDIT_KEYS[2], () => {
    const st = getState()
    const cb = getCallbacks()
    if (st.isShiftHeld || st.isEraseArmed) {
      cb.onClearSequence()
    } else {
      cb.onToggleEraseArmed()
    }
  })

  // 5 LOCATE Keys (< STEP >, GO TO, << START, >> END)
  for (const lk of LOCATE_KEYS) {
    addKey(lk, () => {
      const st = getState()
      const cb = getCallbacks()
      if (lk.id === 'loc-step-back') {
        if (lcdPage === 'sample') {
          const idx = Math.max(0, st.pads.findIndex((p) => p.id === st.selectedPad.id))
          cb.onSelectPad(st.pads[(idx + st.pads.length - 1) % st.pads.length].id)
        } else {
          cb.onStepLocate(-1)
        }
      } else if (lk.id === 'loc-step-fwd') {
        if (lcdPage === 'sample') {
          const idx = Math.max(0, st.pads.findIndex((p) => p.id === st.selectedPad.id))
          cb.onSelectPad(st.pads[(idx + 1) % st.pads.length].id)
        } else {
          cb.onStepLocate(1)
        }
      } else if (lk.id === 'loc-goto') {
        lcdPage = 'sequence'
        cb.onSetWorkView('sequence')
        cb.onLocateStart()
      } else if (lk.id === 'loc-bar-back') {
        cb.onLocateStart()
      } else if (lk.id === 'loc-bar-fwd') {
        cb.onCycleSequenceLength()
      }
    })
  }

  // 5 Transport Keys (red REC & OVER DUB, cream STOP, PLAY, PLAY START)
  for (const tk of TRANSPORT_KEYS) {
    addKey(
      tk,
      () => {
        const cb = getCallbacks()
        if (tk.id === 'rec') cb.onToggleRecordArm()
        else if (tk.id === 'overdub') cb.onTogglePerformanceRecording()
        else if (tk.id === 'stop') cb.onStop()
        else if (tk.id === 'play') cb.onTogglePlay()
        else if (tk.id === 'play-start') cb.onPlayStart()
      },
      { height: 0.45, ledColor: tk.id === 'play' ? 0x2de84e : 0xff281e },
    )
  }

  /* ---------------- 5. Sculpted 4-Quadrant White CURSOR Cluster ---------------- */
  // Matches mpc2000xl_top_reference.jpg & mpc2000xl_side_reference.jpg:
  // Curved-inner Left & Right vertical keys flanking sculpted Top & Bottom wedges!
  const cursorGroup = new THREE.Group()
  cursorGroup.position.set(deckX(CURSOR_CENTER.x), 0.03, deckZ(CURSOR_CENTER.y))
  group.add(cursorGroup)

  const curH = 0.36
  const curExtrudeOpts: THREE.ExtrudeGeometryOptions = {
    depth: curH,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2,
  }
  const makeCursorGeo = (pts: [number, number][]) => {
    const sh = new THREE.Shape()
    sh.moveTo(pts[0][0], pts[0][1])
    for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1])
    sh.closePath()
    const g = new THREE.ExtrudeGeometry(sh, curExtrudeOpts)
    g.rotateX(-Math.PI / 2)
    return trackGeo(g)
  }

  const cw = CURSOR_CENTER.w * UNIT * 0.5 // 1.675
  const ch = CURSOR_CENTER.h * UNIT * 0.5 // 1.225
  const gap = 0.12

  const cursorSpecs: {
    id: string
    label: string
    arrow: 'up' | 'down' | 'left' | 'right'
    pts: [number, number][]
    iconPos: [number, number]
    onDown: () => void
  }[] = [
    {
      id: 'cur-left',
      label: 'CURSOR Left (Prev Pad)',
      arrow: 'left',
      pts: [
        [-cw + 0.04, -ch + 0.04], [-0.74, -ch + 0.04], [-0.94, -0.34], [-0.94, 0.34], [-0.74, ch - 0.04], [-cw + 0.04, ch - 0.04],
      ],
      iconPos: [-1.26, 0],
      onDown() {
        const st = getState()
        const idx = Math.max(0, st.pads.findIndex((p) => p.id === st.selectedPad.id))
        getCallbacks().onSelectPad(st.pads[(idx + st.pads.length - 1) % st.pads.length].id)
      },
    },
    {
      id: 'cur-right',
      label: 'CURSOR Right (Next Pad)',
      arrow: 'right',
      pts: [
        [0.74, -ch + 0.04], [cw - 0.04, -ch + 0.04], [cw - 0.04, ch - 0.04], [0.74, ch - 0.04], [0.94, 0.34], [0.94, -0.34],
      ],
      iconPos: [1.26, 0],
      onDown() {
        const st = getState()
        const idx = Math.max(0, st.pads.findIndex((p) => p.id === st.selectedPad.id))
        getCallbacks().onSelectPad(st.pads[(idx + 1) % st.pads.length].id)
      },
    },
    {
      id: 'cur-up',
      label: 'CURSOR Up (+1 BPM)',
      arrow: 'up',
      pts: [
        [-0.72, gap], [0.72, gap], [0.56, ch - 0.04], [-0.56, ch - 0.04],
      ],
      iconPos: [0, -0.66],
      onDown() {
        getCallbacks().onChangeTempo(Math.min(220, getState().sequenceTempo + 1))
      },
    },
    {
      id: 'cur-down',
      label: 'CURSOR Down (-1 BPM)',
      arrow: 'down',
      pts: [
        [-0.56, -ch + 0.04], [0.56, -ch + 0.04], [0.72, -gap], [-0.72, -gap],
      ],
      iconPos: [0, 0.66],
      onDown() {
        getCallbacks().onChangeTempo(Math.max(40, getState().sequenceTempo - 1))
      },
    },
  ]

  for (const cs of cursorSpecs) {
    const mesh = new THREE.Mesh(makeCursorGeo(cs.pts), keyMats.cream)
    mesh.position.y = 0.04
    mesh.castShadow = true
    mesh.receiveShadow = true

    const arrowTex = trackTex(createArrowCapTexture(cs.arrow, '#3f3d39'))
    const arrowPlane = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(0.56, 0.56)).rotateX(-Math.PI / 2),
      trackMat(new THREE.MeshBasicMaterial({ map: arrowTex, transparent: true, depthWrite: false })),
    )
    arrowPlane.position.set(cs.iconPos[0], curH + 0.046, cs.iconPos[1])
    mesh.add(arrowPlane)

    tagControl(mesh, { kind: 'button', keyId: cs.id, label: cs.label, onDown: cs.onDown })
    cursorGroup.add(mesh)
    buttonEntries.set(cs.id, { mesh, baseY: 0.04, pressed: false, pressAmount: 0 })
  }

  /* ---------------- 6. Authentic Akai REC GAIN & MAIN VOLUME Knobs ---------------- */
  // Rebuilt 1:1 from ref_knobs_top/front/right.png:
  //  - Wide cream/beige base skirt disc sitting inside the dark circular deck cutout
  //  - Tall narrow tapered medium-warm-grey fluted shaft (peeks over rear in back view)
  //  - Flat coral-salmon (REC GAIN) or cream-white (MAIN VOLUME) top cap
  //  - Signature full-height continuous cream pointer rib slicing from top cap center,
  //    running straight down the front barrel, and flaring cleanly across the cream skirt!
  const knobBarrelMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xa19d94,
      roughness: 0.48,
      metalness: 0.05,
      bumpMap: knurlTex,
      bumpScale: 0.045,
    }),
  )
  const knobSkirtMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xdfdbd0,
      roughness: 0.42,
      metalness: 0.03,
      clearcoat: 0.1,
    }),
  )
  const redCapMat = trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0xf07867, roughness: 0.38, metalness: 0.03, clearcoat: 0.14 }),
  )
  const creamCapMat = trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0xebe7dc, roughness: 0.4, metalness: 0.03, clearcoat: 0.12 }),
  )
  const pointerRibMat = trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0xe2dfd4, roughness: 0.42, metalness: 0.03, clearcoat: 0.1 }),
  )

  const buildMpcKnob = (
    cfg: { x: number; y: number; r: number; label: string },
    isRed: boolean,
    action: Extract<Parameters<typeof tagControl>[1], { kind: 'knob' }>,
  ) => {
    const r = cfg.r * UNIT // 0.98
    const root = new THREE.Group()
    root.position.set(deckX(cfg.x), 0.02, deckZ(cfg.y))

    // Dark recessed shadow ring inside the faceplate circular opening
    const wellRim = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(r * 0.94, r * 1.08, 32)).rotateX(-Math.PI / 2),
      darkCollarMat,
    )
    wellRim.position.y = 0.01
    root.add(wellRim)

    const rotor = new THREE.Group()
    root.add(rotor)

    // Wide cream flanged base skirt disc sitting inside the dark opening
    const skirtProfile = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(r * 0.96, 0),
      new THREE.Vector2(r * 0.96, 0.12),
      new THREE.Vector2(r * 0.88, 0.2),
      new THREE.Vector2(r * 0.56, 0.24),
      new THREE.Vector2(0, 0.24),
    ]
    const skirt = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(skirtProfile, 36)), knobSkirtMat)
    skirt.castShadow = true
    skirt.receiveShadow = true
    rotor.add(skirt)

    // Tall narrow tapered warm-grey vertical barrel
    const barrelH = 1.24
    const rBot = r * 0.62
    const rTop = r * 0.52
    const barrel = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(rTop, rBot, barrelH, 32)),
      knobBarrelMat,
    )
    barrel.position.y = 0.2 + barrelH / 2
    barrel.castShadow = true
    barrel.receiveShadow = true
    rotor.add(barrel)

    // Colored top cap with subtle beveled shoulder (salmon-coral for REC GAIN, cream for MAIN VOLUME)
    const capProfile = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(rTop * 1.01, 0),
      new THREE.Vector2(rTop * 1.01, 0.14),
      new THREE.Vector2(rTop * 0.9, 0.22),
      new THREE.Vector2(0, 0.22),
    ]
    const cap = new THREE.Mesh(
      trackGeo(new THREE.LatheGeometry(capProfile, 32)),
      isRed ? redCapMat : creamCapMat,
    )
    cap.position.y = 0.2 + barrelH - 0.02
    cap.castShadow = true
    rotor.add(cap)

    // Signature Akai continuous full-height off-white pointer rib (center of cap -> down barrel -> across skirt!)
    // Built as one crisp extruded side-profile rib aligned along -Z (12 o'clock at 0 rad)
    const ribShape = new THREE.Shape()
    const topY = 0.2 + barrelH + 0.215
    ribShape.moveTo(0.05, topY) // just behind center on top cap
    ribShape.lineTo(-rTop * 0.94, topY) // across top cap toward -Z
    ribShape.lineTo(-rTop * 1.04, topY - 0.14) // bevel down cap edge
    ribShape.lineTo(-rBot * 1.06, 0.22) // straight down front barrel face
    ribShape.lineTo(-r * 0.94, 0.16) // flare out onto cream base skirt edge!
    ribShape.lineTo(-r * 0.94, 0.06)
    ribShape.lineTo(0.05, 0.06)
    ribShape.closePath()
    const ribW = 0.16
    const ribGeo = trackGeo(
      new THREE.ExtrudeGeometry(ribShape, {
        depth: ribW,
        bevelEnabled: true,
        bevelThickness: 0.018,
        bevelSize: 0.015,
        bevelSegments: 2,
      }),
    )
    ribGeo.translate(0, 0, -ribW / 2)
    // Shape X = -Z (pointer direction), Shape Y = +Y -> rotateY(+PI/2) maps (sx, sy, sz) -> (sz, sy, -sx)?
    // Check: rotateY(-PI/2) maps (sx, sy, sz) -> (-sz, sy, sx), so sx = -r maps to z = -r (-Z)!
    ribGeo.rotateY(-Math.PI / 2)
    const pointerRib = new THREE.Mesh(ribGeo, pointerRibMat)
    pointerRib.castShadow = true
    rotor.add(pointerRib)

    tagControl(root, action)
    group.add(root)
    return rotor
  }

  const recGainRotor = buildMpcKnob(KNOBS.recGain, true, {
    kind: 'knob',
    label: 'REC GAIN (Pad Gain)',
    min: 0,
    max: 1.5,
    getValue: () => getState().selectedPadSettings.gain,
    setValue: (v) => getCallbacks().onChangePadGain(getState().selectedPad.id, Math.round(v * 100) / 100),
    onReset: () => getCallbacks().onChangePadGain(getState().selectedPad.id, 1.0),
  })

  const mainVolRotor = buildMpcKnob(KNOBS.mainVol, false, {
    kind: 'knob',
    label: 'MAIN VOLUME',
    min: 0,
    max: 1,
    getValue: () => getState().masterOutputGain,
    setValue: (v) => getCallbacks().onChangeMasterGain(Math.round(v * 100) / 100),
    onReset: () => getCallbacks().onChangeMasterGain(0.9),
  })

  /* ---------------- 7. Sculpted Satin Matte-Black DATA Jog Wheel ---------------- */
  // Rebuilt 1:1 from ref_wheel_top.png & ref_wheel_side.png using LatheGeometry:
  //  - Smooth satin charcoal outer wall (NO coarse knurling) with generous bullnose upper shoulder
  //  - Crisp recessed circular trench separating domed outer bezel ring from smooth inner circular island
  //  - 8 subtle radial molded tick indentations at 45° intervals around the outer ring
  //  - Glossy true concave hemispherical finger dimple straddling the outer ring & groove at 12 o'clock
  const wheelR = DATA_WHEEL.r * UNIT // 2.55 (51 mm diameter)
  const wheelRoot = new THREE.Group()
  wheelRoot.position.set(deckX(DATA_WHEEL.x), 0.02, deckZ(DATA_WHEEL.y))

  const wheelSatinMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x303236,
      roughness: 0.42,
      metalness: 0.06,
      clearcoat: 0.18,
      clearcoatRoughness: 0.46,
    }),
  )
  const wheelGrooveMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x1d1e21,
      roughness: 0.32,
      metalness: 0.08,
      clearcoat: 0.35,
    }),
  )
  const wheelDimpleMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x202226,
      roughness: 0.14,
      metalness: 0.08,
      clearcoat: 0.92,
      clearcoatRoughness: 0.12,
      side: THREE.DoubleSide,
    }),
  )

  const wheelRotor = new THREE.Group()
  wheelRoot.add(wheelRotor)

  const wheelH = 1.06
  const dimpleR = 0.66
  const dimpleZ = -wheelR * 0.57

  // Unified high-res revolved polar mesh where the concave finger dimple is ACTUALLY CARVED
  // directly into the wheel's top geometry (zero occlusion, real self-shadowing bowl!).
  const wheelProfileY = (rNorm: number) => {
    // Inner smooth island (0..0.52), crisp circular trench (0.52..0.60), crowned outer ring (0.60..0.86), bullnose (0.86..1.0)
    if (rNorm <= 0.52) return wheelH - 0.02
    if (rNorm <= 0.55) return wheelH - 0.02 - ((rNorm - 0.52) / 0.03) * 0.09
    if (rNorm <= 0.585) return wheelH - 0.11
    if (rNorm <= 0.615) return wheelH - 0.11 + ((rNorm - 0.585) / 0.03) * 0.12
    if (rNorm <= 0.84) {
      const t = (rNorm - 0.615) / 0.225
      return wheelH + 0.01 + Math.sin(t * Math.PI) * 0.022
    }
    const t = Math.min(1, (rNorm - 0.84) / 0.16)
    return wheelH + 0.01 - (1 - Math.sqrt(Math.max(0, 1 - t * t))) * 0.34
  }

  // Build carved top cap (concentric rings r = 0..wheelR) + smooth tapered outer skirt down to y = 0
  const segA = 80
  const topRings = 30
  const skirtRows = 6
  const totalRings = topRings + skirtRows
  const wPos = new Float32Array((totalRings + 1) * (segA + 1) * 3)
  const wIdx: number[] = []

  for (let ri = 0; ri <= totalRings; ri++) {
    const isSkirt = ri > topRings
    let r: number
    let baseY: number
    if (!isSkirt) {
      const rNorm = ri / topRings
      r = rNorm * wheelR * 0.985
      baseY = wheelProfileY(rNorm)
    } else {
      const s = (ri - topRings) / skirtRows
      r = wheelR * (0.985 + s * 0.015)
      baseY = (wheelH - 0.33) * (1 - s)
    }
    for (let ai = 0; ai <= segA; ai++) {
      const a = (ai / segA) * Math.PI * 2
      const x = Math.sin(a) * r
      const z = -Math.cos(a) * r
      let y = baseY
      if (!isSkirt) {
        const d = Math.hypot(x, z - dimpleZ)
        if (d < dimpleR) {
          const u = d / dimpleR
          // Smooth hemispherical concave finger scoop carved 3.0 mm deep into the wheel!
          y = Math.min(y, wheelH + 0.01 - 0.30 * Math.sqrt(Math.max(0, 1 - u * u)))
        }
      }
      const k = (ri * (segA + 1) + ai) * 3
      wPos[k] = x
      wPos[k + 1] = y
      wPos[k + 2] = z
    }
  }
  for (let ri = 0; ri < totalRings; ri++) {
    for (let ai = 0; ai < segA; ai++) {
      const a = ri * (segA + 1) + ai
      const b = a + 1
      const c = a + (segA + 1)
      const d = c + 1
      // r increases outward, angle goes clockwise from -Z toward +X => (a, b, c) faces +Y/+outward!
      wIdx.push(a, b, c, b, d, c)
    }
  }
  const wheelGeo = trackGeo(new THREE.BufferGeometry())
  wheelGeo.setAttribute('position', new THREE.BufferAttribute(wPos, 3))
  wheelGeo.setIndex(wIdx)
  wheelGeo.computeVertexNormals()

  const wheelMesh = new THREE.Mesh(wheelGeo, wheelSatinMat)
  wheelMesh.castShadow = true
  wheelMesh.receiveShadow = true
  wheelRotor.add(wheelMesh)

  // Glossy dark inner bowl glaze hugging the carved dimple so it catches bright twin-softbox highlights!
  const dimpleBowl = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(dimpleR * 0.94, 32, 18, 0, Math.PI * 2, Math.PI * 0.54, Math.PI * 0.46)),
    wheelDimpleMat,
  )
  dimpleBowl.scale.set(1, 0.44, 1)
  dimpleBowl.position.set(0, wheelH + 0.015, dimpleZ)
  wheelRotor.add(dimpleBowl)

  // 7 radial molded index notches around the outer ring (every 45° except 12 o'clock where dimple sits!)
  const tickGeo = trackGeo(new THREE.BoxGeometry(0.055, 0.024, 0.36))
  for (let i = 1; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    const tick = new THREE.Mesh(tickGeo, wheelGrooveMat)
    const tr = wheelR * 0.74
    tick.position.set(Math.sin(a) * tr, wheelH + 0.025, -Math.cos(a) * tr)
    tick.rotation.y = -a
    wheelRotor.add(tick)
  }

  tagControl(wheelRoot, {
    kind: 'wheel',
    label: 'DATA Wheel (Tempo BPM)',
    onStep(delta) {
      wheelTargetAngle -= delta * 0.2
      const st = getState()
      getCallbacks().onChangeTempo(Math.max(40, Math.min(220, st.sequenceTempo + delta)))
    },
  })
  group.add(wheelRoot)

  /* ---------------- 8. Sculpted Tapered White / Wrap-Around Blue-Stripe NOTE VARIATION Fader ---------------- */
  // Rebuilt 1:1 from ref_fader_top.png, ref_fader_front.png, and ref_fader_side.png:
  //  - Sits flush over the black fader slot (wide flared skirt hides the stem completely!)
  //  - Tapered trapezoidal side profile (wide 13.5 mm base sloping smoothly up to a narrow 3.4 mm crest)
  //  - Wide 16.2 mm front width tapering slightly toward top
  //  - Iconic U-shaped cobalt-blue band wrapping continuously up the left flank, across the top crest,
  //    and all the way down the right flank!
  const faderGroup = new THREE.Group()
  faderGroup.position.set(deckX(SLIDER_ZONE.cx), 0.02, deckZ(SLIDER_ZONE.yCenter))

  const faderCarriage = new THREE.Group()

  const paddleMat = trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0xe6e2d6, roughness: 0.38, metalness: 0.03, clearcoat: 0.14 }),
  )
  const paddleBlueMat = trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0x1968ad, roughness: 0.34, metalness: 0.05, clearcoat: 0.22 }),
  )

  // Build tapered trapezoidal white fader body extruded along X, with smooth side taper
  // Side cross-section in (sx = world Z, sy = world Y):
  //   bottom spans z = -0.66 .. +0.66 (13.2 mm), top crest spans z = -0.18 .. +0.18 (3.6 mm), height = 1.06 (10.6 mm)
  const faderW = 1.62
  const faderH = 1.04
  const makeTrapezoidGeo = (
    width: number,
    zBackBot: number,
    zFrontBot: number,
    zBackTop: number,
    zFrontTop: number,
    h: number,
    xTaper = 0.08,
  ) => {
    // 8-corner tapered frustum with cleanly split per-face normals via BufferGeometry
    const hwB = width / 2
    const hwT = width / 2 - xTaper
    // Build via ExtrudeGeometry then gently taper top vertices in X for authentic Akai molded draft angle!
    const sh = new THREE.Shape()
    sh.moveTo(zBackBot, 0.03)
    sh.lineTo(zFrontBot, 0.03)
    sh.lineTo(zFrontTop, h)
    sh.lineTo(zBackTop, h)
    sh.closePath()
    const g = new THREE.ExtrudeGeometry(sh, {
      depth: width - 0.1,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.045,
      bevelSegments: 3,
    })
    g.translate(0, 0, -(width - 0.1) / 2)
    g.rotateY(-Math.PI / 2) // shape X -> world Z, extrude Z -> world X
    // Apply subtle upward X-taper (wider at base, slightly narrower at top crest)
    const p = g.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i)
      const y = p.getY(i)
      const t = Math.max(0, Math.min(1, y / h))
      const scaleX = (hwB * (1 - t) + hwT * t) / hwB
      p.setX(i, x * scaleX)
    }
    p.needsUpdate = true
    g.computeVertexNormals()
    return trackGeo(g)
  }

  // Main white sculpted fader body (slightly asymmetric forward-biased crest matching ref_fader_side.png)
  const faderBodyGeo = makeTrapezoidGeo(faderW, -0.68, 0.62, -0.22, 0.18, faderH, 0.1)
  const faderBody = new THREE.Mesh(faderBodyGeo, paddleMat)
  faderBody.castShadow = true
  faderBody.receiveShadow = true
  faderCarriage.add(faderBody)

  // Wrap-around U-shaped cobalt-blue center stripe (up left side wall -> across top crest -> down right side wall!)
  const stripeGeo = makeTrapezoidGeo(faderW + 0.035, -0.11, 0.09, -0.095, 0.075, faderH + 0.025, 0.1)
  const faderStripe = new THREE.Mesh(stripeGeo, paddleBlueMat)
  faderCarriage.add(faderStripe)

  const faderAction: Extract<Parameters<typeof tagControl>[1], { kind: 'fader' }> = {
    kind: 'fader',
    label: 'NOTE VARIATION Slider',
    getRange() {
      const mode = getState().sliderAssign
      if (mode === 'level') return { min: 0, max: 1.5, step: 0.01 }
      if (mode === 'pan') return { min: -1, max: 1, step: 0.02 }
      if (mode === 'start') return { min: 0, max: 0.85, step: 0.01 }
      return { min: -12, max: 12, step: 1 }
    },
    getValue() {
      const st = getState()
      const set = st.selectedPadSettings
      if (st.sliderAssign === 'level') return set.gain
      if (st.sliderAssign === 'pan') return set.pan
      if (st.sliderAssign === 'start') return set.startFraction
      return set.semitoneOffset
    },
    setValue(v) {
      const st = getState()
      if (!st.isPoweredOn) return
      const cb = getCallbacks()
      const pid = st.selectedPad.id
      if (st.sliderAssign === 'level') cb.onChangePadGain(pid, Math.round(v * 100) / 100)
      else if (st.sliderAssign === 'pan') cb.onChangePadPan(pid, Math.round(v * 50) / 50)
      else if (st.sliderAssign === 'start') cb.onChangePadStartTrim(pid, Math.round(v * 100) / 100)
      else cb.onChangeSemitone(pid, Math.round(v))
    },
    onReset() {
      const st = getState()
      if (!st.isPoweredOn) return
      const cb = getCallbacks()
      const pid = st.selectedPad.id
      if (st.sliderAssign === 'level') cb.onChangePadGain(pid, 1.0)
      else if (st.sliderAssign === 'pan') cb.onChangePadPan(pid, 0)
      else if (st.sliderAssign === 'start') cb.onChangePadStartTrim(pid, 0)
      else cb.onChangeSemitone(pid, 0)
    },
  }

  tagControl(faderCarriage, faderAction)
  faderGroup.add(faderCarriage)

  // Generous invisible full-track hit strip over the fader slot so clicking or dragging
  // anywhere along the track immediately engages the NOTE VARIATION slider!
  const faderTrackLen = (SLIDER_ZONE.yBottom - SLIDER_ZONE.yTop) * UNIT + 0.9
  const faderHitStrip = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.2, 0.35, faderTrackLen)),
    trackMat(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false })),
  )
  faderHitStrip.position.set(0, 0.18, 0)
  faderHitStrip.userData.faderTrack = { halfTravel: ((SLIDER_ZONE.yBottom - SLIDER_ZONE.yTop) * UNIT) / 2 }
  tagControl(faderHitStrip, faderAction)
  faderGroup.add(faderHitStrip)

  group.add(faderGroup)

  /* ---------------- 9. Theme Switching & 60fps Animation Loop ---------------- */
  const applyTheme = (theme: MpcTheme) => {
    if (theme === currentTheme) return
    currentTheme = theme
    const p = getPlaySurfacePalette(theme)
    plateMat.map = theme === 'blue' ? plateTexBlue : plateTexBeige
    plateMat.needsUpdate = true
    keyMats.cream.color.setHex(p.creamBtnHex)
    keyMats.fkey.color.setHex(p.creamBtnHex)
    keyMats.blue.color.setHex(p.blueBtnHex)
    keyMats.orange.color.setHex(p.orangeBtnHex)
    keyMats.red.color.setHex(p.redBtnHex)
  }

  const tmpColor = new THREE.Color()
  const basePadColor = new THREE.Color()
  const selPadColor = new THREE.Color()
  const actPadColor = new THREE.Color()

  const update = (state: Mpc3DState, dt: number, now: number) => {
    if (state.theme !== currentTheme) applyTheme(state.theme)
    if (state.workView !== lastSyncedWorkView) {
      lastSyncedWorkView = state.workView
      lcdPage = workViewToLcdPage(state.workView)
    }

    const p = getPlaySurfacePalette(state.theme)
    basePadColor.setHex(p.padHex)
    selPadColor.setHex(p.padSelectedHex)
    actPadColor.setHex(p.padActiveHex)

    // 1. Live backlit LCD refresh + power-off backlight cut + hinged tilt animation
    lcdUpdater.update(state, lcdPage, now)
    lcdScreenMat.emissiveIntensity = state.isPoweredOn ? 0.32 : 0.0
    const targetTilt = lcdTilted ? 0.48 : 0
    lcdTiltAngle += (targetTilt - lcdTiltAngle) * Math.min(1, dt * 10)
    hingePivot.rotation.x = lcdTiltAngle

    // 2. 16 rubber pads tactile depression & active highlight
    const activeSet = new Set(state.activePadIds)
    const padLerp = Math.min(1, dt * 26)
    for (const [padId, entry] of padEntries) {
      const isActive = state.isPoweredOn && (entry.pointerDown || activeSet.has(padId))
      const isSelected = state.isPoweredOn && (
        state.is16LevelsOn
          ? padId === 'pad-8' // Pad 8 = original pitch (0 st) in 16-Levels mode
          : state.selectedPad.id === padId
      )
      entry.pressAmount += ((isActive ? 1 : 0) - entry.pressAmount) * padLerp
      entry.mesh.position.y = entry.baseY - entry.pressAmount * 0.15

      tmpColor.copy(isSelected ? selPadColor : basePadColor)
      if (entry.pressAmount > 0.01) tmpColor.lerp(actPadColor, entry.pressAmount)
      entry.mat.color.copy(tmpColor)
      if (isActive) {
        entry.mat.emissive.setHex(state.theme === 'blue' ? 0xe0cc70 : 0xff6a3c)
        entry.mat.emissiveIntensity = 0.22 * entry.pressAmount
      } else if (isSelected) {
        entry.mat.emissive.setHex(state.theme === 'blue' ? 0x6b88b8 : 0x5c3044)
        entry.mat.emissiveIntensity = 0.06
      } else {
        entry.mat.emissiveIntensity = 0
      }
    }

    // 3. Button press travel
    const btnLerp = Math.min(1, dt * 24)
    for (const entry of buttonEntries.values()) {
      entry.pressAmount += ((entry.pressed ? 1 : 0) - entry.pressAmount) * btnLerp
      entry.mesh.position.y = entry.baseY - entry.pressAmount * 0.1
    }

    // 4. Emissive status LEDs (dark when powered off)
    const setLed = (id: string, val: number) => {
      const m = ledMaterials.get(id)
      if (m) m.emissiveIntensity = state.isPoweredOn ? val : 0.0
    }
    for (const b of bankIds) setLed(`bank-${b}`, state.currentBankId === b ? 2.3 : 0.04)
    setLed('full-level', state.isFullLevelOn ? 2.1 : 0.04)
    setLed('16-levels', state.is16LevelsOn ? 2.2 : 0.04)
    setLed('next-seq', state.activeSequenceIndex > 0 ? 2.0 : 0.04)
    setLed('track-mute', state.bankMixerMuted[state.currentBankId] ? 2.2 : 0.04)
    setLed('after', state.sliderAssign !== 'tune' ? 2.0 : 0.45)
    setLed('undo-seq', state.canUndoSequence ? 2.1 : 0.04)
    setLed('rec', state.isRecordArmed ? (state.isSequencePlaying ? 2.6 : 1.9) : 0.04)
    setLed('overdub', state.isPerformanceRecording ? (Math.sin(now * 0.012) > 0 ? 2.6 : 0.4) : 0.04)
    setLed('play', state.isSequencePlaying ? 2.5 : 0.04)

    // 5. Rotary knobs (-135..+135 deg)
    const padGainNorm = Math.max(0, Math.min(1, state.selectedPadSettings.gain / 1.5))
    const recTarget = (0.75 - padGainNorm * 1.5) * Math.PI
    recGainRotor.rotation.y += (recTarget - recGainRotor.rotation.y) * Math.min(1, dt * 16)

    const masterNorm = Math.max(0, Math.min(1, state.masterOutputGain))
    const volTarget = (0.75 - masterNorm * 1.5) * Math.PI
    mainVolRotor.rotation.y += (volTarget - mainVolRotor.rotation.y) * Math.min(1, dt * 16)

    // 6. NOTE VARIATION fader paddle (tracks active sliderAssign parameter: TUNE / LEVEL / PAN / START)
    const sliderNorm =
      state.sliderAssign === 'level'
        ? Math.max(0, Math.min(1, state.selectedPadSettings.gain / 1.5))
        : state.sliderAssign === 'pan'
          ? Math.max(0, Math.min(1, (state.selectedPadSettings.pan + 1) / 2))
          : state.sliderAssign === 'start'
            ? Math.max(0, Math.min(1, state.selectedPadSettings.startFraction / 0.85))
            : Math.max(0, Math.min(1, (state.selectedPadSettings.semitoneOffset + 12) / 24))
    const halfTravel = ((SLIDER_ZONE.yBottom - SLIDER_ZONE.yTop) * UNIT) / 2
    const targetZ = (0.5 - sliderNorm) * halfTravel * 2
    faderCarriage.position.z += (targetZ - faderCarriage.position.z) * Math.min(1, dt * 20)

    // 7. Data wheel inertia
    wheelAngle += (wheelTargetAngle - wheelAngle) * Math.min(1, dt * 14)
    wheelRotor.rotation.y = wheelAngle
  }

  const setPressed = (keyId: string, down: boolean) => {
    const entry = buttonEntries.get(keyId)
    if (entry) entry.pressed = down
  }

  const setPadPressed = (padId: string, down: boolean) => {
    const entry = padEntries.get(padId)
    if (entry) entry.pointerDown = down
  }

  const dispose = () => {
    geometries.forEach((g) => g.dispose())
    materials.forEach((m) => m.dispose())
    textures.forEach((t) => t.dispose())
    disposables.forEach((d) => d.dispose())
  }

  return { group, update, setPressed, setPadPressed, applyTheme, dispose }
}
