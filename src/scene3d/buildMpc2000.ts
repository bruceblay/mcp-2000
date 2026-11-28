import * as THREE from 'three'
import { buildMainBody } from './sections/buildMainBody'
import { buildPlaySurface } from './sections/buildPlaySurface'
import { buildRearPanel } from './sections/buildRearPanel'
import type { Mpc3DCallbacks, Mpc3DState, MpcTheme } from './types'

export interface Mpc2000Rig {
  group: THREE.Group
  update: (state: Mpc3DState, dt: number, now: number) => void
  setPressed: (keyId: string, down: boolean) => void
  setPadPressed: (padId: string, down: boolean) => void
  applyTheme: (theme: MpcTheme) => void
  dispose: () => void
}

/**
 * Complete 1:1 Akai MPC2000XL digital replica assembled from modular sections:
 *  - Section 1: Main Body & Sculpted Front Enclosure (buildMainBody.ts)
 *  - Section 2: 1:1 Rear Panel I/O & Silkscreen (buildRearPanel.ts)
 *  - Sections 3-6: Complete Interactive Play Surface (buildPlaySurface.ts)
 */
export function buildMpc2000(
  initialTheme: MpcTheme,
  getState: () => Mpc3DState,
  getCallbacks: () => Mpc3DCallbacks,
): Mpc2000Rig {
  const group = new THREE.Group()
  group.name = 'mpc-2000xl'

  let floppyBlinkUntil = 0

  const body = buildMainBody(initialTheme, () => {
    if (!getState().isPoweredOn) return
    floppyBlinkUntil = performance.now() + 900
    getCallbacks().onExportKit()
  })
  const rear = buildRearPanel(() => {
    getCallbacks().onTogglePower()
  })
  const playSurface = buildPlaySurface(initialTheme, getState, getCallbacks)

  body.rearGroup.add(rear.group)
  body.panelGroup.add(playSurface.group)
  group.add(body.group)

  let lastBankId = getState().currentBankId

  const update = (state: Mpc3DState, dt: number, now: number) => {
    body.applyTheme(state.theme)
    rear.setPoweredOn(state.isPoweredOn)
    playSurface.update(state, dt, now)

    if (state.currentBankId !== lastBankId) {
      lastBankId = state.currentBankId
      floppyBlinkUntil = now + 260
    }
    if (!state.isPoweredOn) {
      body.setFloppyLed(0)
    } else if (now < state.bootSplashUntil) {
      body.setFloppyLed(Math.sin(now * 0.025) > 0 ? 2.4 : 0.1)
    } else {
      body.setFloppyLed(now < floppyBlinkUntil ? 2.4 : 0.05)
    }
  }

  return {
    group,
    update,
    setPressed: playSurface.setPressed,
    setPadPressed: playSurface.setPadPressed,
    applyTheme(theme: MpcTheme) {
      body.applyTheme(theme)
      playSurface.applyTheme(theme)
    },
    dispose() {
      playSurface.dispose()
      rear.dispose()
      body.dispose()
    },
  }
}
