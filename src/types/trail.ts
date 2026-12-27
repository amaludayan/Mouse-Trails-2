export type TrailStyle =
  | 'ribbon'
  | 'comet'
  | 'firefly'
  | 'dots'
  | 'prism'
  | 'plasma'
  | 'aurora'
  | 'lightning'
  | 'stars'
  | 'helix';

export type ClickEffectStyle =
  | 'none'
  | 'ripple'
  | 'sparks'
  | 'starburst'
  | 'shockwave'
  | 'orbit';

export type ColorFlowMode = 'dual' | 'tri' | 'spectrum';

export type BackgroundMode = 'obsidian' | 'dot-grid' | 'win11-mockup' | 'light';

export type CursorTipMode = 'system' | 'dot' | 'ring';

export type ActiveView = 'playground' | 'presets' | 'guide';

export interface TrailConfig {
  style: TrailStyle;
  primaryColor: string;
  midColor: string;
  secondaryColor: string;
  colorFlow: ColorFlowMode;
  rainbowMode: boolean;
  /** Compactness / length: number of control points (8 - 45) */
  trailLength: number;
  /** Core width / particle radius in px (1.2 - 7) */
  size: number;
  /** Particles emitted per movement step (0 - 5) */
  density: number;
  /** Glow blur strength (0 - 28) */
  glow: number;
  /** Particle outward spread / drift speed (0 - 2.5) */
  spread: number;
  /** Fade duration factor in ms (180 - 950) */
  fadeMs: number;
  /** Path smoothing lerp factor (0.25 - 0.92, lower = silkier lag, higher = tighter snap) */
  smoothing: number;
  /** Ultra-smooth spline subdivision for hairpin / rapid direction changes */
  ultraSmooth: boolean;
  /** Selected click effect */
  clickEffect: ClickEffectStyle;
  /** Click effect scale (0.5 - 1.8) */
  clickSize: number;
  /** Legacy flag synced with clickEffect !== 'none' */
  clickBurst: boolean;
  /** Subtle velocity scaling */
  velocityReactive: boolean;
  /** Cursor tip appearance while trail is active */
  cursorTip: CursorTipMode;
  /** Disable Windows 11 built-in mouse trail in exported script */
  disableWindowsNativeTrail: boolean;
}

export interface TrailPreset {
  id: string;
  name: string;
  description: string;
  config: TrailConfig;
  isCustom?: boolean;
}

export interface ToastMessage {
  id: number;
  text: string;
}
