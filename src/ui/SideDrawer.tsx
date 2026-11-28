import { useEffect } from 'react'
import { PROP_CATALOG, type PlacedProp, type PropId } from './deskProps'
import { HAND_STYLES, type HandStyle } from './handRender'
import type { HandStatus } from './HandTracker'
import { IS_PHONE } from './phone'

export type SurfaceMode = 'studio' | 'wood'

const HAND_STYLE_KEY = 'mcp2000:handStyle.v2'
const HAND_STYLE_IDS = new Set<string>(HAND_STYLES.map((s) => s.id))

export function readHandStyle(): HandStyle {
  try {
    const requested = new URLSearchParams(window.location.search).get('handStyle')
    if (requested && HAND_STYLE_IDS.has(requested)) return requested as HandStyle
    const v = window.localStorage.getItem(HAND_STYLE_KEY)
    return v && HAND_STYLE_IDS.has(v) ? (v as HandStyle) : 'goblin'
  } catch {
    return 'goblin'
  }
}

export function saveHandStyle(style: HandStyle) {
  try {
    window.localStorage.setItem(HAND_STYLE_KEY, style)
  } catch {}
}

interface Props {
  open: boolean
  onToggle: () => void
  onClose: () => void
  viewMode: '2d' | '3d'
  onViewMode: (v: '2d' | '3d') => void
  isBlueTheme: boolean
  onBlueTheme: (blue: boolean) => void
  surface: SurfaceMode
  onSurface: (s: SurfaceMode) => void
  handTrack: boolean
  onHandTrack: (on: boolean) => void
  handStyle: HandStyle
  onHandStyle: (s: HandStyle) => void
  handStatus: HandStatus
  propsOn: boolean
  onPropsOn: (on: boolean) => void
  deskProps: PlacedProp[]
  onToggleProp: (id: PropId) => void
  onScatterProps: () => void
  onClearProps: () => void
  midiSupported: boolean
  midiConnected: boolean
  midiInputCount: number
  onEnableMidi: () => void
  shareStatus: 'idle' | 'uploading' | 'creating' | 'done' | 'error'
  onShare: () => void
  onOpenAssistant: () => void
}

