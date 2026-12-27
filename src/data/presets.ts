import { ClickEffectStyle, TrailConfig, TrailPreset, TrailStyle } from '../types/trail';

export const DEFAULT_CONFIG: TrailConfig = {
  style: 'ribbon',
  primaryColor: '#22D3EE',
  midColor: '#A78BFA',
  secondaryColor: '#3B82F6',
  colorFlow: 'dual',
  rainbowMode: false,
  trailLength: 18,
  size: 2.6,
  density: 2,
  glow: 14,
  spread: 0.7,
  fadeMs: 360,
  smoothing: 0.62,
  ultraSmooth: true,
  clickEffect: 'shockwave',
  clickSize: 1.0,
  clickBurst: true,
  velocityReactive: true,
  cursorTip: 'system',
  disableWindowsNativeTrail: true,
};

export interface StyleOption {
  id: TrailStyle;
  label: string;
  shortDesc: string;
}

export const TRAIL_STYLES: StyleOption[] = [
  { id: 'ribbon', label: 'Ribbon', shortDesc: 'Tapered neon line with micro sparks' },
  { id: 'comet', label: 'Comet', shortDesc: 'Focused glowing tip and tight tail' },
  { id: 'helix', label: 'Helix', shortDesc: 'Intertwined dual neon ribbons' },
  { id: 'aurora', label: 'Aurora', shortDesc: 'Soft silky layered light veil' },
  { id: 'plasma', label: 'Plasma', shortDesc: 'Dual-tone layered energy strands' },
  { id: 'lightning', label: 'Arc', shortDesc: 'Electric micro filament crackles' },
  { id: 'stars', label: 'Glint', shortDesc: 'Twinkling 4-point star sparkles' },
  { id: 'firefly', label: 'Firefly', shortDesc: 'Soft floating neon dust motes' },
  { id: 'dots', label: 'Beads', shortDesc: 'Evenly spaced minimal glowing dots' },
  { id: 'prism', label: 'Rings', shortDesc: 'Clean echoing pulse rings' },
];

export interface ClickEffectOption {
  id: ClickEffectStyle;
  label: string;
  shortDesc: string;
}

export const CLICK_EFFECTS: ClickEffectOption[] = [
  { id: 'none', label: 'Off', shortDesc: 'No click animation' },
  { id: 'ripple', label: 'Ripple', shortDesc: 'Single smooth neon ring' },
  { id: 'shockwave', label: 'Pulse', shortDesc: 'Double ring flash shockwave' },
  { id: 'sparks', label: 'Sparks', shortDesc: 'Fast radial spark burst' },
  { id: 'starburst', label: 'Glints', shortDesc: 'Spinning 4-point star burst' },
  { id: 'orbit', label: 'Swirl', shortDesc: 'Blooming spiral dot burst' },
];

export interface ColorPalette {
  id: string;
  name: string;
  primary: string;
  mid: string;
  secondary: string;
}

export const COLOR_PALETTES: ColorPalette[] = [
  { id: 'ice-cyan', name: 'Cyan Pulse', primary: '#22D3EE', mid: '#38BDF8', secondary: '#3B82F6' },
  { id: 'mint-volt', name: 'Mint Volt', primary: '#34D399', mid: '#2DD4BF', secondary: '#06B6D4' },
  { id: 'electric-violet', name: 'Violet Sky', primary: '#A78BFA', mid: '#60A5FA', secondary: '#22D3EE' },
  { id: 'neon-orchid', name: 'Neon Orchid', primary: '#E879F9', mid: '#A855F7', secondary: '#6366F1' },
  { id: 'coral-laser', name: 'Sunset Coral', primary: '#FB7185', mid: '#F97316', secondary: '#FBBF24' },
  { id: 'amber-flare', name: 'Warm Amber', primary: '#FBBF24', mid: '#FB923C', secondary: '#EF4444' },
  { id: 'cherry-laser', name: 'Rose Laser', primary: '#F43F5E', mid: '#EC4899', secondary: '#A855F7' },
  { id: 'toxic-lime', name: 'Lime Surge', primary: '#A3E635', mid: '#34D399', secondary: '#06B6D4' },
  { id: 'solar-gold', name: 'Solar Flare', primary: '#FDE047', mid: '#FB923C', secondary: '#FB7185' },
  { id: 'arctic-sky', name: 'Arctic Mist', primary: '#7DD3FC', mid: '#A5B4FC', secondary: '#C084FC' },
  { id: 'crimson-ember', name: 'Crimson Ember', primary: '#EF4444', mid: '#F97316', secondary: '#FDE047' },
  { id: 'pure-ice', name: 'Ice White', primary: '#F1F5F9', mid: '#7DD3FC', secondary: '#38BDF8' },
];

