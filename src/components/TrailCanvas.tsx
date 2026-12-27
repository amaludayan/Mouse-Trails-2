import { useEffect, useRef } from 'react';
import { BackgroundMode, TrailConfig } from '../types/trail';
import { hslToRgb, lerpColor, lerpTriColor, rgba } from '../data/presets';

interface TrailPoint {
  x: number;
  y: number;
  age: number;
  life: number;
  hue: number;
  speed: number;
}

interface SmoothNode {
  x: number;
  y: number;
  age: number;
  life: number;
  hue: number;
  speed: number;
  t: number; // 0 = tail, 1 = head
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  rgb: { r: number; g: number; b: number };
  shape: 'dot' | 'ring' | 'spark' | 'star' | 'streak';
  grow?: number;
  rot?: number;
  rotSpeed?: number;
  orbitSpin?: number;
}

interface ClickRipple {
  x: number;
  y: number;
  age: number;
  life: number;
  maxRadius: number;
  rgb: { r: number; g: number; b: number };
  kind: 'ripple' | 'shockwave';
}

interface TrailCanvasProps {
  config: TrailConfig;
  enabled: boolean;
  backgroundMode: BackgroundMode;
  clearSignal: number;
  onUserInteract?: () => void;
}

const MAX_PARTICLES = 520;
const MAX_RIPPLES = 20;

/**
 * Centripetal Catmull-Rom interpolation between p1 and p2 using p0 and p3.
 * Alpha = 0.5 guarantees zero cusps and zero overshooting loops during rapid hairpin reversals.
 */
function catmullRomCentripetal(
  p0: { x: number; y: number },
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  p3: { x: number; y: number },
  t: number
): { x: number; y: number } {
  const distPow = (a: { x: number; y: number }, b: { x: number; y: number }) => {
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    return Math.max(0.001, Math.pow(d, 0.5));
  };

  const t0 = 0;
  const t1 = t0 + distPow(p0, p1);
  const t2 = t1 + distPow(p1, p2);
  const t3 = t2 + distPow(p2, p3);
  const tt = t1 + t * (t2 - t1);

  const lerpPt = (
    a: { x: number; y: number },
    b: { x: number; y: number },
    ta: number,
    tb: number
  ) => {
    const denom = tb - ta || 1;
    const w1 = (tb - tt) / denom;
    const w2 = (tt - ta) / denom;
    return { x: w1 * a.x + w2 * b.x, y: w1 * a.y + w2 * b.y };
  };

  const a1 = lerpPt(p0, p1, t0, t1);
  const a2 = lerpPt(p1, p2, t1, t2);
  const a3 = lerpPt(p2, p3, t2, t3);
  const b1 = lerpPt(a1, a2, t0, t2);
  const b2 = lerpPt(a2, a3, t1, t3);
  return lerpPt(b1, b2, t1, t2);
}

/**
 * Generates an ultra-smooth subdivided path from raw trail points.
 * Adds extra curve points adaptively when moving fast or turning sharply.
 */