export function SideDrawer({
  open,
  onToggle,
  onClose,
  viewMode,
  onViewMode,
  isBlueTheme,
  onBlueTheme,
  surface,
  onSurface,
  handTrack,
  onHandTrack,
  handStyle,
  onHandStyle,
  handStatus,
  propsOn,
  onPropsOn,
  deskProps,
  onToggleProp,
  onScatterProps,
  onClearProps,
  midiSupported,
  midiConnected,
  midiInputCount,
  onEnableMidi,
  shareStatus,
  onShare,
  onOpenAssistant,
}: Props) {
  const isPhone = IS_PHONE

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const activeIds = new Set(deskProps.map((p) => p.id))
  const isDarkCanvas = (viewMode === '3d' && (surface === 'wood' || isBlueTheme)) || (viewMode === '2d' && isBlueTheme)

  return (
    <>
      <button
        type="button"
        className={`menu-toggle ${isDarkCanvas ? 'dark' : 'light'}`}
        aria-label="menu"
        aria-expanded={open}
        aria-controls="side-drawer"
        onClick={onToggle}
      >
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
          <line x1="3" y1="7" x2="21" y2="7" />
          <line x1="3" y1="12" x2="21" y2="12" />
          <line x1="3" y1="17" x2="21" y2="17" />
        </svg>
      </button>

      <div className={`drawer-backdrop ${open ? 'open' : ''}`} onClick={onClose} aria-hidden="true" />

      <aside id="side-drawer" className={`drawer ${open ? 'open' : ''}`} aria-label="studio settings" aria-hidden={!open}>
        <div className="drawer-head">
          <span className="drawer-brand">MPC2000XL</span>
          <button type="button" className="drawer-close" aria-label="close" onClick={onClose}>
            ×
          </button>
        </div>

        <div className="drawer-section">
          <p className="drawer-label">layout</p>

          <div className="drawer-row">
            <span className="drawer-row-label">view</span>
            <div className="seg-control" role="group" aria-label="view mode">
              <button
                type="button"
                className={viewMode === '2d' ? 'on' : ''}
                aria-pressed={viewMode === '2d'}
                onClick={() => onViewMode('2d')}
              >
                2D
              </button>
              <button
                type="button"
                className={viewMode === '3d' ? 'on' : ''}
                aria-pressed={viewMode === '3d'}
                onClick={() => onViewMode('3d')}
              >
                3D
              </button>
            </div>
          </div>

          <div className="drawer-row">
            <span className="drawer-row-label">chassis</span>
            <div className="seg-control" role="group" aria-label="chassis color">
              <button
                type="button"
                className={!isBlueTheme ? 'on' : ''}
                aria-pressed={!isBlueTheme}
                onClick={() => onBlueTheme(false)}
              >
                beige
              </button>
              <button
                type="button"
                className={isBlueTheme ? 'on' : ''}
                aria-pressed={isBlueTheme}
                onClick={() => onBlueTheme(true)}
              >
                blue
              </button>
            </div>
          </div>

          {viewMode === '3d' && (
            <div className="drawer-row">
              <span className="drawer-row-label">surface</span>
              <div className="seg-control" role="group" aria-label="surface">
                <button
                  type="button"
                  className={surface === 'studio' ? 'on' : ''}
                  aria-pressed={surface === 'studio'}
                  onClick={() => onSurface('studio')}
                >
                  studio
                </button>
                <button
                  type="button"
                  className={surface === 'wood' ? 'on' : ''}
                  aria-pressed={surface === 'wood'}
                  onClick={() => onSurface('wood')}
                >
                  wood
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="drawer-section drawer-divider">
          <p className="drawer-label">controls</p>

          {!isPhone && (
            <>
              <label className="drawer-toggle flush">
                <span className="drawer-row-label">hand tracking</span>
                <input
                  type="checkbox"
                  checked={handTrack}
                  tabIndex={open ? 0 : -1}
                  onChange={(e) => onHandTrack(e.target.checked)}
                />
                <span className="drawer-switch" aria-hidden="true" />
              </label>

              <label className="drawer-row drawer-select-row">
                <span className="drawer-row-label">hand style</span>
                <select
                  className="drawer-select"
                  value={handStyle}
                  tabIndex={open ? 0 : -1}
                  onChange={(e) => onHandStyle(e.target.value as HandStyle)}
                >
                  {HAND_STYLES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </label>

              {handStatus.state === 'loading' && <p className="drawer-note">starting webcam &amp; MediaPipe…</p>}
              {handStatus.state === 'active' && (
                <p className="drawer-note">
                  tracking {handStatus.hands} {handStatus.hands === 1 ? 'hand' : 'hands'}
                  {handStatus.meshUnavailable
                    ? ' · 3D hands didn’t load, reload the page for them'
                    : handStatus.illustratedFallback
                      ? ' · using 2D fallback'
                      : ''}
                </p>
              )}
              {handStatus.state === 'error' && handStatus.error && (
                <p className="drawer-note error">{handStatus.error}</p>
              )}
            </>
          )}

          {midiSupported && (
            <div className={isPhone ? '' : 'drawer-midi-block'}>
              {midiConnected ? (
                <p className="sp-status">
                  <span className="sp-dot midi" aria-hidden="true" />
                  <span>
                    MIDI ready{midiInputCount > 0 ? ` · ${midiInputCount} device${midiInputCount === 1 ? '' : 's'}` : ''}
                  </span>
                </p>
              ) : (
                <button type="button" className="drawer-cta" onClick={onEnableMidi}>
                  connect MIDI controller
                </button>
              )}
            </div>
          )}
        </div>

        {viewMode === '3d' && !isPhone && (
          <div className="drawer-section drawer-divider">
            <div className="drawer-section-head">
              <p className="drawer-label">desk</p>
              <div className="drawer-mini-actions">
                <button
                  type="button"
                  className="drawer-link"
                  onClick={onScatterProps}
                  disabled={!propsOn || deskProps.length === 0}
                >
                  scatter
                </button>
                <button
                  type="button"
                  className="drawer-link"
                  onClick={onClearProps}
                  disabled={!propsOn || deskProps.length === 0}
                >
                  clear
                </button>
              </div>
            </div>

            <label className="drawer-toggle flush">
              <span className="drawer-row-label">desk items</span>
              <input type="checkbox" checked={propsOn} onChange={(e) => onPropsOn(e.target.checked)} />
              <span className="drawer-switch" aria-hidden="true" />
            </label>

            {propsOn && (
              <>
                <div className="prop-picker" role="group" aria-label="desk items">
                  {PROP_CATALOG.map((p) => {
                    const on = activeIds.has(p.id)
                    return (
                      <button
                        key={p.id}
                        type="button"
                        className={`prop-chip ${on ? 'on' : ''}`}
                        aria-pressed={on}
                        onClick={() => onToggleProp(p.id)}
                      >
                        <img src={p.image} alt="" />
                        <span>{p.label}</span>
                      </button>
                    )
                  })}
                </div>
                <p className="drawer-note">
                  drag items onto the desk or MPC · scroll to rotate · click dice to roll · click wall switch for night mode
                </p>
              </>
            )}
          </div>
        )}

        <div className="drawer-section drawer-divider">
          <p className="drawer-label">project</p>
          <div className="drawer-action-stack">
            <button
              type="button"
              className="drawer-cta"
              onClick={onShare}
              disabled={shareStatus === 'uploading' || shareStatus === 'creating'}
            >
              {shareStatus === 'idle' && 'share project'}
              {shareStatus === 'uploading' && 'uploading…'}
              {shareStatus === 'creating' && 'creating link…'}
              {shareStatus === 'done' && 'link copied!'}
              {shareStatus === 'error' && 'share failed — retry'}
            </button>
            <button
              type="button"
              className="drawer-cta"
              onClick={() => {
                onClose()
                onOpenAssistant()
              }}
            >
              assistant &amp; help
            </button>
          </div>
        </div>
      </aside>
    </>
  )
}
