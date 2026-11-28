import type { BankId } from '../types'

/**
 * 1:1 Akai MPC2000XL Play Surface coordinates in millimeters (mmX: 0..405, mmY: 0..306.8),
 * measured directly from docs/references/mpc2000xl_top_reference.jpg.
 */
export interface KeyDef {
  id: string
  label: string
  subLabel?: string
  x: number
  y: number
  w: number
  h: number
  ledX?: number
  ledY?: number
  style: 'cream' | 'blue' | 'orange' | 'red' | 'fkey'
}

// Top-left Hinged Matte-Black Tilting LCD Pod
export const LCD_POD = {
  x0: 26,
  x1: 199,
  y0: 1.5,
  y1: 67.5,
  cx: 112.5,
  cy: 34.5,
  w: 173,
  h: 66,
  screenW: 114,
  screenH: 29,
  bezelW: 146,
  bezelH: 47,
} as const

// 6 F-Keys aligned directly beneath LCD F1..F6 markings
export const F_KEYS: KeyDef[] = [0, 1, 2, 3, 4, 5].map((i) => ({
  id: `f${i + 1}`,
  label: `F${i + 1}`,
  x: 66 + i * 18.6,
  y: 87.5,
  w: 11.2,
  h: 5.4,
  style: 'fkey',
}))

// Top-right Painted Grey Control Block (aligned identically with DRUMS pad block below)
export const TOP_RIGHT_BLOCK = {
  x0: 223.0,
  x1: 400.2,
  y0: 42.7,
  y1: 104.2,
} as const

// Top-right 2x2 mode keys inside cream inset cards
export const TOP_RIGHT_MODES: KeyDef[] = [
  { id: 'full-level', label: 'FULL LEVEL', subLabel: 'A/a', x: 246, y: 66, w: 13.5, h: 6.2, ledX: 246, ledY: 58.2, style: 'cream' },
  { id: '16-levels', label: '16 LEVELS', subLabel: 'SPACE', x: 274, y: 66, w: 13.5, h: 6.2, ledX: 274, ledY: 58.2, style: 'cream' },
  { id: 'next-seq', label: 'NEXT SEQ', x: 246, y: 94, w: 13.5, h: 6.2, ledX: 246, ledY: 86.2, style: 'cream' },
  { id: 'track-mute', label: 'TRACK MUTE', x: 274, y: 94, w: 13.5, h: 6.2, ledX: 274, ledY: 86.2, style: 'cream' },
]

// Top-right Horizontal Knobs (REC GAIN coral-red cap left, MAIN VOLUME cream cap right)
export const KNOBS = {
  recGain: { id: 'recGain', label: 'REC GAIN', x: 322, y: 63.5, r: 9.8 },
  mainVol: { id: 'mainVol', label: 'MAIN VOLUME', x: 366, y: 63.5, r: 9.8 },
} as const

// Top-right Individual PAD BANK A / B / C / D Buttons
export const BANK_KEYS: (KeyDef & { bankId: BankId })[] = (['A', 'B', 'C', 'D'] as const).map((bankId, i) => ({
  id: `bank-${bankId}`,
  bankId,
  label: bankId,
  x: 300 + i * 26.2,
  y: 94,
  w: 13.8,
  h: 6.2,
  ledX: 300 + i * 26.2,
  ledY: 86.5,
  style: 'cream',
}))

// Right-Side Painted Grey DRUMS Pad Block & 16 Rubber Pads
export const DRUMS_BLOCK = {
  x0: 223.0,
  x1: 400.2,
  y0: 109.4,
  y1: 288.0,
} as const

export const PAD_COLS = [253.5, 291.7, 330.3, 368.5] as const
export const PAD_ROWS = [138.8, 180.0, 220.8, 261.6] as const
export const PAD_SIZE = 32.0 // mm
export const PAD_WELL_SIZE = 34.4 // mm

export interface PadSlotDef {
  padIndex: number // 0..15 -> pad-1..pad-16
  padId: string
  padNumber: number // 1..16
  alphaLegend: string
  col: number
  row: number
  x: number
  y: number
}

const PAD_ALPHA_BY_NUMBER: Record<number, string> = {
  1: 'AB', 2: 'CD', 3: 'EF', 4: 'GH',
  5: 'IJ', 6: 'KL', 7: 'MN', 8: 'OP',
  9: 'QR', 10: 'ST', 11: 'UV', 12: 'WX',
  13: 'YZ', 14: '& #', 15: '- !', 16: '( )',
}

export const PAD_SLOTS: PadSlotDef[] = (() => {
  const slots: PadSlotDef[] = []
  for (let row = 0; row < 4; row++) {
    const logicalRowFromBottom = 3 - row
    for (let col = 0; col < 4; col++) {
      const padIndex = logicalRowFromBottom * 4 + col
      const padNumber = padIndex + 1
      slots.push({
        padIndex,
        padId: `pad-${padNumber}`,
        padNumber,
        alphaLegend: PAD_ALPHA_BY_NUMBER[padNumber],
        col,
        row,
        x: PAD_COLS[col],
        y: PAD_ROWS[row],
      })
    }
  }
  return slots
})()

