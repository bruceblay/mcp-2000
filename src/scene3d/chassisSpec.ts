import type { MpcTheme } from './types'

/**
 * 1:1 Akai MPC2000XL physical dimensions measured directly from the 5 reference photos:
 *   docs/references/mpc2000xl_{top,front,side,right,back}_reference.jpg
 * Official specs: 405 mm (W) x 331 mm (D), rear metal chassis height 92.5 mm (+3.5 mm feet).
 * World scale: 1 world unit = 10 mm.
 */
export const UNIT = 0.1

export const MPC_W_MM = 405.0
export const MPC_D_MM = 331.0
export const MPC_REAR_BODY_H_MM = 92.5
export const MPC_FOOT_H_MM = 3.5

export const MPC_W = MPC_W_MM * UNIT // 40.50
export const MPC_D = MPC_D_MM * UNIT // 33.10
export const MPC_FOOT_H = MPC_FOOT_H_MM * UNIT // 0.35

// World Z coordinates (rear = -Z, front = +Z)
export const Z_REAR = -MPC_D / 2 // -16.55
export const Z_REAR_CHAMFER = Z_REAR + 0.85 // -15.70 (top-rear chamfer crease)
export const Z_FRONT_CREASE = 14.70 // Where slanted top play deck meets the front molded bezel
export const Z_FRONT_NOSE = MPC_D / 2 // +16.55

// World Y coordinates (floor = 0)
export const Y_BOTTOM = MPC_FOOT_H // 0.35
export const Y_REAR_TOP = Y_BOTTOM + MPC_REAR_BODY_H_MM * UNIT // 9.60
export const Y_REAR_SHOULDER = Y_REAR_TOP - 0.58 // 9.02 (rear top chamfer edge)
export const Y_REAR_FLANGE_BOT = Y_REAR_SHOULDER - 0.95 // 8.07 (top beige lip on rear panel)
export const Y_FRONT_CREASE = 5.45 // 54.5 mm front top crease (~7.7 deg sleek MPC2000XL slope)
export const Y_FRONT_BROW_BOT = 4.42 // Bottom of angled top brow
export const Y_FRONT_LIP_BOT = 3.48 // Bottom of vertical front nose strip (overhang above floppy recess)

// Slanted top play-surface plane (from Z_REAR_CHAMFER to Z_FRONT_CREASE)
const DZ_DECK = Z_FRONT_CREASE - Z_REAR_CHAMFER // 30.40
const DY_DECK = Y_REAR_TOP - Y_FRONT_CREASE // 4.15
export const DECK_SLOPE_LEN = Math.hypot(DZ_DECK, DY_DECK) // 30.68 (306.8 mm flat play surface)
export const DECK_SLOPE_RAD = Math.atan2(DY_DECK, DZ_DECK) // ~7.77 deg
export const DECK_CENTER_Y = (Y_REAR_TOP + Y_FRONT_CREASE) / 2 // 7.525
export const DECK_CENTER_Z = (Z_REAR_CHAMFER + Z_FRONT_CREASE) / 2 // -0.50

// Rear dark steel plate dimensions (measured directly from mpc2000xl_back_reference.jpg)
export const REAR_PLATE_W = 39.0 // 390 mm (7.5 mm beige folded side tabs each side)
export const REAR_PLATE_H = Y_REAR_FLANGE_BOT - (Y_BOTTOM + 0.22) // 7.50 (75 mm recessed dark plate)
export const REAR_PLATE_CENTER_Y = Y_BOTTOM + 0.22 + REAR_PLATE_H / 2

// Play-surface local mm helpers (x: 0..405 left->right, y: 0..306.8 rear->front)
export const DECK_W_MM = MPC_W_MM
export const DECK_D_MM = DECK_SLOPE_LEN / UNIT
export const deckX = (mmX: number) => (mmX - DECK_W_MM / 2) * UNIT
export const deckZ = (mmY: number) => (mmY - DECK_D_MM / 2) * UNIT

export interface ChassisPalette {
  shellHex: number
  browHex: number
  recessValanceHex: number
  lowerFasciaHex: number
  bottomPanHex: number
  rearPlateHex: number
  floppyBezelHex: number
  floppyEjectHex: number
  akaiFrontInk: string
  sceneBg: string
  surroundHex: string
}

/**
 * Authentic Akai MPC2000XL finishes sampled from the 5 reference photographs:
 * - 'beige': Classic warm vintage MPC2000XL cream-beige powder-coated steel
 * - 'blue':  MPC2000XL SE studio navy-blue steel
 */
export function getChassisPalette(theme: MpcTheme): ChassisPalette {
  if (theme === 'blue') {
    return {
      shellHex: 0x293e61,
      browHex: 0x253859,
      recessValanceHex: 0x1b2942,
      lowerFasciaHex: 0x243656,
      bottomPanHex: 0x151b26,
      rearPlateHex: 0x202328,
      floppyBezelHex: 0x222c3e,
      floppyEjectHex: 0x2c394f,
      akaiFrontInk: '#c8b66c',
      sceneBg: '#222d3f',
      surroundHex: '#1d2738',
    }
  }
  return {
    shellHex: 0xdcd6c7,
    browHex: 0xd6d0c0,
    recessValanceHex: 0xc2bdb0,
    lowerFasciaHex: 0xd3cdbd,
    bottomPanHex: 0x3b3c3f,
    rearPlateHex: 0x292b2e,
    floppyBezelHex: 0xe3dfd2,
    floppyEjectHex: 0xd8d3c5,
    akaiFrontInk: '#878b8e',
    sceneBg: '#dfdad0',
    surroundHex: '#d5d0c5',
  }
}