export const BUILTIN_PRESETS: TrailPreset[] = [
  {
    id: 'compact-cyan',
    name: 'Compact Cyan',
    description: 'Crisp short browser-style ribbon with delicate sparks',
    config: { ...DEFAULT_CONFIG },
  },
  {
    id: 'orchid-helix',
    name: 'Orchid Helix',
    description: 'Smooth twisting dual neon strand with spinning star click burst',
    config: {
      style: 'helix',
      primaryColor: '#E879F9',
      midColor: '#A855F7',
      secondaryColor: '#22D3EE',
      colorFlow: 'tri',
      rainbowMode: false,
      trailLength: 20,
      size: 2.3,
      density: 1.5,
      glow: 15,
      spread: 0.6,
      fadeMs: 380,
      smoothing: 0.58,
      ultraSmooth: true,
      clickEffect: 'starburst',
      clickSize: 1.05,
      clickBurst: true,
      velocityReactive: true,
      cursorTip: 'system',
      disableWindowsNativeTrail: true,
    },
  },
  {
    id: 'aurora-silk',
    name: 'Aurora Silk',
    description: 'Translucent tri-tone light veil tuned for silky fast turns',
    config: {
      style: 'aurora',
      primaryColor: '#34D399',
      midColor: '#22D3EE',
      secondaryColor: '#A78BFA',
      colorFlow: 'tri',
      rainbowMode: false,
      trailLength: 22,
      size: 3.1,
      density: 1.4,
      glow: 18,
      spread: 0.65,
      fadeMs: 420,
      smoothing: 0.54,
      ultraSmooth: true,
      clickEffect: 'orbit',
      clickSize: 1.0,
      clickBurst: true,
      velocityReactive: true,
      cursorTip: 'system',
      disableWindowsNativeTrail: true,
    },
  },
  {
    id: 'electric-arc',
    name: 'Electric Arc',
    description: 'Crisp lightning filaments paired with high-energy spark clicks',
    config: {
      style: 'lightning',
      primaryColor: '#38BDF8',
      midColor: '#818CF8',
      secondaryColor: '#E879F9',
      colorFlow: 'dual',
      rainbowMode: false,
      trailLength: 16,
      size: 2.2,
      density: 2.1,
      glow: 17,
      spread: 0.9,
      fadeMs: 320,
      smoothing: 0.68,
      ultraSmooth: true,
      clickEffect: 'sparks',
      clickSize: 1.15,
      clickBurst: true,
      velocityReactive: true,
      cursorTip: 'system',
      disableWindowsNativeTrail: true,
    },
  },
  {
    id: 'starlight-glint',
    name: 'Starlight Glint',
    description: 'Tiny 4-point neon diamonds trailing smoothly behind your cursor',
    config: {
      style: 'stars',
      primaryColor: '#FDE047',
      midColor: '#FB923C',
      secondaryColor: '#FB7185',
      colorFlow: 'tri',
      rainbowMode: false,
      trailLength: 17,
      size: 2.6,
      density: 2.4,
      glow: 14,
      spread: 0.95,
      fadeMs: 440,
      smoothing: 0.62,
      ultraSmooth: true,
      clickEffect: 'starburst',
      clickSize: 1.0,
      clickBurst: true,
      velocityReactive: false,
      cursorTip: 'dot',
      disableWindowsNativeTrail: true,
    },
  },
  {
    id: 'micro-comet',
    name: 'Micro Comet',
    description: 'Ultra-tight glowing head with a feather-light curved tail',
    config: {
      style: 'comet',
      primaryColor: '#38BDF8',
      midColor: '#6366F1',
      secondaryColor: '#A855F7',
      colorFlow: 'dual',
      rainbowMode: false,
      trailLength: 14,
      size: 2.2,
      density: 1.5,
      glow: 16,
      spread: 0.45,
      fadeMs: 280,
      smoothing: 0.66,
      ultraSmooth: true,
      clickEffect: 'shockwave',
      clickSize: 0.95,
      clickBurst: true,
      velocityReactive: true,
      cursorTip: 'dot',
      disableWindowsNativeTrail: true,
    },
  },
  {
    id: 'spectrum-minimal',
    name: 'Soft Spectrum',
    description: 'Smooth shifting color beads with a disciplined short tail',
    config: {
      style: 'dots',
      primaryColor: '#22D3EE',
      midColor: '#A78BFA',
      secondaryColor: '#FB7185',
      colorFlow: 'spectrum',
      rainbowMode: true,
      trailLength: 16,
      size: 2.8,
      density: 1.2,
      glow: 12,
      spread: 0.25,
      fadeMs: 340,
      smoothing: 0.64,
      ultraSmooth: true,
      clickEffect: 'orbit',
      clickSize: 0.95,
      clickBurst: true,
      velocityReactive: true,
      cursorTip: 'system',
      disableWindowsNativeTrail: true,
    },
  },
  {
    id: 'crimson-plasma',
    name: 'Crimson Plasma',
    description: 'Hot rose-to-gold energy strands with crisp ripple pulses',
    config: {
      style: 'plasma',
      primaryColor: '#F43F5E',
      midColor: '#FB923C',
      secondaryColor: '#FDE047',
      colorFlow: 'tri',
      rainbowMode: false,
      trailLength: 20,
      size: 2.6,
      density: 2.0,
      glow: 16,
      spread: 0.65,
      fadeMs: 390,
      smoothing: 0.56,
      ultraSmooth: true,
      clickEffect: 'ripple',
      clickSize: 1.05,
      clickBurst: true,
      velocityReactive: true,
      cursorTip: 'system',
      disableWindowsNativeTrail: true,
    },
  },
];

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const expanded =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(expanded, 16);
  if (Number.isNaN(num)) {
    return { r: 34, g: 211, b: 238 };
  }
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function lerpColor(hexA: string, hexB: string, t: number): { r: number; g: number; b: number } {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const clamped = Math.max(0, Math.min(1, t));
  return {
    r: Math.round(a.r + (b.r - a.r) * clamped),
    g: Math.round(a.g + (b.g - a.g) * clamped),
    b: Math.round(a.b + (b.b - a.b) * clamped),
  };
}

export function lerpTriColor(
  hexA: string,
  hexMid: string,
  hexB: string,
  t: number
): { r: number; g: number; b: number } {
  const clamped = Math.max(0, Math.min(1, t));
  if (clamped < 0.5) {
    return lerpColor(hexA, hexMid, clamped * 2);
  }
  return lerpColor(hexMid, hexB, (clamped - 0.5) * 2);
}

export function hslToRgb(h: number, s: number, l: number): { r: number; g: number; b: number } {
  const hn = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = l - c / 2;
  let r1 = 0;
  let g1 = 0;
  let b1 = 0;
  if (hn < 60) [r1, g1, b1] = [c, x, 0];
  else if (hn < 120) [r1, g1, b1] = [x, c, 0];
  else if (hn < 180) [r1, g1, b1] = [0, c, x];
  else if (hn < 240) [r1, g1, b1] = [0, x, c];
  else if (hn < 300) [r1, g1, b1] = [x, 0, c];
  else [r1, g1, b1] = [c, 0, x];
  return {
    r: Math.round((r1 + m) * 255),
    g: Math.round((g1 + m) * 255),
    b: Math.round((b1 + m) * 255),
  };
}

export function rgba(rgb: { r: number; g: number; b: number }, alpha: number): string {
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}