function buildSmoothPath(points: TrailPoint[], ultraSmooth: boolean): SmoothNode[] {
  const n = points.length;
  if (n < 2) return [];

  if (!ultraSmooth || n < 3) {
    return points.map((p, i) => ({
      x: p.x,
      y: p.y,
      age: p.age,
      life: p.life,
      hue: p.hue,
      speed: p.speed,
      t: i / (n - 1),
    }));
  }

  const out: SmoothNode[] = [];
  const totalSegs = n - 1;

  for (let i = 0; i < totalSegs; i++) {
    const p1 = points[i];
    const p2 = points[i + 1];
    const p0 = i > 0 ? points[i - 1] : { x: p1.x - (p2.x - p1.x), y: p1.y - (p2.y - p1.y) };
    const p3 =
      i + 2 < n ? points[i + 2] : { x: p2.x + (p2.x - p1.x), y: p2.y + (p2.y - p1.y) };

    const segDist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    // Detect sharp direction change to add extra interpolation steps on hairpin turns
    const v1x = p1.x - p0.x;
    const v1y = p1.y - p0.y;
    const v2x = p2.x - p1.x;
    const v2y = p2.y - p1.y;
    const l1 = Math.hypot(v1x, v1y) || 1;
    const l2 = Math.hypot(v2x, v2y) || 1;
    const dot = (v1x * v2x + v1y * v2y) / (l1 * l2);
    const turnFactor = dot < 0.5 ? 2 : 1;

    const steps = Math.max(
      2,
      Math.min(10, Math.ceil((segDist / 6.5) * turnFactor))
    );

    for (let s = 0; s < steps; s++) {
      const lt = s / steps;
      const pt = catmullRomCentripetal(p0, p1, p2, p3, lt);
      out.push({
        x: pt.x,
        y: pt.y,
        age: p1.age + (p2.age - p1.age) * lt,
        life: p1.life + (p2.life - p1.life) * lt,
        hue: p1.hue + (p2.hue - p1.hue) * lt,
        speed: p1.speed + (p2.speed - p1.speed) * lt,
        t: (i + lt) / totalSegs,
      });
    }
  }

  const last = points[n - 1];
  out.push({
    x: last.x,
    y: last.y,
    age: last.age,
    life: last.life,
    hue: last.hue,
    speed: last.speed,
    t: 1,
  });
  return out;
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  outerR: number,
  rotation: number
) {
  const innerR = outerR * 0.28;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const ang = (Math.PI / 4) * i;
    const px = Math.cos(ang) * r;
    const py = Math.sin(ang) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function TrailCanvas({
  config,
  enabled,
  backgroundMode,
  clearSignal,
  onUserInteract,
}: TrailCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const configRef = useRef<TrailConfig>(config);
  const enabledRef = useRef<boolean>(enabled);
  const bgRef = useRef<BackgroundMode>(backgroundMode);
  const onInteractRef = useRef(onUserInteract);

  const stateRef = useRef({
    points: [] as TrailPoint[],
    particles: [] as Particle[],
    ripples: [] as ClickRipple[],
    // Raw pointer samples captured between frames (supports 1000Hz polling via getCoalescedEvents)
    rawQueue: [] as { x: number; y: number }[],
    targetX: 0,
    targetY: 0,
    smoothX: 0,
    smoothY: 0,
    velX: 0,
    velY: 0,
    lastEmitX: 0,
    lastEmitY: 0,
    hasPointer: false,
    userMoved: false,
    demoTime: 0,
    hue: 190,
    lastTimestamp: 0,
    dotAccum: 0,
    lastClickTime: 0,
    cursorVisible: false,
  });

  useEffect(() => {
    configRef.current = config;
  }, [config]);

  useEffect(() => {
    enabledRef.current = enabled;
    if (!enabled) {
      stateRef.current.cursorVisible = false;
      stateRef.current.rawQueue = [];
    }
  }, [enabled]);

  useEffect(() => {
    bgRef.current = backgroundMode;
  }, [backgroundMode]);

  useEffect(() => {
    onInteractRef.current = onUserInteract;
  }, [onUserInteract]);

  useEffect(() => {
    const s = stateRef.current;
    s.points = [];
    s.particles = [];
    s.ripples = [];
    s.rawQueue = [];
  }, [clearSignal]);

  useEffect(() => {
    if (enabled && config.cursorTip !== 'system') {
      document.body.style.cursor = 'none';
    } else {
      document.body.style.cursor = '';
    }
    return () => {
      document.body.style.cursor = '';
    };
  }, [enabled, config.cursorTip]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const pickColor = (cfg: TrailConfig, t: number, hue: number) => {
      const isLight = bgRef.current === 'light';
      if (cfg.colorFlow === 'spectrum' || cfg.rainbowMode) {
        return hslToRgb(hue, isLight ? 0.92 : 0.9, isLight ? 0.44 : 0.63);
      }
      if (cfg.colorFlow === 'tri') {
        return lerpTriColor(cfg.primaryColor, cfg.midColor, cfg.secondaryColor, t);
      }
      return lerpColor(cfg.primaryColor, cfg.secondaryColor, t);
    };

    const spawnParticle = (
      x: number,
      y: number,
      vx: number,
      vy: number,
      cfg: TrailConfig,
      hue: number,
      shape: Particle['shape'],
      sizeScale = 1,
      lifeScale = 1,
      grow = 0,
      orbitSpin = 0
    ) => {
      const s = stateRef.current;
      if (s.particles.length >= MAX_PARTICLES) {
        s.particles.shift();
      }
      const mix = Math.random();
      s.particles.push({
        x,
        y,
        vx,
        vy,
        age: 0,
        life: cfg.fadeMs * (0.72 + Math.random() * 0.55) * lifeScale,
        size: Math.max(0.7, cfg.size * sizeScale * (0.68 + Math.random() * 0.58)),
        rgb: pickColor(cfg, mix, hue + (Math.random() - 0.5) * 32),
        shape,
        grow,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.008,
        orbitSpin,
      });
    };

    const handlePointerMove = (e: PointerEvent) => {
      const s = stateRef.current;
      const firstMove = !s.userMoved;
      s.userMoved = true;
      s.cursorVisible = true;

      // Capture high-polling coalesced events for buttery curves on fast flicks
      const coalesced =
        typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [];
      if (coalesced.length > 0 && !firstMove) {
        for (let i = 0; i < coalesced.length; i++) {
          const ce = coalesced[i];
          s.rawQueue.push({ x: ce.clientX, y: ce.clientY });
        }
        // Cap queue to prevent backlog on tab switch
        if (s.rawQueue.length > 24) {
          s.rawQueue.splice(0, s.rawQueue.length - 24);
        }
      } else {
        s.rawQueue.push({ x: e.clientX, y: e.clientY });
      }

      s.targetX = e.clientX;
      s.targetY = e.clientY;

      if (!s.hasPointer || firstMove) {
        s.smoothX = e.clientX;
        s.smoothY = e.clientY;
        s.velX = 0;
        s.velY = 0;
        s.lastEmitX = e.clientX;
        s.lastEmitY = e.clientY;
        s.hasPointer = true;
        if (firstMove) {
          s.points = [];
          s.rawQueue = [];
          onInteractRef.current?.();
        }
      }
    };

    const handlePointerLeave = () => {
      stateRef.current.cursorVisible = false;
    };

    const handlePointerDown = (e: PointerEvent) => {
      const cfg = configRef.current;
      const effect = cfg.clickEffect ?? (cfg.clickBurst ? 'shockwave' : 'none');
      if (!enabledRef.current || effect === 'none') return;

      const s = stateRef.current;
      const now = performance.now();
      if (now - s.lastClickTime < 55) return;
      s.lastClickTime = now;

      const x = e.clientX;
      const y = e.clientY;
      const scale = Math.max(0.5, Math.min(1.8, cfg.clickSize ?? 1.0));
      const baseLife = Math.max(260, cfg.fadeMs * 0.95);
      const primaryRgb = pickColor(cfg, 0.1, s.hue);

      if (effect === 'ripple') {
        if (s.ripples.length >= MAX_RIPPLES) s.ripples.shift();
        s.ripples.push({
          x,
          y,
          age: 0,
          life: baseLife,
          maxRadius: (24 + cfg.size * 6.5) * scale,
          rgb: primaryRgb,
          kind: 'ripple',
        });
      } else if (effect === 'shockwave') {
        if (s.ripples.length >= MAX_RIPPLES - 1) s.ripples.shift();
        s.ripples.push({
          x,
          y,
          age: 0,
          life: baseLife,
          maxRadius: (28 + cfg.size * 7.5) * scale,
          rgb: primaryRgb,
          kind: 'shockwave',
        });
        // Add a handful of crisp micro sparks
        for (let i = 0; i < 8; i++) {
          const angle = (Math.PI * 2 * i) / 8 + (Math.random() - 0.5) * 0.3;
          const speed = (0.09 + Math.random() * 0.08) * scale;
          spawnParticle(
            x,
            y,
            Math.cos(angle) * speed,
            Math.sin(angle) * speed,
            cfg,
            s.hue + i * 12,
            'streak',
            0.7 * scale,
            0.75
          );
        }
      } else if (effect === 'sparks') {
        const count = 14;
        for (let i = 0; i < count; i++) {
          const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
          const speed = (0.11 + Math.random() * 0.14) * scale;
          spawnParticle(
            x,
            y,
            Math.cos(angle) * speed,
            Math.sin(angle) * speed,
            cfg,
            s.hue + i * 14,
            'streak',
            0.9 * scale,
            0.82
          );
        }
      } else if (effect === 'starburst') {
        if (s.ripples.length >= MAX_RIPPLES) s.ripples.shift();
        s.ripples.push({
          x,
          y,
          age: 0,
          life: baseLife * 0.8,
          maxRadius: 20 * scale,
          rgb: primaryRgb,
          kind: 'ripple',
        });
        const count = 8;
        for (let i = 0; i < count; i++) {
          const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
          const speed = (0.075 + Math.random() * 0.09) * scale;
          spawnParticle(
            x,
            y,
            Math.cos(angle) * speed,
            Math.sin(angle) * speed,
            cfg,
            s.hue + i * 18,
            'star',
            1.65 * scale,
            1.05
          );
        }
      } else if (effect === 'orbit') {
        const count = 10;
        for (let i = 0; i < count; i++) {
          const angle = (Math.PI * 2 * i) / count;
          const speed = (0.08 + Math.random() * 0.04) * scale;
          spawnParticle(
            x,
            y,
            Math.cos(angle) * speed,
            Math.sin(angle) * speed,
            cfg,
            s.hue + i * 20,
            'dot',
            1.05 * scale,
            1.15,
            0,
            0.0042
          );
        }
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('pointerleave', handlePointerLeave);
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });

    let rafId = 0;
    const render = (timestamp: number) => {
      const s = stateRef.current;
      const cfg = configRef.current;
      const isEnabled = enabledRef.current;
      const isLight = bgRef.current === 'light';

      if (!s.lastTimestamp) s.lastTimestamp = timestamp;
      const dt = Math.min(48, Math.max(4, timestamp - s.lastTimestamp));
      s.lastTimestamp = timestamp;

      // Advance spectrum hue smoothly
      s.hue = (s.hue + dt * 0.11) % 360;

      // Gentle idle figure-8 preview before user moves their mouse
      if (!s.userMoved && isEnabled) {
        s.demoTime += dt * 0.00155;
        const stageCenterX = width > 1024 ? (width - 332) * 0.5 : width * 0.5;
        const stageCenterY = height * 0.48;
        const rx = Math.min(215, width * 0.22);
        const ry = Math.min(92, height * 0.14);
        const tx = stageCenterX + Math.sin(s.demoTime) * rx;
        const ty = stageCenterY + Math.sin(s.demoTime * 2) * ry;
        if (!s.hasPointer) {
          s.smoothX = tx;
          s.smoothY = ty;
          s.lastEmitX = tx;
          s.lastEmitY = ty;
          s.hasPointer = true;
        }
        s.targetX = tx;
        s.targetY = ty;
        s.rawQueue.push({ x: tx, y: ty });
      }

      // Process pointer samples smoothly (spring-damped integration prevents kinks during instant flips)
      if (s.hasPointer) {
        const samples =
          s.rawQueue.length > 0 ? s.rawQueue.splice(0, s.rawQueue.length) : [{ x: s.targetX, y: s.targetY }];
        const subDt = dt / Math.max(1, samples.length);

        const pushPoint = (px: number, py: number, stepDist: number, stepDt: number) => {
          const speed = stepDist / Math.max(0.25, stepDt / 16.67);
          const pointLife = cfg.fadeMs * (0.68 + (cfg.trailLength / 40) * 0.55);
          s.points.push({
            x: px,
            y: py,
            age: 0,
            life: pointLife,
            hue: s.hue,
            speed: Math.min(2.8, speed / 13),
          });
          while (s.points.length > cfg.trailLength) {
            s.points.shift();
          }
        };

        for (let i = 0; i < samples.length; i++) {
          const tgt = samples[i];
          const prevX = s.smoothX;
          const prevY = s.smoothY;

          if (cfg.ultraSmooth) {
            // Critically damped spring-like chase: ultra-fluid rounding even at sudden 180-deg whips
            const stiffness = 0.22 + cfg.smoothing * 0.62;
            const k = 1 - Math.pow(1 - stiffness, subDt / 16.67);
            const damp = Math.pow(0.72, subDt / 16.67);
            s.velX = s.velX * damp + (tgt.x - s.smoothX) * k;
            s.velY = s.velY * damp + (tgt.y - s.smoothY) * k;
            s.smoothX += s.velX * 0.72;
            s.smoothY += s.velY * 0.72;
            // Subtle pull to prevent lag feeling detached during crisp stops
            const directK = 1 - Math.pow(1 - cfg.smoothing * 0.55, subDt / 16.67);
            s.smoothX += (tgt.x - s.smoothX) * directK;
            s.smoothY += (tgt.y - s.smoothY) * directK;
          } else {
            const lerpRate = 1 - Math.pow(1 - cfg.smoothing, subDt / 16.67);
            s.smoothX += (tgt.x - s.smoothX) * lerpRate;
            s.smoothY += (tgt.y - s.smoothY) * lerpRate;
          }

          const dx = s.smoothX - prevX;
          const dy = s.smoothY - prevY;
          const dist = Math.hypot(dx, dy);

          if (isEnabled && dist > 0.35) {
            pushPoint(s.smoothX, s.smoothY, dist, subDt);

            // Particle emission
            const emitDist = Math.hypot(s.smoothX - s.lastEmitX, s.smoothY - s.lastEmitY);
            if (cfg.style === 'dots') {
              s.dotAccum += emitDist;
              const spacing = Math.max(7, cfg.size * 3.8 - cfg.density * 0.6);
              if (s.dotAccum >= spacing) {
                s.dotAccum = 0;
                spawnParticle(
                  s.smoothX,
                  s.smoothY,
                  (Math.random() - 0.5) * 0.015 * cfg.spread,
                  (Math.random() - 0.5) * 0.015 * cfg.spread,
                  cfg,
                  s.hue,
                  'dot',
                  0.95,
                  0.9
                );
                s.lastEmitX = s.smoothX;
                s.lastEmitY = s.smoothY;
              }
            } else if (cfg.style === 'prism') {
              s.dotAccum += emitDist;
              const spacing = Math.max(12, 26 - cfg.density * 3);
              if (s.dotAccum >= spacing) {
                s.dotAccum = 0;
                spawnParticle(
                  s.smoothX,
                  s.smoothY,
                  (Math.random() - 0.5) * 0.01 * cfg.spread,
                  (Math.random() - 0.5) * 0.01 * cfg.spread,
                  cfg,
                  s.hue,
                  'ring',
                  1.25,
                  1.0,
                  0.032
                );
                s.lastEmitX = s.smoothX;
                s.lastEmitY = s.smoothY;
              }
            } else if (cfg.style === 'stars') {
              s.dotAccum += emitDist;
              const spacing = Math.max(6, 17 - cfg.density * 2.5);
              if (s.dotAccum >= spacing) {
                s.dotAccum = 0;
                const ang = Math.random() * Math.PI * 2;
                const drift = (0.012 + Math.random() * 0.025) * cfg.spread;
                spawnParticle(
                  s.smoothX + (Math.random() - 0.5) * 7 * cfg.spread,
                  s.smoothY + (Math.random() - 0.5) * 7 * cfg.spread,
                  Math.cos(ang) * drift,
                  Math.sin(ang) * drift - 0.008 * cfg.spread,
                  cfg,
                  s.hue,
                  'star',
                  1.55,
                  1.1
                );
                s.lastEmitX = s.smoothX;
                s.lastEmitY = s.smoothY;
              }
            } else if (cfg.density > 0) {
              const steps = Math.min(4, Math.floor((emitDist / 6.5) * Math.max(0.2, cfg.density * 0.55)));
              if (steps > 0) {
                for (let k = 0; k < steps; k++) {
                  const frac = (k + 1) / (steps + 1);
                  const px = s.lastEmitX + (s.smoothX - s.lastEmitX) * frac;
                  const py = s.lastEmitY + (s.smoothY - s.lastEmitY) * frac;
                  const spreadMag = (cfg.style === 'firefly' ? 0.048 : 0.032) * cfg.spread;
                  const angle = Math.random() * Math.PI * 2;
                  const drift = Math.random() * spreadMag;
                  const lift = cfg.style === 'firefly' ? -0.018 * cfg.spread : 0;

                  if (cfg.style === 'firefly') {
                    spawnParticle(
                      px + (Math.random() - 0.5) * 6 * cfg.spread,
                      py + (Math.random() - 0.5) * 6 * cfg.spread,
                      Math.cos(angle) * drift,
                      Math.sin(angle) * drift + lift,
                      cfg,
                      s.hue,
                      'dot',
                      0.78,
                      1.15
                    );
                  } else if (cfg.style === 'comet') {
                    spawnParticle(
                      px + (Math.random() - 0.5) * 2.5,
                      py + (Math.random() - 0.5) * 2.5,
                      Math.cos(angle) * drift * 0.6 - dx * 0.006,
                      Math.sin(angle) * drift * 0.6 - dy * 0.006,
                      cfg,
                      s.hue,
                      'dot',
                      0.52,
                      0.72
                    );
                  } else if (cfg.style === 'lightning') {
                    if (Math.random() < 0.78) {
                      spawnParticle(
                        px,
                        py,
                        Math.cos(angle) * drift * 1.4,
                        Math.sin(angle) * drift * 1.4,
                        cfg,
                        s.hue,
                        'streak',
                        0.68,
                        0.55
                      );
                    }
                  } else if (cfg.style === 'aurora') {
                    if (Math.random() < 0.4) {
                      spawnParticle(
                        px + (Math.random() - 0.5) * 8 * cfg.spread,
                        py + (Math.random() - 0.5) * 8 * cfg.spread,
                        Math.cos(angle) * drift * 0.45,
                        Math.sin(angle) * drift * 0.45 - 0.01,
                        cfg,
                        s.hue + 25,
                        'dot',
                        0.65,
                        1.2
                      );
                    }
                  } else {
                    if (Math.random() < 0.65) {
                      spawnParticle(
                        px + (Math.random() - 0.5) * 3.5,
                        py + (Math.random() - 0.5) * 3.5,
                        Math.cos(angle) * drift - dx * 0.008,
                        Math.sin(angle) * drift - dy * 0.008,
                        cfg,
                        s.hue,
                        'spark',
                        cfg.style === 'plasma' || cfg.style === 'helix' ? 0.58 : 0.48,
                        cfg.style === 'plasma' ? 0.85 : 0.7
                      );
                    }
                  }
                }
                s.lastEmitX = s.smoothX;
                s.lastEmitY = s.smoothY;
              }
            }
          }
        }
      }

      // Age & prune control points
      for (let i = s.points.length - 1; i >= 0; i--) {
        const pt = s.points[i];
        pt.age += dt;
        if (pt.age >= pt.life) {
          s.points.splice(i, 1);
        }
      }

      // Age & update particles
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const p = s.particles[i];
        p.age += dt;
        if (p.age >= p.life) {
          s.particles.splice(i, 1);
          continue;
        }
        if (p.orbitSpin) {
          const cos = Math.cos(p.orbitSpin * dt);
          const sin = Math.sin(p.orbitSpin * dt);
          const nvx = p.vx * cos - p.vy * sin;
          const nvy = p.vx * sin + p.vy * cos;
          p.vx = nvx;
          p.vy = nvy;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const drag = Math.pow(p.shape === 'streak' ? 0.93 : 0.955, dt / 16.67);
        p.vx *= drag;
        p.vy *= drag;
        if (p.grow) p.size += p.grow * dt;
        if (p.rot !== undefined && p.rotSpeed) p.rot += p.rotSpeed * dt;
      }

      // Age & prune click ripples
      for (let i = s.ripples.length - 1; i >= 0; i--) {
        s.ripples[i].age += dt;
        if (s.ripples[i].age >= s.ripples[i].life) {
          s.ripples.splice(i, 1);
        }
      }

      // Clear & draw
      ctx.clearRect(0, 0, width, height);
      ctx.save();
      ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Build ultra-smooth centripetal Catmull-Rom curve from trail points
      const smooth = buildSmoothPath(s.points, cfg.ultraSmooth);
      const isSplineStyle =
        cfg.style === 'ribbon' ||
        cfg.style === 'comet' ||
        cfg.style === 'plasma' ||
        cfg.style === 'aurora' ||
        cfg.style === 'lightning' ||
        cfg.style === 'helix';

      if (isSplineStyle && smooth.length >= 2) {
        const len = smooth.length;

        const drawSplinePass = (
          widthMult: number,
          alphaMult: number,
          blurMult: number,
          whiteCore: boolean,
          offsetFn?: (node: SmoothNode, idx: number, angle: number) => number,
          hueShift = 0
        ) => {
          ctx.shadowBlur = blurMult > 0 ? cfg.glow * blurMult : 0;
          for (let i = 1; i < len; i++) {
            const p0 = smooth[i - 1];
            const p1 = smooth[i];
            const t = p1.t; // 0 = tail, 1 = head
            const lifeFade = Math.max(0, 1 - p1.age / p1.life);
            const alpha =
              Math.pow(t, cfg.style === 'comet' ? 1.45 : cfg.style === 'aurora' ? 0.9 : 1.1) *
              lifeFade *
              alphaMult;
            if (alpha <= 0.008) continue;

            const velScale = cfg.velocityReactive ? 0.8 + Math.min(0.85, p1.speed * 0.42) : 1;
            const lw = Math.max(
              0.5,
              cfg.size * widthMult * Math.pow(t, cfg.style === 'aurora' ? 0.55 : 0.82) * velScale * (whiteCore ? 0.46 : 1)
            );

            const rgb = pickColor(cfg, 1 - t, p1.hue + hueShift);
            ctx.strokeStyle = whiteCore
              ? isLight
                ? rgba(rgb, alpha * 0.95)
                : rgba({ r: 255, g: 255, b: 255 }, alpha * 0.9)
              : rgba(rgb, alpha);
            ctx.shadowColor = blurMult > 0 ? rgba(rgb, isLight ? 0.55 : 0.95) : 'transparent';
            ctx.lineWidth = lw;

            let ox0 = 0;
            let oy0 = 0;
            let ox1 = 0;
            let oy1 = 0;
            if (offsetFn) {
              const ang = Math.atan2(p1.y - p0.y, p1.x - p0.x) + Math.PI / 2;
              const o0 = offsetFn(p0, i - 1, ang);
              const o1 = offsetFn(p1, i, ang);
              ox0 = Math.cos(ang) * o0;
              oy0 = Math.sin(ang) * o0;
              ox1 = Math.cos(ang) * o1;
              oy1 = Math.sin(ang) * o1;
            }

            ctx.beginPath();
            ctx.moveTo(p0.x + ox0, p0.y + oy0);
            ctx.lineTo(p1.x + ox1, p1.y + oy1);
            ctx.stroke();
          }
        };

        if (cfg.style === 'aurora') {
          drawSplinePass(
            3.8,
            isLight ? 0.14 : 0.22,
            1.6,
            false,
            (nd) => Math.sin(nd.t * 5 - timestamp * 0.005) * 4.5 * Math.sin(nd.t * Math.PI),
            42
          );
          drawSplinePass(2.2, isLight ? 0.26 : 0.36, 1.15, false, undefined, -18);
          drawSplinePass(0.95, isLight ? 0.72 : 0.85, 0.25, true);
        } else if (cfg.style === 'helix') {
          const amp = 4.2 + cfg.size * 1.1;
          drawSplinePass(
            1.35,
            isLight ? 0.65 : 0.78,
            1.05,
            false,
            (nd) => Math.sin(nd.t * 11 - timestamp * 0.008) * amp * Math.sin(nd.t * Math.PI),
            0
          );
          drawSplinePass(
            1.35,
            isLight ? 0.65 : 0.78,
            1.05,
            false,
            (nd) => -Math.sin(nd.t * 11 - timestamp * 0.008) * amp * Math.sin(nd.t * Math.PI),
            120
          );
          drawSplinePass(0.75, isLight ? 0.62 : 0.78, 0.2, true);
        } else if (cfg.style === 'lightning') {
          // Smooth underlying glow strand
          drawSplinePass(1.8, isLight ? 0.22 : 0.32, 1.35, false);
          // Crisp electric jagged filament wrapping around the smooth curve
          ctx.shadowBlur = cfg.glow * 1.1;
          for (let i = 1; i < len; i += 2) {
            const p0 = smooth[i - 1];
            const p1 = smooth[Math.min(len - 1, i + 1)];
            const t = p1.t;
            const lifeFade = Math.max(0, 1 - p1.age / p1.life);
            const alpha = Math.pow(t, 0.9) * lifeFade;
            if (alpha <= 0.04) continue;
            const ang = Math.atan2(p1.y - p0.y, p1.x - p0.x) + Math.PI / 2;
            const jitterAmp = (3.5 + cfg.spread * 5) * Math.sin(t * Math.PI);
            const j0 = (Math.sin(i * 19.3 + timestamp * 0.055) * 0.65 + (Math.random() - 0.5) * 0.7) * jitterAmp;
            const rgb = pickColor(cfg, 1 - t, p1.hue);
            ctx.strokeStyle = isLight ? rgba(rgb, alpha * 0.92) : rgba({ r: 255, g: 255, b: 255 }, alpha * 0.92);
            ctx.shadowColor = rgba(rgb, 0.95);
            ctx.lineWidth = Math.max(0.7, cfg.size * 0.45 * t);
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo((p0.x + p1.x) * 0.5 + Math.cos(ang) * j0, (p0.y + p1.y) * 0.5 + Math.sin(ang) * j0);
            ctx.lineTo(p1.x, p1.y);
            ctx.stroke();
          }
        } else if (cfg.style === 'plasma') {
          drawSplinePass(
            1.95,
            isLight ? 0.24 : 0.34,
            1.35,
            false,
            (nd) => Math.sin(timestamp * 0.012 + nd.t * 9) * 4.5 * Math.sin(nd.t * Math.PI),
            0
          );
          drawSplinePass(
            1.2,
            isLight ? 0.68 : 0.78,
            0.9,
            false,
            (nd) => -Math.sin(timestamp * 0.012 + nd.t * 9) * 4.5 * Math.sin(nd.t * Math.PI),
            90
          );
          drawSplinePass(0.9, isLight ? 0.78 : 0.92, 0.22, true);
        } else if (cfg.style === 'comet') {
          drawSplinePass(2.25, isLight ? 0.22 : 0.33, 1.4, false);
          drawSplinePass(1.0, isLight ? 0.85 : 0.95, 0.45, true);
          const head = smooth[len - 1];
          const headFade = Math.max(0, 1 - head.age / head.life);
          const headRgb = pickColor(cfg, 0, head.hue);
          const r = cfg.size * 1.45;
          ctx.shadowBlur = cfg.glow * 1.3;
          ctx.shadowColor = rgba(headRgb, 0.95);
          ctx.fillStyle = isLight ? rgba(headRgb, headFade) : rgba({ r: 255, g: 255, b: 255 }, headFade);
          ctx.beginPath();
          ctx.arc(head.x, head.y, r, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Ribbon
          drawSplinePass(2.1, isLight ? 0.24 : 0.34, 1.3, false);
          drawSplinePass(1.05, isLight ? 0.82 : 0.92, 0.6, false);
          drawSplinePass(0.85, isLight ? 0.72 : 0.92, 0.14, true);
        }
      }

      // Subtle guide echo for prism & stars modes
      if ((cfg.style === 'prism' || cfg.style === 'stars') && smooth.length >= 2 && cfg.size >= 1.4) {
        ctx.shadowBlur = cfg.glow * 0.55;
        for (let i = 1; i < smooth.length; i++) {
          const p0 = smooth[i - 1];
          const p1 = smooth[i];
          const t = p1.t;
          const lifeFade = Math.max(0, 1 - p1.age / p1.life);
          const rgb = pickColor(cfg, 1 - t, p1.hue);
          ctx.strokeStyle = rgba(rgb, t * lifeFade * (isLight ? 0.24 : 0.26));
          ctx.shadowColor = rgba(rgb, 0.5);
          ctx.lineWidth = Math.max(0.7, cfg.size * 0.42 * t);
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
      }

      // Draw particles
      for (let i = 0; i < s.particles.length; i++) {
        const p = s.particles[i];
        const progress = p.age / p.life;
        const alpha = Math.pow(1 - progress, 1.32);
        if (alpha <= 0.01) continue;

        ctx.shadowBlur = cfg.glow * (p.shape === 'ring' ? 0.65 : 0.88);
        ctx.shadowColor = rgba(p.rgb, isLight ? alpha * 0.5 : alpha);

        if (p.shape === 'ring') {
          ctx.strokeStyle = rgba(p.rgb, alpha * (isLight ? 0.75 : 0.85));
          ctx.lineWidth = Math.max(0.8, 1.6 * (1 - progress * 0.6));
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.stroke();
        } else if (p.shape === 'streak') {
          const len = Math.max(2, Math.hypot(p.vx, p.vy) * 78 * (1 - progress * 0.45));
          const ang = Math.atan2(p.vy, p.vx);
          ctx.strokeStyle = isLight ? rgba(p.rgb, alpha * 0.92) : rgba({ r: 255, g: 255, b: 255 }, alpha * 0.92);
          ctx.lineWidth = Math.max(0.8, p.size * 0.65 * (1 - progress * 0.5));
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - Math.cos(ang) * len, p.y - Math.sin(ang) * len);
          ctx.stroke();
        } else if (p.shape === 'star') {
          const twinkle = 0.78 + 0.22 * Math.sin(timestamp * 0.025 + i * 1.7);
          const r = Math.max(1.2, p.size * (1 - progress * 0.55) * twinkle);
          ctx.fillStyle = rgba(p.rgb, alpha * 0.92);
          drawFourPointStar(ctx, p.x, p.y, r * 1.4, p.rot || 0);
          if (!isLight) {
            ctx.shadowBlur = 0;
            ctx.fillStyle = rgba({ r: 255, g: 255, b: 255 }, alpha * 0.85);
            drawFourPointStar(ctx, p.x, p.y, r * 0.72, p.rot || 0);
          }
        } else {
          const twinkle =
            cfg.style === 'firefly' ? 0.72 + 0.28 * Math.sin(timestamp * 0.02 + i * 2.1) : 1;
          const r = Math.max(0.5, p.size * (1 - progress * 0.52));
          ctx.fillStyle = rgba(p.rgb, alpha * twinkle);
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.fill();

          if (!isLight && p.shape === 'dot' && r > 1.3) {
            ctx.shadowBlur = 0;
            ctx.fillStyle = rgba({ r: 255, g: 255, b: 255 }, alpha * 0.65 * twinkle);
            ctx.beginPath();
            ctx.arc(p.x, p.y, r * 0.44, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Draw click ripples & shockwaves
      for (let i = 0; i < s.ripples.length; i++) {
        const rp = s.ripples[i];
        const progress = rp.age / rp.life;
        const eased = 1 - Math.pow(1 - progress, 3);
        const alpha = (1 - progress) * (isLight ? 0.75 : 0.86);
        const radius = Math.max(1, rp.maxRadius * eased);

        ctx.shadowBlur = cfg.glow * 0.85;
        ctx.shadowColor = rgba(rp.rgb, alpha * 0.8);
        ctx.strokeStyle = rgba(rp.rgb, alpha);
        ctx.lineWidth = Math.max(0.75, 2.3 * (1 - progress));
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, radius, 0, Math.PI * 2);
        ctx.stroke();

        if (rp.kind === 'shockwave') {
          const innerP = Math.max(0, Math.min(1, progress * 1.25));
          const innerEased = 1 - Math.pow(1 - innerP, 3);
          const innerAlpha = (1 - innerP) * 0.72;
          if (innerAlpha > 0.02) {
            ctx.strokeStyle = isLight
              ? rgba(rp.rgb, innerAlpha)
              : rgba({ r: 255, g: 255, b: 255 }, innerAlpha * 0.9);
            ctx.lineWidth = Math.max(0.6, 1.6 * (1 - innerP));
            ctx.beginPath();
            ctx.arc(rp.x, rp.y, Math.max(1, rp.maxRadius * 0.62 * innerEased), 0, Math.PI * 2);
            ctx.stroke();
          }
          // Brief soft flash core at start of click
          if (progress < 0.25) {
            const flash = 1 - progress / 0.25;
            ctx.fillStyle = rgba(isLight ? rp.rgb : { r: 255, g: 255, b: 255 }, flash * 0.45);
            ctx.beginPath();
            ctx.arc(rp.x, rp.y, Math.max(2, rp.maxRadius * 0.24 * flash), 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Draw custom minimal cursor tip when opted out of OS arrow
      if (isEnabled && cfg.cursorTip !== 'system' && s.cursorVisible && s.userMoved) {
        const tipRgb = pickColor(cfg, 0, s.hue);
        ctx.shadowBlur = cfg.glow * 0.9;
        ctx.shadowColor = rgba(tipRgb, 0.9);

        if (cfg.cursorTip === 'dot') {
          ctx.fillStyle = isLight ? rgba(tipRgb, 0.95) : '#FFFFFF';
          ctx.beginPath();
          ctx.arc(s.targetX, s.targetY, Math.max(3.5, cfg.size * 1.1), 0, Math.PI * 2);
          ctx.fill();
        } else if (cfg.cursorTip === 'ring') {
          ctx.strokeStyle = isLight ? rgba(tipRgb, 0.95) : '#FFFFFF';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(s.targetX, s.targetY, Math.max(7, cfg.size * 2.2), 0, Math.PI * 2);
          ctx.stroke();
          ctx.shadowBlur = 0;
          ctx.fillStyle = rgba(tipRgb, 1);
          ctx.beginPath();
          ctx.arc(s.targetX, s.targetY, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('pointerleave', handlePointerLeave);
      window.removeEventListener('pointerdown', handlePointerDown);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-30 pointer-events-none select-none"
    />
  );
}