// Mid-Left 3x4 Cobalt-Blue Numeric / Mode Keypad + Cream SHIFT & ENTER
export const NUMPAD_KEYS: KeyDef[] = [
  { id: 'num-7', label: '7', subLabel: 'MIXER', x: 30, y: 115, w: 12.2, h: 5.5, style: 'blue' },
  { id: 'num-8', label: '8', subLabel: 'OTHER', x: 56, y: 115, w: 12.2, h: 5.5, style: 'blue' },
  { id: 'num-9', label: '9', subLabel: 'MIDI/SYNC', x: 82, y: 115, w: 12.2, h: 5.5, style: 'blue' },
  { id: 'num-4', label: '4', subLabel: 'SAMPLE', x: 30, y: 132, w: 12.2, h: 5.5, style: 'blue' },
  { id: 'num-5', label: '5', subLabel: 'TRIM', x: 56, y: 132, w: 12.2, h: 5.5, style: 'blue' },
  { id: 'num-6', label: '6', subLabel: 'PROGRAM', x: 82, y: 132, w: 12.2, h: 5.5, style: 'blue' },
  { id: 'num-1', label: '1', subLabel: 'SONG', x: 30, y: 149, w: 12.2, h: 5.5, style: 'blue' },
  { id: 'num-2', label: '2', subLabel: 'MISC.', x: 56, y: 149, w: 12.2, h: 5.5, style: 'blue' },
  { id: 'num-3', label: '3', subLabel: 'DISK', x: 82, y: 149, w: 12.2, h: 5.5, style: 'blue' },
  { id: 'shift', label: 'SHIFT', x: 30, y: 166, w: 12.2, h: 5.5, style: 'cream' },
  { id: 'num-0', label: '0', x: 56, y: 166, w: 12.2, h: 5.5, style: 'blue' },
  { id: 'enter', label: 'ENTER', x: 82, y: 166, w: 12.2, h: 5.5, style: 'cream' },
]

// MAIN SCREEN (cream) & iconic bright ORANGE OPEN WINDOW
export const SCREEN_UTILITY_KEYS: KeyDef[] = [
  { id: 'main-screen', label: 'MAIN SCREEN', x: 122, y: 112.5, w: 13.5, h: 6.0, style: 'cream' },
  { id: 'open-window', label: 'OPEN WINDOW', x: 161, y: 112.5, w: 13.5, h: 6.0, style: 'orange' },
]

// Large Matte-Black DATA Wheel
export const DATA_WHEEL = {
  x: 141.0,
  y: 156.6,
  r: 25.5, // 51 mm diameter chunky black wheel
} as const

// Sculpted 4-Quadrant White CURSOR Cluster
export const CURSOR_CENTER = {
  x: 141.0,
  y: 217.5,
  w: 33.5,
  h: 24.5,
} as const

// Lower-Left Framed NOTE VARIATION Slider & AFTER Button
export const SLIDER_ZONE = {
  x0: 12,
  x1: 47,
  y0: 184,
  y1: 288,
  cx: 29.5,
  yTop: 221,
  yBottom: 272,
  yCenter: 246.5,
} as const

export const AFTER_KEY: KeyDef = {
  id: 'after',
  label: 'AFTER',
  subLabel: 'ASSIGN',
  x: 29.5,
  y: 201,
  w: 13.0,
  h: 6.0,
  ledX: 29.5,
  ledY: 193.5,
  style: 'cream',
}

// TAP TEMPO / NOTE REPEAT, UNDO SEQ, ERASE
export const SEQ_EDIT_KEYS: KeyDef[] = [
  { id: 'tap-tempo', label: 'TAP TEMPO', subLabel: 'NOTE REPEAT', x: 82, y: 201, w: 15.2, h: 12.2, style: 'cream' },
  { id: 'undo-seq', label: 'UNDO SEQ', x: 68, y: 229, w: 13.2, h: 6.0, ledX: 68, ledY: 221.5, style: 'cream' },
  { id: 'erase', label: 'ERASE', x: 94, y: 229, w: 13.2, h: 6.0, style: 'cream' },
]

// 5 LOCATE Keys (< STEP >, GO TO, << BAR >>)
export const LOCATE_KEYS: KeyDef[] = [
  { id: 'loc-step-back', label: '<', subLabel: '|<', x: 68, y: 252, w: 13.5, h: 6.0, style: 'cream' },
  { id: 'loc-step-fwd', label: '>', subLabel: '>|', x: 93, y: 252, w: 13.5, h: 6.0, style: 'cream' },
  { id: 'loc-goto', label: 'GO TO', x: 118, y: 252, w: 13.5, h: 6.0, style: 'cream' },
  { id: 'loc-bar-back', label: '<<', subLabel: 'START', x: 143, y: 252, w: 13.5, h: 6.0, style: 'cream' },
  { id: 'loc-bar-fwd', label: '>>', subLabel: 'END', x: 168, y: 252, w: 13.5, h: 6.0, style: 'cream' },
]

// 5 Iconic Transport Keys (red REC & OVER DUB, cream STOP, PLAY, PLAY START)
export const TRANSPORT_KEYS: KeyDef[] = [
  { id: 'rec', label: 'REC', x: 68, y: 281.5, w: 17.2, h: 11.8, ledX: 62.5, ledY: 270.5, style: 'red' },
  { id: 'overdub', label: 'OVER DUB', x: 93, y: 281.5, w: 17.2, h: 11.8, ledX: 87.5, ledY: 270.5, style: 'red' },
  { id: 'stop', label: 'STOP', x: 118, y: 281.5, w: 17.2, h: 11.8, style: 'cream' },
  { id: 'play', label: 'PLAY', x: 143, y: 281.5, w: 17.2, h: 11.8, ledX: 137.5, ledY: 270.5, style: 'cream' },
  { id: 'play-start', label: 'PLAY START', x: 168, y: 281.5, w: 17.2, h: 11.8, style: 'cream' },
]
