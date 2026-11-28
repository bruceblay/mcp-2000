import * as THREE from 'three'
import { bankIds } from '../types'
import { DECK_D_MM, DECK_W_MM } from './chassisSpec'
import {
  AFTER_KEY,
  BANK_KEYS,
  CURSOR_CENTER,
  DATA_WHEEL,
  DRUMS_BLOCK,
  F_KEYS,
  KNOBS,
  LCD_POD,
  LOCATE_KEYS,
  NUMPAD_KEYS,
  PAD_SLOTS,
  PAD_WELL_SIZE,
  SCREEN_UTILITY_KEYS,
  SEQ_EDIT_KEYS,
  SLIDER_ZONE,
  TOP_RIGHT_BLOCK,
  TOP_RIGHT_MODES,
  TRANSPORT_KEYS,
} from './playSurfaceLayout'
import type { Mpc3DState, MpcLcdPage, MpcTheme } from './types'

export function getPlaySurfacePalette(theme: MpcTheme) {
  if (theme === 'blue') {
    return {
      deckBg: '#293e61',
      greyBlock: '#1c2b44',
      creamInset: '#2f456b',
      inkPrimary: '#e4decb',
      inkMuted: '#9db0cc',
      inkBurgundy: '#e0cc70',
      akaiRed: '#e03b43',
      wellBg: '#121822',
      lineColor: 'rgba(224, 204, 112, 0.38)',
      lcdBg: '#92b6aa',
      lcdInk: '#102420',
      lcdInkSoft: '#35544d',
      padHex: 0x737b86,
      padSelectedHex: 0x86909e,
      padActiveHex: 0xc2b274,
      creamBtnHex: 0x3b4e6e,
      blueBtnHex: 0x2074b8,
      orangeBtnHex: 0xee8a1a,
      redBtnHex: 0xcf382e,
    }
  }
  return {
    deckBg: '#dcd6c7',
    greyBlock: '#979b9c',
    creamInset: '#dcd6c7',
    inkPrimary: '#2c2926',
    inkMuted: '#4e4b46',
    inkBurgundy: '#6e2a34',
    akaiRed: '#c8262e',
    wellBg: '#272624',
    lineColor: 'rgba(65, 62, 58, 0.48)',
    lcdBg: '#9db385',
    lcdInk: '#1d2b16',
    lcdInkSoft: '#495a3d',
    padHex: 0x8f8b81,
    padSelectedHex: 0x9c988e,
    padActiveHex: 0xb6b1a4,
    creamBtnHex: 0xded9cb,
    blueBtnHex: 0x1a6ca8,
    orangeBtnHex: 0xef8c18,
    redBtnHex: 0xd33b30,
  }
}

/**
 * 6x Retina (2430 x 1841 px) MPC2000XL top faceplate silkscreen aligned 1:1
 * with playSurfaceLayout.ts and docs/references/mpc2000xl_top_reference.jpg.
 */
