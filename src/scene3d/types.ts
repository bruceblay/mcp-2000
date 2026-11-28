import * as THREE from 'three'
import type { Pad } from '../mock-kit'
import type { BankId, EffectChainState, PadPlaybackSetting, WorkView } from '../types'

export type MpcTheme = 'beige' | 'blue'

export type MpcLcdPage = 'sample' | 'sequence' | 'mixer' | 'effects'

export type SliderAssignMode = 'tune' | 'level' | 'pan' | 'start'

export type NoteRepeatRate = 'off' | '1/8' | '1/16' | '1/16T' | '1/32'

export type ControlAction =
  | {
      kind: 'pad'
      padId: string
      padIndex: number
      label: string
      onDown: (velocity?: number) => void
      onUp: () => void
    }
  | {
      kind: 'button'
      keyId: string
      label: string
      onDown: () => void
      onUp?: () => void
    }
  | {
      kind: 'knob'
      label: string
      min: number
      max: number
      getValue: () => number
      setValue: (v: number) => void
      onReset?: () => void
    }
  | {
      kind: 'fader'
      label: string
      getRange: () => { min: number; max: number; step?: number }
      getValue: () => number
      setValue: (v: number) => void
      onReset?: () => void
    }
  | {
      kind: 'wheel'
      label: string
      onStep: (delta: number) => void
    }
  | {
      kind: 'lcd'
      label: string
      onClickUv: (u: number, v: number) => void
      onWheel: (deltaY: number) => void
    }

export interface Mpc3DState {
  theme: MpcTheme
  currentBankId: BankId
  pads: Pad[]
  selectedPad: Pad
  selectedPadSettings: PadPlaybackSetting
  activePadIds: string[]
  sequenceTempo: number
  isSequencePlaying: boolean
  isRecordArmed: boolean
  isMetronomeEnabled: boolean
  isPerformanceRecording: boolean
  sequencePlayheadStep: number | null
  currentSequenceLength: number
  currentStepPattern: Record<string, boolean[]>
  activeSequenceIndex: number
  sequenceCount: number
  canUndoSequence: boolean
  masterOutputGain: number
  bankMixerGains: Record<BankId, number>
  bankMixerMuted: Record<BankId, boolean>
  bankMixerSoloed: Record<BankId, boolean>
  bankEffects: Record<BankId, EffectChainState>
  masterEffect: EffectChainState
  workView: WorkView | null
  isChromaticModeActive: boolean
  editorPlayheadFraction: number | null
  selectedPadPeaks: Float32Array | null
  // Pass 1 & Pass 3 real MPC2000XL hardware states
  isPoweredOn: boolean
  bootSplashUntil: number
  sliderAssign: SliderAssignMode
  is16LevelsOn: boolean
  sixteenLevelsPadId: string | null
  isFullLevelOn: boolean
  noteRepeatRate: NoteRepeatRate
  isNoteRepeatLatched: boolean
  isEraseArmed: boolean
  isShiftHeld: boolean
  locateStep: number
  lcdToast: string | null
}

export interface Mpc3DCallbacks {
  onTriggerPad: (padId: string, options?: { velocity?: number; padIndex?: number }) => void
  onReleasePad: (padId: string, options?: { padIndex?: number }) => void
  onSelectPad: (padId: string) => void
  onSwitchBank: (bankId: BankId) => void
  onTogglePlay: () => void
  onPlayStart: () => void
  onStop: () => void
  onToggleRecordArm: () => void
  onTogglePerformanceRecording: () => void
  onToggleMetronome: () => void
  onChangeTempo: (bpm: number) => void
  onChangeMasterGain: (gain: number) => void
  onChangePadGain: (padId: string, gain: number) => void
  onChangePadPan: (padId: string, pan: number) => void
  onChangePadStartTrim: (padId: string, startFraction: number) => void
  onChangeSemitone: (padId: string, semitone: number) => void
  onTogglePadReverse: (padId: string) => void
  onCyclePlaybackMode: (padId: string) => void
  onToggleChromaticMode: () => void
  onSetWorkView: (view: WorkView) => void
  onToggleStep: (padId: string, stepIndex: number) => void
  onClearSequence: () => void
  onErasePadSequence: (padId: string) => void
  onUndoSequence: () => void
  onNextSequence: (forceNew?: boolean) => void
  onCycleSequenceLength: () => void
  onLocateStart: () => void
  onToggleBankMute: (bankId: BankId) => void
  onToggleBankEffect: (bankId: BankId) => void
  onExportKit: () => void
  onTogglePower: () => void
  onCycleSliderAssign: () => void
  onToggle16Levels: () => void
  onToggleFullLevel: () => void
  onTapTempoDown: () => void
  onTapTempoUp: () => void
  onCycleNoteRepeatRate: () => void
  onToggleEraseArmed: () => void
  onSetShiftHeld: (held: boolean) => void
  onStepLocate: (delta: number) => void
  onShowToast: (msg: string) => void
}

/**
 * Tag a mesh and all descendants with an interactive control action
 * picked up by the Mpc3DScene raycaster.
 */
export function tagControl(obj: THREE.Object3D, action: ControlAction) {
  obj.traverse((child) => {
    child.userData.control = action
  })
}

/**
 * Creates a rounded flat rectangle lying in the XZ plane (normal = +Y)
 * with exact planar UVs matching a top-down 2D canvas of size (w, d):
 *   u = 0 at -w/2, u = 1 at +w/2
 *   v = 1 at -d/2 (top of canvas), v = 0 at +d/2 (bottom of canvas)
 */
export function createRoundedTopPlane(
  w: number,
  d: number,
  r: number,
  curveSegments = 8,
  uvW = w,
  uvD = d,
): THREE.BufferGeometry {
  const hw = w / 2
  const hd = d / 2
  const cr = Math.min(r, hw * 0.995, hd * 0.995)
  const shape = new THREE.Shape()
  shape.moveTo(-hw + cr, -hd)
  shape.lineTo(hw - cr, -hd)
  shape.absarc(hw - cr, -hd + cr, cr, -Math.PI / 2, 0, false)
  shape.lineTo(hw, hd - cr)
  shape.absarc(hw - cr, hd - cr, cr, 0, Math.PI / 2, false)
  shape.lineTo(-hw + cr, hd)
  shape.absarc(-hw + cr, hd - cr, cr, Math.PI / 2, Math.PI, false)
  shape.lineTo(-hw, -hd + cr)
  shape.absarc(-hw + cr, -hd + cr, cr, Math.PI, Math.PI * 1.5, false)

  const geom = new THREE.ShapeGeometry(shape, curveSegments)
  const pos = geom.attributes.position
  const uvs = new Float32Array(pos.count * 2)
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    uvs[i * 2] = (x + uvW / 2) / uvW
    uvs[i * 2 + 1] = (y + uvD / 2) / uvD
  }
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2))
  geom.rotateX(-Math.PI / 2)
  geom.computeVertexNormals()
  return geom
}