export function createMpc2000xlPlateTexture(theme: MpcTheme): THREE.CanvasTexture {
  const S = 6
  const W = Math.round(DECK_W_MM * S)
  const H = Math.round(DECK_D_MM * S)
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')!
  const pal = getPlaySurfacePalette(theme)

  ctx.save()
  ctx.scale(S, S)

  // Base warm beige (or blue SE) powder-coated deck
  ctx.fillStyle = pal.deckBg
  ctx.fillRect(0, 0, DECK_W_MM, DECK_D_MM)

  // Subtle front-to-back lighting vignette
  const g = ctx.createLinearGradient(0, 0, 0, DECK_D_MM)
  g.addColorStop(0, 'rgba(255,255,255,0.04)')
  g.addColorStop(0.95, 'rgba(0,0,0,0)')
  g.addColorStop(1, 'rgba(0,0,0,0.06)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, DECK_W_MM, DECK_D_MM)

  const txt = (
    str: string,
    x: number,
    y: number,
    size: number,
    color = pal.inkPrimary,
    align: CanvasTextAlign = 'center',
    weight = '700',
  ) => {
    ctx.fillStyle = color
    ctx.font = `${weight} ${size}px "Helvetica Neue", Helvetica, Arial, sans-serif`
    ctx.textAlign = align
    ctx.textBaseline = 'middle'
    ctx.fillText(str, x, y)
  }

  const darkTag = (str: string, x: number, y: number, w: number, h = 3.6, bg = pal.inkBurgundy) => {
    ctx.fillStyle = bg
    ctx.fillRect(x - w / 2, y - h / 2, w, h)
    txt(str, x, y + 0.15, 2.35, '#f2eee4', 'center', '700')
  }

  /* ---- 1. Top-Left LCD Recess & F1-F6 Pills ---- */
  ctx.fillStyle = pal.wellBg
  ctx.beginPath()
  ctx.roundRect(LCD_POD.x0 - 0.6, LCD_POD.y0 - 0.6, LCD_POD.w + 1.2, LCD_POD.h + 1.2, 2.2)
  ctx.fill()

  for (const fk of F_KEYS) {
    // Classic small grey F1..F6 pill directly above each key (matching mpc2000xl_top_reference.jpg)
    ctx.fillStyle = pal.greyBlock
    ctx.fillRect(fk.x - 5.2, fk.y - 8.4, 10.4, 3.6)
    txt(fk.label, fk.x, fk.y - 6.5, 2.5, theme === 'blue' ? pal.inkPrimary : '#f5f3ec', 'center', '700')
  }

  /* ---- 2. Top-Right Branding: AKAI professional + MPC2000XL / MIDI PRODUCTION CENTER ---- */
  // Bold red AKAI serif + italic professional underneath
  ctx.fillStyle = pal.akaiRed
  ctx.font = '900 13.8px Georgia, "Times New Roman", serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('AKAI', 255, 21)
  ctx.font = 'italic 600 6.2px Georgia, "Times New Roman", serif'
  ctx.fillText('professional', 255, 31)

  // MPC (outlined cool grey) + 2000 (bold dark) + XL (outlined cool grey) — tightly tracked wide geometric wordmark
  ctx.save()
  ctx.translate(295, 25)
  ctx.scale(1.16, 1.0)
  ctx.textBaseline = 'alphabetic'
  ctx.textAlign = 'left'
  ctx.font = '800 12.2px "Helvetica Neue", Helvetica, Arial, sans-serif'
  ctx.lineWidth = 0.62
  ctx.strokeStyle = theme === 'blue' ? '#9cb2d0' : '#7c7e80'
  ctx.strokeText('MPC', 0, 0)
  ctx.fillStyle = theme === 'blue' ? '#ece6d4' : '#3a3b3d'
  ctx.fillText('2000', 28.5, 0)
  ctx.strokeText('XL', 57.5, 0)
  ctx.restore()

  // Split grey / red horizontal accent bar directly under MPC2000XL
  ctx.fillStyle = theme === 'blue' ? '#6d82a4' : '#8d9092'
  ctx.fillRect(295, 27.6, 33, 1.35)
  ctx.fillStyle = pal.akaiRed
  ctx.fillRect(328, 27.6, 60, 1.35)

  txt('MIDI PRODUCTION CENTER', 341.5, 34.0, 4.65, pal.inkPrimary, 'center', '700')

  /* ---- 3. Top-Right Painted Grey Control Block ---- */
  ctx.fillStyle = pal.greyBlock
  ctx.fillRect(
    TOP_RIGHT_BLOCK.x0,
    TOP_RIGHT_BLOCK.y0,
    TOP_RIGHT_BLOCK.x1 - TOP_RIGHT_BLOCK.x0,
    TOP_RIGHT_BLOCK.y1 - TOP_RIGHT_BLOCK.y0,
  )

  // Two cream inset sub-cards on the left side of the top-right grey block
  ctx.fillStyle = pal.creamInset
  ctx.fillRect(233, 50.5, 53.5, 18.8)
  ctx.fillRect(233, 78.5, 53.5, 18.8)

  for (const mk of TOP_RIGHT_MODES) {
    txt(mk.label, mk.x, mk.y - 11.4, 2.55, pal.inkPrimary, 'center', '700')
    if (mk.subLabel) {
      txt(mk.subLabel, mk.x, mk.y + 6.2, 2.25, pal.inkMuted, 'center', '700')
    }
  }

  // Horizontal REC GAIN & MAIN VOLUME dial dots & dark circular cutout wells (matching ref_knobs_top.png)
  for (const knob of [KNOBS.recGain, KNOBS.mainVol]) {
    txt(knob.label, knob.x, knob.y - knob.r - 4.8, 2.75, pal.inkBurgundy, 'center', '700')
    // Dark recessed circular cutout well around the cream base skirt
    ctx.fillStyle = pal.wellBg
    ctx.beginPath()
    ctx.arc(knob.x, knob.y, knob.r + 0.9, 0, Math.PI * 2)
    ctx.fill()

    // 11 circular calibration dots in an arc from -135 deg to +135 deg
    for (let i = 0; i <= 10; i++) {
      const a = ((-135 + i * 27) - 90) * (Math.PI / 180)
      const rDot = knob.r + 2.4
      const dotSize = i === 0 || i === 5 || i === 10 ? 0.65 : 0.48
      ctx.fillStyle = pal.inkPrimary
      ctx.beginPath()
      ctx.arc(knob.x + Math.cos(a) * rDot, knob.y + Math.sin(a) * rDot, dotSize, 0, Math.PI * 2)
      ctx.fill()
    }
    txt('MIN', knob.x - knob.r - 0.2, knob.y + knob.r + 2.4, 2.05, pal.inkPrimary, 'right', '700')
    txt('MAX', knob.x + knob.r + 0.2, knob.y + knob.r + 2.4, 2.05, pal.inkPrimary, 'left', '700')
  }

  // PAD BANK header line + A, B, C, D labels above bank keys
  ctx.strokeStyle = pal.lineColor
  ctx.lineWidth = 0.5
  ctx.beginPath()
  ctx.moveTo(294, 80.2)
  ctx.lineTo(327, 80.2)
  ctx.moveTo(352, 80.2)
  ctx.lineTo(386, 80.2)
  ctx.stroke()
  txt('PAD BANK', 339.5, 80.2, 2.55, pal.inkPrimary, 'center', '700')
  for (const bk of BANK_KEYS) {
    txt(bk.label, bk.x, bk.y - 10.6, 2.8, pal.inkPrimary, 'center', '800')
  }

  /* ---- 4. Right Painted Grey DRUMS Pad Block & 16 Pad Wells ---- */
  ctx.fillStyle = pal.greyBlock
  ctx.fillRect(
    DRUMS_BLOCK.x0,
    DRUMS_BLOCK.y0,
    DRUMS_BLOCK.x1 - DRUMS_BLOCK.x0,
    DRUMS_BLOCK.y1 - DRUMS_BLOCK.y0,
  )
  ctx.strokeStyle = pal.lineColor
  ctx.lineWidth = 0.55
  ctx.beginPath()
  ctx.moveTo(DRUMS_BLOCK.x0 + 12, 114.8)
  ctx.lineTo(300, 114.8)
  ctx.moveTo(323, 114.8)
  ctx.lineTo(DRUMS_BLOCK.x1 - 12, 114.8)
  ctx.stroke()
  txt('DRUMS', 311.5, 114.8, 3.1, pal.inkPrimary, 'center', '800')

  for (const slot of PAD_SLOTS) {
    const hw = PAD_WELL_SIZE / 2
    ctx.fillStyle = pal.wellBg
    ctx.beginPath()
    ctx.roundRect(slot.x - hw, slot.y - hw, PAD_WELL_SIZE, PAD_WELL_SIZE, 1.5)
    ctx.fill()

    // Classic Akai PAD number on upper-left and character legend on upper-right above each pad
    txt(`PAD ${slot.padNumber}`, slot.x - hw + 0.5, slot.y - hw - 2.6, 2.75, pal.inkPrimary, 'left', '700')
    txt(slot.alphaLegend, slot.x + hw - 0.5, slot.y - hw - 2.6, 2.5, pal.inkPrimary, 'right', '700')
  }

  /* ---- 5. Mid-Left Numeric Keypad, MAIN SCREEN, OPEN WINDOW, DATA Wheel, CURSOR ---- */
  for (const nk of NUMPAD_KEYS) {
    if (nk.id === 'shift') {
      // Iconic grey frame around SHIFT button
      ctx.fillStyle = pal.greyBlock
      ctx.fillRect(nk.x - 9.2, nk.y - 8.6, 18.4, 13.4)
      txt('SHIFT', nk.x, nk.y - 6.1, 2.6, theme === 'blue' ? pal.inkPrimary : '#f6f4ee', 'center', '800')
    } else {
      txt(nk.label, nk.x, nk.y - 6.6, 2.85, pal.inkPrimary, 'center', '700')
    }
    if (nk.subLabel) {
      darkTag(nk.subLabel, nk.x, nk.y + 5.7, 14.2, 3.2, '#5c6670')
    }
  }

  for (const sk of SCREEN_UTILITY_KEYS) {
    txt(sk.label, sk.x, sk.y - 6.6, 2.65, pal.inkPrimary, 'center', '700')
  }

  // DATA wheel label + recessed circular well shadow
  txt('DATA', DATA_WHEEL.x, DATA_WHEEL.y - DATA_WHEEL.r - 4.8, 3.2, pal.inkPrimary, 'center', '800')
  ctx.fillStyle = pal.wellBg
  ctx.beginPath()
  ctx.arc(DATA_WHEEL.x, DATA_WHEEL.y, DATA_WHEEL.r + 1.0, 0, Math.PI * 2)
  ctx.fill()

  // CURSOR label + subtle recessed bezel frame
  txt('CURSOR', CURSOR_CENTER.x, CURSOR_CENTER.y - CURSOR_CENTER.h / 2 - 4.2, 2.8, pal.inkPrimary, 'center', '700')
  darkTag('DIGIT', CURSOR_CENTER.x, CURSOR_CENTER.y + CURSOR_CENTER.h / 2 + 3.4, 14.5, 3.0, '#6a6f75')
  ctx.fillStyle = pal.wellBg
  ctx.beginPath()
  ctx.roundRect(
    CURSOR_CENTER.x - CURSOR_CENTER.w / 2 - 0.8,
    CURSOR_CENTER.y - CURSOR_CENTER.h / 2 - 0.8,
    CURSOR_CENTER.w + 1.6,
    CURSOR_CENTER.h + 1.6,
    2.4,
  )
  ctx.fill()

  /* ---- 6. Lower-Left Framed NOTE VARIATION Slider Zone ---- */
  ctx.strokeStyle = pal.lineColor
  ctx.lineWidth = 0.5
  ctx.strokeRect(
    SLIDER_ZONE.x0,
    SLIDER_ZONE.y0,
    SLIDER_ZONE.x1 - SLIDER_ZONE.x0,
    SLIDER_ZONE.y1 - SLIDER_ZONE.y0,
  )
  // Clear title notch on top border of slider box
  ctx.fillStyle = pal.deckBg
  ctx.fillRect(SLIDER_ZONE.cx - 12.5, SLIDER_ZONE.y0 - 3.5, 25, 7)
  txt('NOTE', SLIDER_ZONE.cx, SLIDER_ZONE.y0 - 1.5, 2.55, pal.inkPrimary, 'center', '700')
  txt('VARIATION', SLIDER_ZONE.cx, SLIDER_ZONE.y0 + 2.2, 2.4, pal.inkPrimary, 'center', '700')

  txt(AFTER_KEY.label, AFTER_KEY.x, AFTER_KEY.y - 10.6, 2.55, pal.inkPrimary, 'center', '700')
  darkTag(AFTER_KEY.subLabel ?? 'ASSIGN', AFTER_KEY.x, AFTER_KEY.y + 6.4, 13.5, 3.2, '#62666c')

  // Calibrated tick marks flanking fader track
  const tickCount = 10
  for (let i = 0; i <= tickCount; i++) {
    const ty = SLIDER_ZONE.yTop + (i / tickCount) * (SLIDER_ZONE.yBottom - SLIDER_ZONE.yTop)
    const major = i === 0 || i === tickCount / 2 || i === tickCount
    const len = major ? 6.2 : 3.8
    ctx.strokeStyle = pal.inkMuted
    ctx.lineWidth = major ? 0.55 : 0.35
    ctx.beginPath()
    ctx.moveTo(SLIDER_ZONE.cx - 3.2, ty)
    ctx.lineTo(SLIDER_ZONE.cx - 3.2 - len, ty)
    ctx.moveTo(SLIDER_ZONE.cx + 3.2, ty)
    ctx.lineTo(SLIDER_ZONE.cx + 3.2 + len, ty)
    ctx.stroke()
  }
  // Black recessed fader slot
  ctx.fillStyle = '#121315'
  ctx.fillRect(SLIDER_ZONE.cx - 1.4, SLIDER_ZONE.yTop - 1, 2.8, SLIDER_ZONE.yBottom - SLIDER_ZONE.yTop + 2)

  /* ---- 7. TAP TEMPO, UNDO SEQ, ERASE, LOCATE & 5 TRANSPORT KEYS ---- */
  txt('TAP TEMPO', SEQ_EDIT_KEYS[0].x, SEQ_EDIT_KEYS[0].y - 11.4, 2.55, pal.inkPrimary, 'center', '700')
  txt('NOTE REPEAT', SEQ_EDIT_KEYS[0].x, SEQ_EDIT_KEYS[0].y - 8.2, 2.4, pal.inkPrimary, 'center', '700')
  txt('UNDO SEQ', SEQ_EDIT_KEYS[1].x, SEQ_EDIT_KEYS[1].y - 11.2, 2.55, pal.inkPrimary, 'center', '700')
  txt('ERASE', SEQ_EDIT_KEYS[2].x, SEQ_EDIT_KEYS[2].y - 8.2, 2.55, pal.inkPrimary, 'center', '700')

  // LOCATE horizontal header rule
  ctx.strokeStyle = pal.lineColor
  ctx.lineWidth = 0.5
  ctx.beginPath()
  ctx.moveTo(61, 240.2)
  ctx.lineTo(107, 240.2)
  ctx.moveTo(129, 240.2)
  ctx.lineTo(175, 240.2)
  ctx.stroke()
  txt('LOCATE', 118, 240.2, 2.65, pal.inkPrimary, 'center', '700')

  txt('STEP', 80.5, 245.5, 2.4, pal.inkPrimary, 'center', '700')
  txt('<', LOCATE_KEYS[0].x, 245.5, 3.0, pal.inkPrimary, 'center', '700')
  txt('>', LOCATE_KEYS[1].x, 245.5, 3.0, pal.inkPrimary, 'center', '700')
  txt('GO TO', LOCATE_KEYS[2].x, 245.5, 2.4, pal.inkPrimary, 'center', '700')
  txt('BAR', 155.5, 245.5, 2.4, pal.inkPrimary, 'center', '700')
  txt('<<', LOCATE_KEYS[3].x, 245.5, 2.8, pal.inkPrimary, 'center', '700')
  txt('>>', LOCATE_KEYS[4].x, 245.5, 2.8, pal.inkPrimary, 'center', '700')

  // Burgundy secondary bars beneath LOCATE keys (|< EVENT >|, START, END)
  darkTag('|<', LOCATE_KEYS[0].x, 258.5, 11.5, 3.0, pal.inkBurgundy)
  txt('EVENT', 80.5, 258.5, 2.1, pal.inkBurgundy, 'center', '700')
  darkTag('>|', LOCATE_KEYS[1].x, 258.5, 11.5, 3.0, pal.inkBurgundy)
  darkTag('START', LOCATE_KEYS[3].x, 258.5, 12.5, 3.0, pal.inkBurgundy)
  darkTag('END', LOCATE_KEYS[4].x, 258.5, 12.5, 3.0, pal.inkBurgundy)

  // Transport labels cleanly positioned above the 5 transport buttons
  txt('REC', TRANSPORT_KEYS[0].x + 2.2, 270.5, 2.9, pal.inkPrimary, 'center', '800')
  txt('OVER', TRANSPORT_KEYS[1].x + 2.5, 269.0, 2.5, pal.inkPrimary, 'center', '800')
  txt('DUB', TRANSPORT_KEYS[1].x + 2.5, 272.2, 2.5, pal.inkPrimary, 'center', '800')
  txt('STOP', TRANSPORT_KEYS[2].x, 270.5, 2.9, pal.inkPrimary, 'center', '800')
  txt('PLAY', TRANSPORT_KEYS[3].x + 2.2, 270.5, 2.9, pal.inkPrimary, 'center', '800')
  txt('PLAY', TRANSPORT_KEYS[4].x, 269.0, 2.5, pal.inkPrimary, 'center', '800')
  txt('START', TRANSPORT_KEYS[4].x, 272.2, 2.5, pal.inkPrimary, 'center', '800')

  ctx.restore()

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 16
  return tex
}

/**
 * Inner dark navy-slate screen surround inside the matte-black tilting LCD pod:
 * "INTEGRATED RHYTHM MACHINE 16 BIT DRUM SAMPLER / MIDI SEQUENCER" along top,
 * "F1  F2  F3  F4  F5  F6" along bottom — matching mpc2000xl_top_reference.jpg.
 */
export function createLcdInnerBezelTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 330
  const ctx = c.getContext('2d')!

  // Authentic dark navy-slate MPC2000XL inner LCD window mask
  ctx.fillStyle = '#273445'
  ctx.fillRect(0, 0, c.width, c.height)

  // Subtle top bevel sheen
  const g = ctx.createLinearGradient(0, 0, 0, c.height)
  g.addColorStop(0, 'rgba(255,255,255,0.06)')
  g.addColorStop(0.15, 'rgba(255,255,255,0)')
  g.addColorStop(1, 'rgba(0,0,0,0.18)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, c.width, c.height)

  ctx.fillStyle = '#b9c6d6'
  ctx.font = '700 13px "Helvetica Neue", Helvetica, Arial, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('INTEGRATED RHYTHM MACHINE   16 BIT DRUM SAMPLER / MIDI SEQUENCER', c.width / 2, 26)

  // Bottom F1..F6 markings aligned with the 6 F-keys below the pod
  ctx.fillStyle = '#cdd8e4'
  ctx.font = '700 18px "Helvetica Neue", Helvetica, Arial, sans-serif'
  for (let i = 0; i < 6; i++) {
    const mmX = 66 + i * 18.6
    const u = (mmX - (LCD_POD.cx - LCD_POD.bezelW / 2)) / LCD_POD.bezelW
    ctx.fillText(`F${i + 1}`, u * c.width, c.height - 26)
  }

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

/**
 * Live interactive 248x60 backlit graphic LCD canvas updater for the MPC2000XL.
 */
export function createMpcLcdUpdater() {
  const W = 744 // 248 * 3
  const H = 192 // ~64 * 3
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')!
  const texture = new THREE.CanvasTexture(c)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8

  let lastSig = ''

  const drawSoftKeyBar = (
    labels: [string, string, string, string, string, string],
    activeIndex: number,
    pal: ReturnType<typeof getPlaySurfacePalette>,
  ) => {
    const barY = H - 27
    const slotW = W / 6
    ctx.font = '700 15px "SF Mono", Menlo, Consolas, monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    for (let i = 0; i < 6; i++) {
      const x = i * slotW + 5
      const w = slotW - 10
      if (i === activeIndex) {
        ctx.fillStyle = pal.lcdInk
        ctx.fillRect(x, barY, w, 22)
        ctx.fillStyle = pal.lcdBg
      } else {
        ctx.strokeStyle = pal.lcdInk
        ctx.lineWidth = 2
        ctx.strokeRect(x + 1, barY + 1, w - 2, 20)
        ctx.fillStyle = pal.lcdInk
      }
      ctx.fillText(labels[i], x + w / 2, barY + 12)
    }
  }

  const update = (state: Mpc3DState, page: MpcLcdPage, now = 0) => {
    const isBooting = state.isPoweredOn && now < state.bootSplashUntil
    const pad = state.selectedPad
    const set = state.selectedPadSettings
    const phQuant = state.editorPlayheadFraction !== null ? Math.round(state.editorPlayheadFraction * 120) : -1
    const seqBits = page === 'sequence'
      ? state.pads.map((p) => (state.currentStepPattern[p.id] ?? []).map((b) => (b ? '1' : '0')).join('')).join('|')
      : ''

    const sig = [
      state.theme,
      state.isPoweredOn ? 1 : 0,
      isBooting ? 1 : 0,
      page,
      state.currentBankId,
      state.activeSequenceIndex,
      state.sequenceCount,
      state.canUndoSequence ? 1 : 0,
      pad.id,
      pad.label,
      state.activePadIds.join(','),
      state.sequenceTempo,
      state.isSequencePlaying ? 1 : 0,
      state.isRecordArmed ? 1 : 0,
      state.isMetronomeEnabled ? 1 : 0,
      state.isPerformanceRecording ? 1 : 0,
      state.sequencePlayheadStep ?? -1,
      state.currentSequenceLength,
      state.locateStep,
      set.semitoneOffset,
      set.gain.toFixed(2),
      set.pan.toFixed(2),
      set.playbackMode,
      set.reversed ? 1 : 0,
      set.startFraction.toFixed(2),
      set.endFraction.toFixed(2),
      state.masterOutputGain.toFixed(2),
      state.isChromaticModeActive ? 1 : 0,
      state.sliderAssign,
      state.is16LevelsOn ? 1 : 0,
      state.sixteenLevelsPadId ?? '',
      state.isFullLevelOn ? 1 : 0,
      state.noteRepeatRate,
      state.isNoteRepeatLatched ? 1 : 0,
      state.isEraseArmed ? 1 : 0,
      state.isShiftHeld ? 1 : 0,
      state.lcdToast ?? '',
      phQuant,
      state.selectedPadPeaks ? state.selectedPadPeaks.length : 0,
      seqBits,
      bankIds.map((b) => `${state.bankMixerGains[b].toFixed(2)}:${state.bankMixerMuted[b] ? 1 : 0}`).join(','),
      state.bankEffects[state.currentBankId].effectId,
      state.bankEffects[state.currentBankId].enabled ? 1 : 0,
      state.masterEffect.effectId,
      state.masterEffect.enabled ? 1 : 0,
    ].join('#')

    if (sig === lastSig) return
    lastSig = sig

    const pal = getPlaySurfacePalette(state.theme)

    // Powered-off unlit reflective LCD glass
    if (!state.isPoweredOn) {
      const offBg = ctx.createRadialGradient(W * 0.5, H * 0.45, 20, W * 0.5, H * 0.5, W * 0.65)
      offBg.addColorStop(0, '#4a5244')
      offBg.addColorStop(1, '#343b30')
      ctx.fillStyle = offBg
      ctx.fillRect(0, 0, W, H)
      ctx.fillStyle = 'rgba(0, 0, 0, 0.08)'
      for (let x = 0; x < W; x += 6) ctx.fillRect(x, 0, 1, H)
      for (let y = 0; y < H; y += 6) ctx.fillRect(0, y, W, 1)
      ctx.strokeStyle = 'rgba(0,0,0,0.45)'
      ctx.lineWidth = 7
      ctx.strokeRect(0, 0, W, H)
      texture.needsUpdate = true
      return
    }

    const bg = ctx.createRadialGradient(W * 0.5, H * 0.48, 25, W * 0.5, H * 0.5, W * 0.62)
    bg.addColorStop(0, pal.lcdBg)
    bg.addColorStop(1, state.theme === 'blue' ? '#7b9f93' : '#8ba273')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, W, H)

    // Subtle 248x60 dot-matrix pixel grid
    ctx.fillStyle = 'rgba(20, 34, 16, 0.07)'
    for (let x = 0; x < W; x += 6) ctx.fillRect(x, 0, 1, H)
    for (let y = 0; y < H; y += 6) ctx.fillRect(0, y, W, 1)

    // Authentic MPC2000XL OS boot splash
    if (isBooting) {
      ctx.fillStyle = pal.lcdInk
      ctx.strokeStyle = pal.lcdInk
      ctx.lineWidth = 3
      ctx.strokeRect(24, 20, W - 48, H - 40)
      ctx.font = '800 32px "SF Mono", Menlo, Consolas, monospace'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('AKAI  MPC2000XL', W / 2, 72)
      ctx.font = '700 17px "SF Mono", Menlo, Consolas, monospace'
      ctx.fillText('MIDI PRODUCTION CENTER  OS v1.20', W / 2, 114)
      ctx.font = '600 14px "SF Mono", Menlo, Consolas, monospace'
      ctx.fillStyle = pal.lcdInkSoft
      ctx.fillText('RAM: 32MB  OK  ·  INTERNAL DRUM ENGINE READY', W / 2, 146)
      ctx.strokeStyle = 'rgba(0,0,0,0.32)'
      ctx.lineWidth = 7
      ctx.strokeRect(0, 0, W, H)
      texture.needsUpdate = true
      return
    }

    // Top inverted status bar
    ctx.fillStyle = pal.lcdInk
    ctx.fillRect(0, 0, W, 27)
    ctx.fillStyle = pal.lcdBg
    ctx.font = '700 15px "SF Mono", Menlo, Consolas, monospace'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    const title = page === 'sample' ? 'TRIM' : page === 'sequence' ? 'MAIN SEQ' : page === 'mixer' ? 'MIXER' : 'EFFECTS'
    const seqBadge = `SQ:${String(state.activeSequenceIndex + 1).padStart(2, '0')}`
    ctx.fillText(`${title}  ${seqBadge} ${state.currentSequenceLength}ST`, 10, 14)

    ctx.textAlign = 'center'
    const tr = state.isPerformanceRecording
      ? '● WAV REC'
      : state.isSequencePlaying
        ? (state.isRecordArmed ? '● REC PLAY' : '▶ PLAY')
        : state.isRecordArmed
          ? '● REC ARM'
          : '■ STOP'
    const modeFlags = [
      state.isMetronomeEnabled ? 'CLK' : '',
      state.isNoteRepeatLatched && state.noteRepeatRate !== 'off' ? `RPT:${state.noteRepeatRate}` : '',
      state.is16LevelsOn ? '16L' : '',
      state.isShiftHeld ? 'SHF' : '',
    ].filter(Boolean).join(' ')
    ctx.fillText(`${tr}${modeFlags ? ' ' + modeFlags : ''}`, W * 0.56, 14)

    ctx.textAlign = 'right'
    ctx.fillText(`BNK:${state.currentBankId} ♩=${state.sequenceTempo.toFixed(0)}`, W - 10, 14)

    const sliderLabel =
      state.sliderAssign === 'tune'
        ? `SLDR:TUNE ${set.semitoneOffset >= 0 ? '+' : ''}${set.semitoneOffset}st`
        : state.sliderAssign === 'level'
          ? `SLDR:LVL ${Math.round(set.gain * 100)}%`
          : state.sliderAssign === 'pan'
            ? `SLDR:PAN ${set.pan === 0 ? 'C' : set.pan < 0 ? `L${Math.round(-set.pan * 100)}` : `R${Math.round(set.pan * 100)}`}`
            : `SLDR:STRT ${Math.round(set.startFraction * 100)}%`

    ctx.fillStyle = pal.lcdInk
    if (page === 'sample') {
      ctx.font = '700 15px "SF Mono", Menlo, Consolas, monospace'
      ctx.textAlign = 'left'
      const padNum = pad.id.replace('pad-', '').padStart(2, '0')
      ctx.fillText(`PAD ${padNum}: ${pad.label.toUpperCase()}`, 12, 42)
      ctx.textAlign = 'right'
      const tune = `${set.semitoneOffset >= 0 ? '+' : ''}${set.semitoneOffset}st`
      ctx.fillText(`TUNE:${tune}  LVL:${Math.round(set.gain * 100)}%  ${set.playbackMode.toUpperCase()}${set.reversed ? ' REV' : ''}`, W - 12, 42)

      // Waveform scope
      const wx = 12
      const wy = 54
      const ww = W - 24
      const wh = 90
      ctx.strokeStyle = pal.lcdInk
      ctx.lineWidth = 2
      ctx.strokeRect(wx, wy, ww, wh)
      ctx.fillStyle = pal.lcdInkSoft
      ctx.fillRect(wx + 2, wy + wh / 2, ww - 4, 1)

      const peaks = state.selectedPadPeaks
      const barCount = peaks ? peaks.length : 84
      const barStep = (ww - 8) / barCount
      const midY = wy + wh / 2
      ctx.fillStyle = pal.lcdInk
      for (let i = 0; i < barCount; i++) {
        const amp = peaks
          ? peaks[i]
          : Math.max(0.06, Math.exp(-i / 26) * (0.45 + 0.5 * Math.abs(Math.sin(i * 0.72 + Number(padNum)))))
        const bh = Math.max(2, amp * (wh * 0.44))
        ctx.fillRect(wx + 4 + i * barStep, midY - bh, Math.max(2, barStep - 1.5), bh * 2)
      }

      const sx = wx + 2 + set.startFraction * (ww - 4)
      const ex = wx + 2 + set.endFraction * (ww - 4)
      ctx.fillStyle = 'rgba(20, 34, 16, 0.22)'
      if (sx > wx + 2) ctx.fillRect(wx + 2, wy + 2, sx - (wx + 2), wh - 4)
      if (ex < wx + ww - 2) ctx.fillRect(ex, wy + 2, wx + ww - 2 - ex, wh - 4)
      ctx.fillStyle = pal.lcdInk
      ctx.fillRect(sx - 1, wy, 3, wh)
      ctx.fillRect(ex - 1, wy, 3, wh)

      if (state.editorPlayheadFraction !== null) {
        const pxPos = wx + 2 + state.editorPlayheadFraction * (ww - 4)
        ctx.fillStyle = pal.lcdBg
        ctx.fillRect(pxPos - 2, wy + 2, 5, wh - 4)
        ctx.fillStyle = pal.lcdInk
        ctx.fillRect(pxPos, wy + 2, 2, wh - 4)
      }

      ctx.font = '700 12px "SF Mono", Menlo, Consolas, monospace'
      ctx.textAlign = 'left'
      ctx.fillStyle = pal.lcdInk
      ctx.fillText(sliderLabel, 14, 155)
      ctx.textAlign = 'right'
      ctx.fillStyle = pal.lcdInkSoft
      ctx.fillText(`${state.isFullLevelOn ? 'FULL' : 'VEL'}  MAIN:${Math.round(state.masterOutputGain * 100)}%`, W - 14, 155)

      drawSoftKeyBar(['TRIM', 'SEQ', 'MIXER', 'FX', set.playbackMode === 'loop' ? 'LOOP*' : 'MODE', set.reversed ? 'REV*' : 'REV'], 0, pal)
    } else if (page === 'sequence') {
      const selIdx = Math.max(0, state.pads.findIndex((p) => p.id === pad.id))
      const startTrack = Math.min(Math.max(0, selIdx - 1), Math.max(0, state.pads.length - 4))
      const visiblePads = state.pads.slice(startTrack, startTrack + 4)
      const steps = Math.min(16, state.currentSequenceLength)
      const labelW = 144
      const gridW = W - labelW - 16
      const stepW = gridW / steps
      const locateCol = state.locateStep % steps

      ctx.font = '700 13px "SF Mono", Menlo, Consolas, monospace'
      ctx.textAlign = 'center'
      for (let s = 0; s < steps; s++) {
        const gx = labelW + s * stepW
        const isHead = state.sequencePlayheadStep !== null && (state.sequencePlayheadStep % steps) === s
        const isLoc = s === locateCol
        if (isHead) {
          ctx.fillStyle = pal.lcdInk
          ctx.fillRect(gx + 2, 32, stepW - 4, 13)
          ctx.fillStyle = pal.lcdBg
          ctx.fillText(String(s + 1), gx + stepW / 2, 39)
        } else if (isLoc) {
          ctx.strokeStyle = pal.lcdInk
          ctx.lineWidth = 1.6
          ctx.strokeRect(gx + 2, 31, stepW - 4, 14)
          ctx.fillStyle = pal.lcdInk
          ctx.fillText(String(s + 1), gx + stepW / 2, 39)
        } else {
          ctx.fillStyle = s % 4 === 0 ? pal.lcdInk : pal.lcdInkSoft
          ctx.fillText(String(s + 1), gx + stepW / 2, 39)
        }
      }

      visiblePads.forEach((tp, rowIdx) => {
        const ry = 50 + rowIdx * 27
        const isSel = tp.id === pad.id
        if (isSel) {
          ctx.fillStyle = pal.lcdInk
          ctx.fillRect(10, ry, labelW - 14, 21)
          ctx.fillStyle = pal.lcdBg
        } else {
          ctx.fillStyle = pal.lcdInk
        }
        ctx.textAlign = 'left'
        ctx.fillText(tp.label.slice(0, 11).toUpperCase(), 15, ry + 11)
        const pat = state.currentStepPattern[tp.id] ?? []
        for (let s = 0; s < steps; s++) {
          const gx = labelW + s * stepW + 2
          const gw = stepW - 4
          const on = Boolean(pat[s])
          const isHead = state.sequencePlayheadStep !== null && (state.sequencePlayheadStep % steps) === s
          const isLocSel = isSel && s === locateCol
          if (on) {
            ctx.fillStyle = pal.lcdInk
            ctx.fillRect(gx, ry + 2, gw, 17)
            if (isHead || isLocSel) {
              ctx.fillStyle = pal.lcdBg
              ctx.fillRect(gx + 4, ry + 5, gw - 8, 11)
            }
          } else {
            ctx.strokeStyle = isHead || isLocSel ? pal.lcdInk : pal.lcdInkSoft
            ctx.lineWidth = isHead || isLocSel ? 2.2 : 1.1
            ctx.strokeRect(gx + 1, ry + 3, gw - 2, 15)
          }
        }
      })
      drawSoftKeyBar(['TRIM', 'SEQ', 'MIXER', 'FX', state.canUndoSequence ? 'UNDO' : 'CLEAR', state.isSequencePlaying ? 'STOP' : 'PLAY'], 1, pal)
    } else if (page === 'mixer') {
      const cols = [
        ...bankIds.map((b) => ({
          id: b,
          label: `BANK ${b}`,
          gain: state.bankMixerGains[b],
          muted: state.bankMixerMuted[b],
          soloed: state.bankMixerSoloed[b],
        })),
        { id: 'M', label: 'MAIN', gain: state.masterOutputGain, muted: false, soloed: false },
      ]
      const colW = (W - 28) / cols.length
      cols.forEach((col, i) => {
        const cx = 14 + i * colW + colW / 2
        const barW = 44
        const barH = 82
        const barY = 42
        ctx.strokeStyle = pal.lcdInk
        ctx.lineWidth = 2
        ctx.strokeRect(cx - barW / 2, barY, barW, barH)
        const norm = Math.max(0, Math.min(1, col.gain / (col.id === 'M' ? 1 : 1.5)))
        const fillH = Math.round(norm * (barH - 6))
        ctx.fillStyle = col.muted ? pal.lcdInkSoft : pal.lcdInk
        ctx.fillRect(cx - barW / 2 + 3, barY + barH - 3 - fillH, barW - 6, fillH)
        ctx.font = '700 13px "SF Mono", Menlo, Consolas, monospace'
        ctx.textAlign = 'center'
        ctx.fillStyle = pal.lcdInk
        ctx.fillText(col.label, cx, 138)
        ctx.fillText(col.muted ? '[MUTE]' : col.soloed ? '[SOLO]' : `${Math.round(col.gain * 100)}%`, cx, 154)
      })
      drawSoftKeyBar(['TRIM', 'SEQ', 'MIXER', 'FX', `MUTE ${state.currentBankId}`, 'CLICK'], 2, pal)
    } else {
      const bankFx = state.bankEffects[state.currentBankId]
      const masterFx = state.masterEffect
      ctx.font = '700 16px "SF Mono", Menlo, Consolas, monospace'
      ctx.textAlign = 'left'
      ctx.fillText(`BANK ${state.currentBankId} FX:  ${bankFx.effectId.toUpperCase()} [${bankFx.enabled ? 'ON' : 'OFF'}]`, 16, 52)
      ctx.fillText(`MASTER FX:  ${masterFx.effectId.toUpperCase()} [${masterFx.enabled ? 'ON' : 'OFF'}]`, 16, 84)
      const entries = Object.entries(bankFx.params).slice(0, 3)
      entries.forEach(([key, val], idx) => {
        const y = 108 + idx * 16
        ctx.font = '600 13px "SF Mono", Menlo, Consolas, monospace'
        ctx.fillStyle = pal.lcdInk
        ctx.fillText(key.toUpperCase().slice(0, 12), 16, y + 5)
        ctx.strokeStyle = pal.lcdInk
        ctx.lineWidth = 1.5
        ctx.strokeRect(160, y, 420, 10)
        const frac = Math.max(0.05, Math.min(1, typeof val === 'number' ? (val > 1 ? Math.min(1, val / 100) : val) : 0.5))
        ctx.fillRect(162, y + 2, 416 * frac, 6)
      })
      drawSoftKeyBar(['TRIM', 'SEQ', 'MIXER', 'FX', bankFx.enabled ? 'FX OFF' : 'FX ON', 'REV'], 3, pal)
    }

    // Transient MPC popup banner for immediate feedback (e.g. TAP BPM, SLIDER -> PAN, ERASE PAD, UNDO)
    const bannerText = state.isEraseArmed
      ? 'ERASE: HIT PAD TO CLEAR TRACK (ERASE AGAIN = ALL)'
      : state.lcdToast
    if (bannerText) {
      const bw = Math.min(W - 44, Math.max(280, bannerText.length * 10.5 + 34))
      const bh = 30
      const bx = (W - bw) / 2
      const by = H - 62
      ctx.fillStyle = pal.lcdInk
      ctx.fillRect(bx, by, bw, bh)
      ctx.strokeStyle = pal.lcdBg
      ctx.lineWidth = 2
      ctx.strokeRect(bx + 3, by + 3, bw - 6, bh - 6)
      ctx.fillStyle = pal.lcdBg
      ctx.font = '700 14px "SF Mono", Menlo, Consolas, monospace'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(bannerText.toUpperCase().slice(0, 56), W / 2, by + bh / 2)
    }

    ctx.strokeStyle = 'rgba(0,0,0,0.32)'
    ctx.lineWidth = 7
    ctx.strokeRect(0, 0, W, H)

    texture.needsUpdate = true
  }

  return {
    texture,
    update,
    dispose() {
      texture.dispose()
    },
  }
}
