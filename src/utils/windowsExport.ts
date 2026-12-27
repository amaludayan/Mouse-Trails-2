import { hexToRgb } from '../data/presets';
import { TrailConfig } from '../types/trail';

function num(n: number, digits = 3): string {
  return n.toFixed(digits);
}

export function generatePowerShellOverlay(config: TrailConfig): string {
  const c1 = hexToRgb(config.primaryColor);
  const cMid = hexToRgb(config.midColor || config.primaryColor);
  const c2 = hexToRgb(config.secondaryColor);

  const styleMap: Record<TrailConfig['style'], number> = {
    ribbon: 0,
    comet: 1,
    firefly: 2,
    dots: 3,
    prism: 4,
    plasma: 5,
    aurora: 6,
    lightning: 7,
    stars: 8,
    helix: 9,
  };
  const styleId = styleMap[config.style] ?? 0;

  const clickMap: Record<TrailConfig['clickEffect'], number> = {
    none: 0,
    ripple: 1,
    shockwave: 2,
    sparks: 3,
    starburst: 4,
    orbit: 5,
  };
  const clickId = clickMap[config.clickEffect || 'shockwave'] ?? 2;

  const flowId =
    config.rainbowMode || config.colorFlow === 'spectrum'
      ? 2
      : config.colorFlow === 'tri'
        ? 1
        : 0;

  return `<#
  LumenTrail - Windows 11 Ultra-Smooth Neon Mouse Trail Overlay
  Generated with your custom settings from LumenTrail Studio.

  Features:
    - Zero-install: runs natively on Windows 11 (PowerShell + built-in WPF)
    - Ultra-smooth curves: centripetal Catmull-Rom spline + spring chase for fast flicks
    - Click-through: never blocks clicks, drags, scrolling, or games
    - Global click effects: detects clicks smoothly via GetAsyncKeyState without blocking
    - DPI-aware: aligns accurately at 125% / 150% / 200% laptop scaling
    - System tray icon: toggle Neon Trail / Normal Mouse or Exit anytime
    - Global hotkey: Ctrl + Alt + M toggles between Neon Trail and Normal Mouse

  How to run:
    Double-click Start_NeonTrail.bat (or run: powershell -STA -ExecutionPolicy Bypass -File NeonTrail.ps1)
#>

Add-Type -ReferencedAssemblies @(
    'PresentationFramework',
    'PresentationCore',
    'WindowsBase',
    'System.Windows.Forms',
    'System.Drawing',
    'System.Xaml'
) -TypeDefinition @"
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Windows;
using System.Windows.Interop;
using System.Windows.Media;
using Forms = System.Windows.Forms;
using Drawing = System.Drawing;

namespace LumenTrailApp
{
    public struct POINT
    {
        public int X;
        public int Y;
    }

    public class TrailPoint
    {
        public double X;
        public double Y;
        public double Age;
        public double Life;
        public double Hue;
    }

    public class SmoothNode
    {
        public double X;
        public double Y;
        public double Age;
        public double Life;
        public double Hue;
        public double T;
    }

    public class Particle
    {
        public double X;
        public double Y;
        public double VX;
        public double VY;
        public double Age;
        public double Life;
        public double Size;
        public Color Col;
        public int Shape; // 0=dot, 1=ring, 2=streak, 3=star
        public double Grow;
        public double Rot;
        public double RotSpeed;
        public double OrbitSpin;
    }

    public class ClickRipple
    {
        public double X;
        public double Y;
        public double Age;
        public double Life;
        public double MaxRadius;
        public Color Col;
        public bool DoubleRing;
    }

    public class TrailHost : FrameworkElement
    {
        private readonly VisualCollection _visuals;
        private readonly DrawingVisual _visual;

        // Customized settings exported from LumenTrail Studio
        public int StyleMode = ${styleId}; // 0=ribbon 1=comet 2=firefly 3=dots 4=prism 5=plasma 6=aurora 7=lightning 8=stars 9=helix
        public int ColorFlow = ${flowId};  // 0=dual 1=tri 2=spectrum
        public int ClickEffect = ${clickId}; // 0=none 1=ripple 2=shockwave 3=sparks 4=starburst 5=orbit
        public double ClickSize = ${num(config.clickSize ?? 1.0, 2)};
        public Color PrimaryColor = Color.FromRgb(${c1.r}, ${c1.g}, ${c1.b});
        public Color MidColor = Color.FromRgb(${cMid.r}, ${cMid.g}, ${cMid.b});
        public Color SecondaryColor = Color.FromRgb(${c2.r}, ${c2.g}, ${c2.b});
        public int MaxPoints = ${Math.round(config.trailLength)};
        public double BaseSize = ${num(config.size, 2)};
        public double Density = ${num(config.density, 2)};
        public double GlowPx = ${num(config.glow, 1)};
        public double Spread = ${num(config.spread, 2)};
        public double FadeMs = ${Math.round(config.fadeMs)};
        public double Smoothing = ${num(config.smoothing, 2)};
        public bool UltraSmooth = ${config.ultraSmooth !== false ? 'true' : 'false'};
        public bool TrailEnabled = true;

        private readonly List<TrailPoint> _points = new List<TrailPoint>();
        private readonly List<Particle> _particles = new List<Particle>();
        private readonly List<ClickRipple> _ripples = new List<ClickRipple>();
        private readonly Random _rng = new Random();
        private readonly Stopwatch _sw = Stopwatch.StartNew();

        private double _lastTime = 0;
        private double _smoothX = 0;
        private double _smoothY = 0;
        private double _velX = 0;
        private double _velY = 0;
        private double _lastEmitX = 0;
        private double _lastEmitY = 0;
        private double _dotAccum = 0;
        private double _hue = 190;
        private bool _hasPos = false;
        private bool _prevLeftDown = false;
        private Window _owner;

        public TrailHost(Window owner)
        {
            _owner = owner;
            _visual = new DrawingVisual();
            _visuals = new VisualCollection(this);
            _visuals.Add(_visual);
        }

        protected override int VisualChildrenCount
        {
            get { return _visuals.Count; }
        }

        protected override Visual GetVisualChild(int index)
        {
            return _visuals[index];
        }

        public void ClearTrail()
        {
            _points.Clear();
            _particles.Clear();
            _ripples.Clear();
        }

        private Color HslToColor(double h, double s, double l)
        {
            double hn = ((h % 360.0) + 360.0) % 360.0;
            double c = (1.0 - Math.Abs(2.0 * l - 1.0)) * s;
            double x = c * (1.0 - Math.Abs(((hn / 60.0) % 2.0) - 1.0));
            double m = l - c / 2.0;
            double r1 = 0, g1 = 0, b1 = 0;
            if (hn < 60) { r1 = c; g1 = x; }
            else if (hn < 120) { r1 = x; g1 = c; }
            else if (hn < 180) { g1 = c; b1 = x; }
            else if (hn < 240) { g1 = x; b1 = c; }
            else if (hn < 300) { r1 = x; b1 = c; }
            else { r1 = c; b1 = x; }
            return Color.FromRgb(
                (byte)Math.Max(0, Math.Min(255, (int)Math.Round((r1 + m) * 255))),
                (byte)Math.Max(0, Math.Min(255, (int)Math.Round((g1 + m) * 255))),
                (byte)Math.Max(0, Math.Min(255, (int)Math.Round((b1 + m) * 255)))
            );
        }

        private Color LerpRgb(Color a, Color b, double t)
        {
            if (t < 0) t = 0;
            if (t > 1) t = 1;
            return Color.FromRgb(
                (byte)(a.R + (b.R - a.R) * t),
                (byte)(a.G + (b.G - a.G) * t),
                (byte)(a.B + (b.B - a.B) * t)
            );
        }

        private Color PickColor(double t, double hue)
        {
            if (ColorFlow == 2) return HslToColor(hue, 0.90, 0.63);
            if (ColorFlow == 1)
            {
                if (t < 0.5) return LerpRgb(PrimaryColor, MidColor, t * 2.0);
                return LerpRgb(MidColor, SecondaryColor, (t - 0.5) * 2.0);
            }
            return LerpRgb(PrimaryColor, SecondaryColor, t);
        }

        private Color WithAlpha(Color c, double alpha)
        {
            if (alpha < 0) alpha = 0;
            if (alpha > 1) alpha = 1;
            return Color.FromArgb((byte)(alpha * 255.0), c.R, c.G, c.B);
        }

        private Point CatmullRom(Point p0, Point p1, Point p2, Point p3, double t)
        {
            double d01 = Math.Max(0.001, Math.Pow(Math.Sqrt(Math.Pow(p1.X - p0.X, 2) + Math.Pow(p1.Y - p0.Y, 2)), 0.5));
            double d12 = Math.Max(0.001, Math.Pow(Math.Sqrt(Math.Pow(p2.X - p1.X, 2) + Math.Pow(p2.Y - p1.Y, 2)), 0.5));
            double d23 = Math.Max(0.001, Math.Pow(Math.Sqrt(Math.Pow(p3.X - p2.X, 2) + Math.Pow(p3.Y - p2.Y, 2)), 0.5));
            double t0 = 0, t1 = d01, t2 = t1 + d12, t3 = t2 + d23;
            double tt = t1 + t * (t2 - t1);

            double wA1 = (t1 - tt) / (t1 - t0); double wA2 = (tt - t0) / (t1 - t0);
            Point a1 = new Point(wA1 * p0.X + wA2 * p1.X, wA1 * p0.Y + wA2 * p1.Y);
            double wA3 = (t2 - tt) / (t2 - t1); double wA4 = (tt - t1) / (t2 - t1);
            Point a2 = new Point(wA3 * p1.X + wA4 * p2.X, wA3 * p1.Y + wA4 * p2.Y);
            double wA5 = (t3 - tt) / (t3 - t2); double wA6 = (tt - t2) / (t3 - t2);
            Point a3 = new Point(wA5 * p2.X + wA6 * p3.X, wA5 * p2.Y + wA6 * p3.Y);

            double wB1 = (t2 - tt) / (t2 - t0); double wB2 = (tt - t0) / (t2 - t0);
            Point b1 = new Point(wB1 * a1.X + wB2 * a2.X, wB1 * a1.Y + wB2 * a2.Y);
            double wB3 = (t3 - tt) / (t3 - t1); double wB4 = (tt - t1) / (t3 - t1);
            Point b2 = new Point(wB3 * a2.X + wB4 * a3.X, wB3 * a2.Y + wB4 * a3.Y);

            double wC1 = (t2 - tt) / (t2 - t1); double wC2 = (tt - t1) / (t2 - t1);
            return new Point(wC1 * b1.X + wC2 * b2.X, wC1 * b1.Y + wC2 * b2.Y);
        }

        private List<SmoothNode> BuildSmooth()
        {
            List<SmoothNode> res = new List<SmoothNode>();
            int n = _points.Count;
            if (n < 2) return res;
            if (!UltraSmooth || n < 3)
            {
                for (int i = 0; i < n; i++)
                {
                    SmoothNode sn = new SmoothNode();
                    sn.X = _points[i].X; sn.Y = _points[i].Y;
                    sn.Age = _points[i].Age; sn.Life = _points[i].Life;
                    sn.Hue = _points[i].Hue; sn.T = (double)i / (n - 1);
                    res.Add(sn);
                }
                return res;
            }
            int segs = n - 1;
            for (int i = 0; i < segs; i++)
            {
                TrailPoint tp1 = _points[i];
                TrailPoint tp2 = _points[i + 1];
                Point p1 = new Point(tp1.X, tp1.Y);
                Point p2 = new Point(tp2.X, tp2.Y);
                Point p0 = i > 0 ? new Point(_points[i - 1].X, _points[i - 1].Y) : new Point(p1.X - (p2.X - p1.X), p1.Y - (p2.Y - p1.Y));
                Point p3 = i + 2 < n ? new Point(_points[i + 2].X, _points[i + 2].Y) : new Point(p2.X + (p2.X - p1.X), p2.Y + (p2.Y - p1.Y));
                double segDist = Math.Sqrt(Math.Pow(p2.X - p1.X, 2) + Math.Pow(p2.Y - p1.Y, 2));
                int steps = Math.Max(2, Math.Min(6, (int)Math.Ceiling(segDist / 8.0)));
                for (int s = 0; s < steps; s++)
                {
                    double lt = (double)s / steps;
                    Point pt = CatmullRom(p0, p1, p2, p3, lt);
                    SmoothNode sn = new SmoothNode();
                    sn.X = pt.X; sn.Y = pt.Y;
                    sn.Age = tp1.Age + (tp2.Age - tp1.Age) * lt;
                    sn.Life = tp1.Life + (tp2.Life - tp1.Life) * lt;
                    sn.Hue = tp1.Hue + (tp2.Hue - tp1.Hue) * lt;
                    sn.T = (i + lt) / segs;
                    res.Add(sn);
                }
            }
            TrailPoint last = _points[n - 1];
            SmoothNode lastN = new SmoothNode();
            lastN.X = last.X; lastN.Y = last.Y; lastN.Age = last.Age; lastN.Life = last.Life; lastN.Hue = last.Hue; lastN.T = 1.0;
            res.Add(lastN);
            return res;
        }

        private void SpawnParticle(double x, double y, double vx, double vy, double hue, int shape, double sizeScale, double lifeScale, double grow, double orbitSpin)
        {
            if (_particles.Count >= 340) _particles.RemoveAt(0);
            Particle p = new Particle();
            p.X = x; p.Y = y; p.VX = vx; p.VY = vy; p.Age = 0;
            p.Life = FadeMs * (0.72 + _rng.NextDouble() * 0.55) * lifeScale;
            p.Size = Math.Max(0.7, BaseSize * sizeScale * (0.65 + _rng.NextDouble() * 0.58));
            p.Col = PickColor(_rng.NextDouble(), hue + (_rng.NextDouble() - 0.5) * 32.0);
            p.Shape = shape;
            p.Grow = grow;
            p.Rot = _rng.NextDouble() * Math.PI * 2.0;
            p.RotSpeed = (_rng.NextDouble() - 0.5) * 0.008;
            p.OrbitSpin = orbitSpin;
            _particles.Add(p);
        }

        private void TriggerClickEffect(double x, double y)
        {
            if (ClickEffect == 0) return;
            double sc = Math.Max(0.5, Math.Min(1.8, ClickSize));
            double life = Math.Max(260, FadeMs * 0.95);
            Color col = PickColor(0.1, _hue);

            if (ClickEffect == 1 || ClickEffect == 2)
            {
                if (_ripples.Count >= 12) _ripples.RemoveAt(0);
                ClickRipple rp = new ClickRipple();
                rp.X = x; rp.Y = y; rp.Age = 0; rp.Life = life;
                rp.MaxRadius = (26.0 + BaseSize * 7.0) * sc;
                rp.Col = col;
                rp.DoubleRing = (ClickEffect == 2);
                _ripples.Add(rp);
                if (ClickEffect == 2)
                {
                    for (int i = 0; i < 8; i++)
                    {
                        double a = (Math.PI * 2.0 * i) / 8.0;
                        double sp = (0.09 + _rng.NextDouble() * 0.08) * sc;
                        SpawnParticle(x, y, Math.Cos(a) * sp, Math.Sin(a) * sp, _hue + i * 12, 2, 0.7 * sc, 0.75, 0, 0);
                    }
                }
            }
            else if (ClickEffect == 3)
            {
                for (int i = 0; i < 14; i++)
                {
                    double a = (Math.PI * 2.0 * i) / 14.0 + (_rng.NextDouble() - 0.5) * 0.35;
                    double sp = (0.11 + _rng.NextDouble() * 0.14) * sc;
                    SpawnParticle(x, y, Math.Cos(a) * sp, Math.Sin(a) * sp, _hue + i * 14, 2, 0.9 * sc, 0.82, 0, 0);
                }
            }
            else if (ClickEffect == 4)
            {
                for (int i = 0; i < 8; i++)
                {
                    double a = (Math.PI * 2.0 * i) / 8.0;
                    double sp = (0.075 + _rng.NextDouble() * 0.09) * sc;
                    SpawnParticle(x, y, Math.Cos(a) * sp, Math.Sin(a) * sp, _hue + i * 18, 3, 1.65 * sc, 1.05, 0, 0);
                }
            }
            else if (ClickEffect == 5)
            {
                for (int i = 0; i < 10; i++)
                {
                    double a = (Math.PI * 2.0 * i) / 10.0;
                    double sp = (0.08 + _rng.NextDouble() * 0.04) * sc;
                    SpawnParticle(x, y, Math.Cos(a) * sp, Math.Sin(a) * sp, _hue + i * 20, 0, 1.05 * sc, 1.15, 0, 0.0042);
                }
            }
        }

        public void Step(double physX, double physY, bool leftDown)
        {
            double now = _sw.Elapsed.TotalMilliseconds;
            if (_lastTime <= 0) _lastTime = now;
            double dt = now - _lastTime;
            if (dt < 4) dt = 4;
            if (dt > 48) dt = 48;
            _lastTime = now;
            _hue = (_hue + dt * 0.11) % 360.0;

            Point dip = new Point(physX, physY);
            PresentationSource src = PresentationSource.FromVisual(_owner);
            if (src != null && src.CompositionTarget != null)
            {
                dip = src.CompositionTarget.TransformFromDevice.Transform(dip);
            }
            double targetX = dip.X - _owner.Left;
            double targetY = dip.Y - _owner.Top;

            if (TrailEnabled && leftDown && !_prevLeftDown)
            {
                TriggerClickEffect(targetX, targetY);
            }
            _prevLeftDown = leftDown;

            if (!_hasPos)
            {
                _smoothX = targetX; _smoothY = targetY;
                _lastEmitX = targetX; _lastEmitY = targetY;
                _hasPos = true;
            }

            double prevX = _smoothX;
            double prevY = _smoothY;

            if (UltraSmooth)
            {
                double stiffness = 0.22 + Smoothing * 0.62;
                double k = 1.0 - Math.Pow(1.0 - stiffness, dt / 16.67);
                double damp = Math.Pow(0.72, dt / 16.67);
                _velX = _velX * damp + (targetX - _smoothX) * k;
                _velY = _velY * damp + (targetY - _smoothY) * k;
                _smoothX += _velX * 0.72;
                _smoothY += _velY * 0.72;
                double dk = 1.0 - Math.Pow(1.0 - Smoothing * 0.55, dt / 16.67);
                _smoothX += (targetX - _smoothX) * dk;
                _smoothY += (targetY - _smoothY) * dk;
            }
            else
            {
                double lr = 1.0 - Math.Pow(1.0 - Smoothing, dt / 16.67);
                _smoothX += (targetX - _smoothX) * lr;
                _smoothY += (targetY - _smoothY) * lr;
            }

            double dx = _smoothX - prevX;
            double dy = _smoothY - prevY;
            double dist = Math.Sqrt(dx * dx + dy * dy);

            if (TrailEnabled && dist > 0.35)
            {
                TrailPoint tp = new TrailPoint();
                tp.X = _smoothX; tp.Y = _smoothY; tp.Age = 0;
                tp.Life = FadeMs * (0.68 + (MaxPoints / 40.0) * 0.55);
                tp.Hue = _hue;
                _points.Add(tp);
                while (_points.Count > MaxPoints) _points.RemoveAt(0);

                double emitDx = _smoothX - _lastEmitX;
                double emitDy = _smoothY - _lastEmitY;
                double emitDist = Math.Sqrt(emitDx * emitDx + emitDy * emitDy);

                if (StyleMode == 3 || StyleMode == 4 || StyleMode == 8)
                {
                    _dotAccum += emitDist;
                    double spacing = (StyleMode == 4) ? Math.Max(12.0, 26.0 - Density * 3.0) : Math.Max(7.0, 18.0 - Density * 2.2);
                    if (_dotAccum >= spacing)
                    {
                        _dotAccum = 0;
                        int shp = StyleMode == 4 ? 1 : (StyleMode == 8 ? 3 : 0);
                        SpawnParticle(_smoothX, _smoothY, (_rng.NextDouble() - 0.5) * 0.02 * Spread, (_rng.NextDouble() - 0.5) * 0.02 * Spread, _hue, shp, StyleMode == 8 ? 1.5 : 1.05, 1.0, StyleMode == 4 ? 0.032 : 0, 0);
                        _lastEmitX = _smoothX; _lastEmitY = _smoothY;
                    }
                }
                else if (Density > 0)
                {
                    int steps = Math.Min(3, (int)Math.Floor((emitDist / 7.0) * Math.Max(0.2, Density * 0.5)));
                    for (int i = 0; i < steps; i++)
                    {
                        double frac = (double)(i + 1) / (steps + 1);
                        double px = _lastEmitX + emitDx * frac;
                        double py = _lastEmitY + emitDy * frac;
                        double ang = _rng.NextDouble() * Math.PI * 2.0;
                        double drift = _rng.NextDouble() * 0.034 * Spread;
                        int shp = StyleMode == 7 ? 2 : 0;
                        SpawnParticle(px, py, Math.Cos(ang) * drift, Math.Sin(ang) * drift, _hue, shp, StyleMode == 2 ? 0.8 : 0.55, 0.8, 0, 0);
                    }
                    if (steps > 0) { _lastEmitX = _smoothX; _lastEmitY = _smoothY; }
                }
            }

            for (int i = _points.Count - 1; i >= 0; i--)
            {
                _points[i].Age += dt;
                if (_points[i].Age >= _points[i].Life) _points.RemoveAt(i);
            }

            for (int i = _particles.Count - 1; i >= 0; i--)
            {
                Particle p = _particles[i];
                p.Age += dt;
                if (p.Age >= p.Life) { _particles.RemoveAt(i); continue; }
                if (p.OrbitSpin != 0)
                {
                    double cs = Math.Cos(p.OrbitSpin * dt); double sn = Math.Sin(p.OrbitSpin * dt);
                    double nvx = p.VX * cs - p.VY * sn; double nvy = p.VX * sn + p.VY * cs;
                    p.VX = nvx; p.VY = nvy;
                }
                p.X += p.VX * dt; p.Y += p.VY * dt;
                double drag = Math.Pow(0.945, dt / 16.67);
                p.VX *= drag; p.VY *= drag;
                if (p.Grow > 0) p.Size += p.Grow * dt;
                p.Rot += p.RotSpeed * dt;
            }

            for (int i = _ripples.Count - 1; i >= 0; i--)
            {
                _ripples[i].Age += dt;
                if (_ripples[i].Age >= _ripples[i].Life) _ripples.RemoveAt(i);
            }

            DrawFrame(now);
        }

        private void DrawStar(DrawingContext dc, Brush brush, Point center, double outerR, double rot)
        {
            double innerR = outerR * 0.28;
            StreamGeometry geo = new StreamGeometry();
            using (StreamGeometryContext g = geo.Open())
            {
                for (int i = 0; i < 8; i++)
                {
                    double r = (i % 2 == 0) ? outerR : innerR;
                    double a = rot + (Math.PI / 4.0) * i;
                    Point pt = new Point(center.X + Math.Cos(a) * r, center.Y + Math.Sin(a) * r);
                    if (i == 0) g.BeginFigure(pt, true, true);
                    else g.LineTo(pt, true, false);
                }
            }
            dc.DrawGeometry(brush, null, geo);
        }

        private void DrawFrame(double nowMs)
        {
            using (DrawingContext dc = _visual.RenderOpen())
            {
                List<SmoothNode> nodes = BuildSmooth();
                int len = nodes.Count;
                bool isSpline = (StyleMode == 0 || StyleMode == 1 || StyleMode == 5 || StyleMode == 6 || StyleMode == 7 || StyleMode == 9);
                if (isSpline && len >= 2)
                {
                    double glowFactor = Math.Max(1.0, 1.0 + GlowPx / 12.0);
                    for (int i = 1; i < len; i++)
                    {
                        SmoothNode p0 = nodes[i - 1];
                        SmoothNode p1 = nodes[i];
                        double t = p1.T;
                        double lifeFade = Math.Max(0.0, 1.0 - p1.Age / p1.Life);
                        double alpha = Math.Pow(t, StyleMode == 1 ? 1.45 : 1.05) * lifeFade;
                        if (alpha <= 0.02) continue;

                        Color col = PickColor(1.0 - t, p1.Hue);
                        double wCore = Math.Max(0.6, BaseSize * Math.Pow(t, 0.82));

                        if (StyleMode == 9)
                        {
                            double ang = Math.Atan2(p1.Y - p0.Y, p1.X - p0.X) + Math.PI / 2.0;
                            double amp = (4.2 + BaseSize) * Math.Sin(t * Math.PI);
                            double o0 = Math.Sin(p0.T * 11.0 - nowMs * 0.008) * amp;
                            double o1 = Math.Sin(p1.T * 11.0 - nowMs * 0.008) * amp;
                            Pen h1 = new Pen(new SolidColorBrush(WithAlpha(col, alpha * 0.85)), wCore * 1.1);
                            h1.StartLineCap = PenLineCap.Round; h1.EndLineCap = PenLineCap.Round;
                            dc.DrawLine(h1, new Point(p0.X + Math.Cos(ang) * o0, p0.Y + Math.Sin(ang) * o0), new Point(p1.X + Math.Cos(ang) * o1, p1.Y + Math.Sin(ang) * o1));
                            Color col2 = PickColor(t, p1.Hue + 120);
                            Pen h2 = new Pen(new SolidColorBrush(WithAlpha(col2, alpha * 0.85)), wCore * 1.1);
                            h2.StartLineCap = PenLineCap.Round; h2.EndLineCap = PenLineCap.Round;
                            dc.DrawLine(h2, new Point(p0.X - Math.Cos(ang) * o0, p0.Y - Math.Sin(ang) * o0), new Point(p1.X - Math.Cos(ang) * o1, p1.Y - Math.Sin(ang) * o1));
                        }
                        else
                        {
                            if (GlowPx > 0.5)
                            {
                                double gMult = StyleMode == 6 ? 2.4 : 1.45;
                                Pen gp = new Pen(new SolidColorBrush(WithAlpha(col, alpha * 0.25)), wCore * glowFactor * gMult);
                                gp.StartLineCap = PenLineCap.Round; gp.EndLineCap = PenLineCap.Round;
                                dc.DrawLine(gp, new Point(p0.X, p0.Y), new Point(p1.X, p1.Y));
                            }
                            Pen mp = new Pen(new SolidColorBrush(WithAlpha(col, alpha * 0.88)), wCore * 1.05);
                            mp.StartLineCap = PenLineCap.Round; mp.EndLineCap = PenLineCap.Round;
                            dc.DrawLine(mp, new Point(p0.X, p0.Y), new Point(p1.X, p1.Y));
                            Pen cp = new Pen(new SolidColorBrush(WithAlpha(Colors.White, alpha * 0.88)), Math.Max(0.5, wCore * 0.45));
                            cp.StartLineCap = PenLineCap.Round; cp.EndLineCap = PenLineCap.Round;
                            dc.DrawLine(cp, new Point(p0.X, p0.Y), new Point(p1.X, p1.Y));
                        }
                    }
                    if (StyleMode == 1)
                    {
                        SmoothNode head = nodes[len - 1];
                        double hf = Math.Max(0.0, 1.0 - head.Age / head.Life);
                        Color hc = PickColor(0, head.Hue);
                        double r = BaseSize * 1.45;
                        dc.DrawEllipse(new SolidColorBrush(WithAlpha(hc, hf * 0.35)), null, new Point(head.X, head.Y), r * 2.2, r * 2.2);
                        dc.DrawEllipse(new SolidColorBrush(WithAlpha(Colors.White, hf * 0.95)), null, new Point(head.X, head.Y), r, r);
                    }
                }

                for (int i = 0; i < _particles.Count; i++)
                {
                    Particle p = _particles[i];
                    double prog = p.Age / p.Life;
                    double alpha = Math.Pow(1.0 - prog, 1.32);
                    if (alpha <= 0.02) continue;
                    Point pt = new Point(p.X, p.Y);
                    if (p.Shape == 1)
                    {
                        dc.DrawEllipse(null, new Pen(new SolidColorBrush(WithAlpha(p.Col, alpha * 0.85)), Math.Max(0.7, 1.6 * (1.0 - prog * 0.6))), pt, p.Size, p.Size);
                    }
                    else if (p.Shape == 2)
                    {
                        double ln = Math.Max(2.0, Math.Sqrt(p.VX * p.VX + p.VY * p.VY) * 78.0 * (1.0 - prog * 0.45));
                        double ang = Math.Atan2(p.VY, p.VX);
                        Pen sp = new Pen(new SolidColorBrush(WithAlpha(Colors.White, alpha * 0.9)), Math.Max(0.7, p.Size * 0.65));
                        sp.StartLineCap = PenLineCap.Round; sp.EndLineCap = PenLineCap.Round;
                        dc.DrawLine(sp, pt, new Point(pt.X - Math.Cos(ang) * ln, pt.Y - Math.Sin(ang) * ln));
                    }
                    else if (p.Shape == 3)
                    {
                        DrawStar(dc, new SolidColorBrush(WithAlpha(p.Col, alpha * 0.92)), pt, p.Size * 1.3, p.Rot);
                        DrawStar(dc, new SolidColorBrush(WithAlpha(Colors.White, alpha * 0.85)), pt, p.Size * 0.68, p.Rot);
                    }
                    else
                    {
                        double r = Math.Max(0.5, p.Size * (1.0 - prog * 0.52));
                        if (GlowPx > 1.0) dc.DrawEllipse(new SolidColorBrush(WithAlpha(p.Col, alpha * 0.28)), null, pt, r * 2.2, r * 2.2);
                        dc.DrawEllipse(new SolidColorBrush(WithAlpha(p.Col, alpha)), null, pt, r, r);
                        if (r > 1.2) dc.DrawEllipse(new SolidColorBrush(WithAlpha(Colors.White, alpha * 0.7)), null, pt, r * 0.45, r * 0.45);
                    }
                }

                for (int i = 0; i < _ripples.Count; i++)
                {
                    ClickRipple rp = _ripples[i];
                    double prog = rp.Age / rp.Life;
                    double eased = 1.0 - Math.Pow(1.0 - prog, 3.0);
                    double alpha = (1.0 - prog) * 0.86;
                    double r = Math.Max(1.0, rp.MaxRadius * eased);
                    dc.DrawEllipse(null, new Pen(new SolidColorBrush(WithAlpha(rp.Col, alpha)), Math.Max(0.75, 2.2 * (1.0 - prog))), new Point(rp.X, rp.Y), r, r);
                    if (rp.DoubleRing)
                    {
                        double ip = Math.Min(1.0, prog * 1.25);
                        double ie = 1.0 - Math.Pow(1.0 - ip, 3.0);
                        dc.DrawEllipse(null, new Pen(new SolidColorBrush(WithAlpha(Colors.White, (1.0 - ip) * 0.75)), Math.Max(0.6, 1.5 * (1.0 - ip))), new Point(rp.X, rp.Y), Math.Max(1.0, rp.MaxRadius * 0.62 * ie), Math.Max(1.0, rp.MaxRadius * 0.62 * ie));
                    }
                }
            }
        }
    }

    public static class NativeMethods
    {
        public const int GWL_EXSTYLE = -20;
        public const int WS_EX_LAYERED = 0x00080000;
        public const int WS_EX_TRANSPARENT = 0x00000020;
        public const int WS_EX_TOOLWINDOW = 0x00000080;
        public const int WS_EX_NOACTIVATE = 0x08000000;
        public const int WM_HOTKEY = 0x0312;
        public const int MOD_ALT = 0x0001;
        public const int MOD_CONTROL = 0x0002;
        public const int VK_M = 0x4D;
        public const int VK_LBUTTON = 0x01;
        public const int HOTKEY_ID = 9001;
        public const uint SPI_SETMOUSETRAILS = 0x005D;
        public const uint SPIF_UPDATEINIFILE = 0x01;
        public const uint SPIF_SENDCHANGE = 0x02;

        [DllImport("user32.dll")]
        public static extern bool GetCursorPos(out POINT lpPoint);

        [DllImport("user32.dll")]
        public static extern short GetAsyncKeyState(int vKey);

        [DllImport("user32.dll")]
        public static extern int GetWindowLong(IntPtr hWnd, int nIndex);

        [DllImport("user32.dll")]
        public static extern int SetWindowLong(IntPtr hWnd, int nIndex, int dwNewLong);

        [DllImport("user32.dll")]
        public static extern bool RegisterHotKey(IntPtr hWnd, int id, int fsModifiers, int vk);

        [DllImport("user32.dll")]
        public static extern bool UnregisterHotKey(IntPtr hWnd, int id);

        [DllImport("user32.dll")]
        public static extern bool SystemParametersInfo(uint uiAction, uint uiParam, IntPtr pvParam, uint fWinIni);
    }

    public class Runner
    {
        private Window _window;
        private TrailHost _host;
        private Forms.NotifyIcon _tray;
        private Forms.ToolStripMenuItem _toggleItem;

        public void Run(bool disableBuiltInTrail)
        {
            if (disableBuiltInTrail)
            {
                NativeMethods.SystemParametersInfo(NativeMethods.SPI_SETMOUSETRAILS, 0, IntPtr.Zero, NativeMethods.SPIF_UPDATEINIFILE | NativeMethods.SPIF_SENDCHANGE);
            }

            _window = new Window();
            _window.Title = "LumenTrail Overlay";
            _window.WindowStyle = WindowStyle.None;
            _window.AllowsTransparency = true;
            _window.Background = Brushes.Transparent;
            _window.Topmost = true;
            _window.ShowInTaskbar = false;
            _window.IsHitTestVisible = false;
            _window.ResizeMode = ResizeMode.NoResize;
            _window.Left = SystemParameters.VirtualScreenLeft;
            _window.Top = SystemParameters.VirtualScreenTop;
            _window.Width = SystemParameters.VirtualScreenWidth;
            _window.Height = SystemParameters.VirtualScreenHeight;

            _host = new TrailHost(_window);
            _window.Content = _host;
            _window.SourceInitialized += OnSourceInitialized;
            _window.Closed += OnClosed;

            SetupTray();
            CompositionTarget.Rendering += OnRender;
            Application app = new Application();
            app.ShutdownMode = ShutdownMode.OnMainWindowClose;
            app.Run(_window);
        }

        private void SetupTray()
        {
            _tray = new Forms.NotifyIcon();
            _tray.Text = "LumenTrail (Ctrl+Alt+M to toggle Normal Mouse)";
            _tray.Icon = Drawing.SystemIcons.Application;
            _tray.Visible = true;

            Forms.ContextMenuStrip menu = new Forms.ContextMenuStrip();
            _toggleItem = new Forms.ToolStripMenuItem("Switch to Normal Mouse (Ctrl+Alt+M)");
            _toggleItem.Click += delegate { ToggleTrail(); };
            menu.Items.Add(_toggleItem);

            Forms.ToolStripMenuItem disableWin = new Forms.ToolStripMenuItem("Disable Built-in Windows Trail");
            disableWin.Click += delegate {
                NativeMethods.SystemParametersInfo(NativeMethods.SPI_SETMOUSETRAILS, 0, IntPtr.Zero, NativeMethods.SPIF_UPDATEINIFILE | NativeMethods.SPIF_SENDCHANGE);
            };
            menu.Items.Add(disableWin);
            menu.Items.Add(new Forms.ToolStripSeparator());

            Forms.ToolStripMenuItem exitItem = new Forms.ToolStripMenuItem("Exit LumenTrail (Normal Mouse)");
            exitItem.Click += delegate { _window.Close(); };
            menu.Items.Add(exitItem);

            _tray.ContextMenuStrip = menu;
            _tray.DoubleClick += delegate { ToggleTrail(); };
        }

        private void ToggleTrail()
        {
            _host.TrailEnabled = !_host.TrailEnabled;
            if (!_host.TrailEnabled)
            {
                _host.ClearTrail();
                _toggleItem.Text = "Enable Neon Trail (Ctrl+Alt+M)";
                _tray.Text = "LumenTrail - Normal Mouse Mode";
            }
            else
            {
                _toggleItem.Text = "Switch to Normal Mouse (Ctrl+Alt+M)";
                _tray.Text = "LumenTrail - Neon Trail Active";
            }
        }

        private void OnSourceInitialized(object sender, EventArgs e)
        {
            IntPtr hwnd = new WindowInteropHelper(_window).Handle;
            int ex = NativeMethods.GetWindowLong(hwnd, NativeMethods.GWL_EXSTYLE);
            NativeMethods.SetWindowLong(hwnd, NativeMethods.GWL_EXSTYLE,
                ex | NativeMethods.WS_EX_LAYERED | NativeMethods.WS_EX_TRANSPARENT | NativeMethods.WS_EX_TOOLWINDOW | NativeMethods.WS_EX_NOACTIVATE);
            HwndSource source = HwndSource.FromHwnd(hwnd);
            if (source != null) source.AddHook(WndProc);
            NativeMethods.RegisterHotKey(hwnd, NativeMethods.HOTKEY_ID, NativeMethods.MOD_CONTROL | NativeMethods.MOD_ALT, NativeMethods.VK_M);
        }

        private IntPtr WndProc(IntPtr hwnd, int msg, IntPtr wParam, IntPtr lParam, ref bool handled)
        {
            if (msg == NativeMethods.WM_HOTKEY && wParam.ToInt32() == NativeMethods.HOTKEY_ID)
            {
                ToggleTrail();
                handled = true;
            }
            return IntPtr.Zero;
        }

        private void OnRender(object sender, EventArgs e)
        {
            POINT pt;
            if (NativeMethods.GetCursorPos(out pt))
            {
                bool leftDown = (NativeMethods.GetAsyncKeyState(NativeMethods.VK_LBUTTON) & 0x8000) != 0;
                _host.Step(pt.X, pt.Y, leftDown);
            }
        }

        private void OnClosed(object sender, EventArgs e)
        {
            CompositionTarget.Rendering -= OnRender;
            IntPtr hwnd = new WindowInteropHelper(_window).Handle;
            NativeMethods.UnregisterHotKey(hwnd, NativeMethods.HOTKEY_ID);
            if (_tray != null) { _tray.Visible = false; _tray.Dispose(); }
        }
    }
}
"@

$runner = New-Object LumenTrailApp.Runner
$runner.Run($${config.disableWindowsNativeTrail ? 'true' : 'false'})
`;
}

export function generateLauncherBat(): string {
  return `@echo off
title LumenTrail Launcher
start "" powershell.exe -NoProfile -STA -ExecutionPolicy Bypass -WindowStyle Hidden -File "%~dp0NeonTrail.ps1"
exit
`;
}

export function generateDisableWindowsTrailBat(): string {
  return `@echo off
echo Disabling built-in Windows 11 pointer trail...
reg add "HKCU\\Control Panel\\Mouse" /v MouseTrails /t REG_SZ /d 0 /f >nul
powershell.exe -NoProfile -Command "Add-Type -TypeDefinition 'using System; using System.Runtime.InteropServices; public class M { [DllImport(\"user32.dll\")] public static extern bool SystemParametersInfo(uint a, uint b, IntPtr c, uint d); }'; [M]::SystemParametersInfo(0x005D, 0, [IntPtr]::Zero, 3) | Out-Null"
echo Done! Built-in Windows mouse trail is now turned off.
pause
`;
}

export function generateUserscript(config: TrailConfig): string {
  const payload = JSON.stringify(
    {
      style: config.style,
      flow: config.rainbowMode ? 'spectrum' : config.colorFlow || 'dual',
      c1: config.primaryColor,
      cm: config.midColor || config.primaryColor,
      c2: config.secondaryColor,
      len: Math.round(config.trailLength),
      size: config.size,
      density: config.density,
      glow: config.glow,
      spread: config.spread,
      fade: Math.round(config.fadeMs),
      smooth: config.smoothing,
      ultraSmooth: config.ultraSmooth !== false,
      clickEffect: config.clickEffect || 'shockwave',
      clickSize: config.clickSize ?? 1.0,
    },
    null,
    2
  );

  return `// ==UserScript==
// @name         LumenTrail — Ultra-Smooth Neon Mouse Trail
// @namespace    lumentrail.local
// @version      2.0
// @description  Ultra-smooth neon particle mouse trail with click effects across websites. Press Alt+M anytime to switch back to your normal mouse.
// @match        *://*/*
// @grant        none
// ==/UserScript==

(function () {
  if (window.__lumenTrailLoaded) return;
  window.__lumenTrailLoaded = true;

  const CFG = ${payload};
  let enabled = true;
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:2147483647;';
  document.documentElement.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  let w = 0, h = 0, dpr = 1;
  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener('resize', resize);

  const hex = (s) => {
    const n = parseInt(s.replace('#',''), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const rgb1 = hex(CFG.c1), rgbM = hex(CFG.cm), rgb2 = hex(CFG.c2);
  const mix = (a, b, t) => [Math.round(a[0]+(b[0]-a[0])*t), Math.round(a[1]+(b[1]-a[1])*t), Math.round(a[2]+(b[2]-a[2])*t)];
  const pick = (t, hue) => {
    if (CFG.flow === 'spectrum') return \`hsla(\${hue % 360},90%,63%,\`;
    const c = CFG.flow === 'tri' ? (t < 0.5 ? mix(rgb1, rgbM, t*2) : mix(rgbM, rgb2, (t-0.5)*2)) : mix(rgb1, rgb2, t);
    return \`rgba(\${c[0]},\${c[1]},\${c[2]},\`;
  };

  function catmull(p0, p1, p2, p3, t) {
    const d = (a, b) => Math.max(0.001, Math.pow(Math.hypot(b.x-a.x, b.y-a.y), 0.5));
    const t0 = 0, t1 = d(p0, p1), t2 = t1 + d(p1, p2), t3 = t2 + d(p2, p3), tt = t1 + t * (t2 - t1);
    const lp = (a, b, ta, tb) => ({ x: ((tb-tt)*a.x+(tt-ta)*b.x)/(tb-ta||1), y: ((tb-tt)*a.y+(tt-ta)*b.y)/(tb-ta||1) });
    return lp(lp(lp(p0,p1,t0,t1), lp(p1,p2,t1,t2), t0, t2), lp(lp(p1,p2,t1,t2), lp(p2,p3,t2,t3), t1, t3), t1, t2);
  }

  let pts = [], parts = [], ripples = [], rawQ = [], tx = 0, ty = 0, sx = 0, sy = 0, vx = 0, vy = 0, has = false, hue = 190, last = 0;
  window.addEventListener('pointermove', (e) => {
    const list = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
    if (list.length && has) for (const c of list) rawQ.push({ x: c.clientX, y: c.clientY });
    else rawQ.push({ x: e.clientX, y: e.clientY });
    tx = e.clientX; ty = e.clientY;
    if (!has) { sx = tx; sy = ty; has = true; rawQ = []; }
  }, { passive: true });
  window.addEventListener('keydown', (e) => {
    if (e.altKey && (e.key === 'm' || e.key === 'M')) {
      enabled = !enabled;
      if (!enabled) { pts = []; parts = []; ripples = []; rawQ = []; }
    }
  });
  window.addEventListener('pointerdown', (e) => {
    if (!enabled || CFG.clickEffect === 'none') return;
    const sc = CFG.clickSize || 1;
    if (CFG.clickEffect === 'ripple' || CFG.clickEffect === 'shockwave') {
      ripples.push({ x: e.clientX, y: e.clientY, age: 0, life: CFG.fade * 0.95, r: 28 * sc, dbl: CFG.clickEffect === 'shockwave', hue });
    }
    const n = CFG.clickEffect === 'sparks' ? 14 : 8;
    if (CFG.clickEffect !== 'ripple') {
      for (let i = 0; i < n; i++) {
        const a = (Math.PI * 2 * i) / n;
        const sp = (0.09 + Math.random() * 0.1) * sc;
        parts.push({ x: e.clientX, y: e.clientY, vx: Math.cos(a)*sp, vy: Math.sin(a)*sp, age: 0, life: CFG.fade*0.85, size: CFG.size*0.85*sc, hue: hue + i*14, t: i/n, orbit: CFG.clickEffect === 'orbit' ? 0.004 : 0 });
      }
    }
  }, { passive: true });

  function frame(ts) {
    if (!last) last = ts;
    const dt = Math.min(48, Math.max(4, ts - last));
    last = ts;
    hue = (hue + dt * 0.11) % 360;
    if (has) {
      const samples = rawQ.length ? rawQ.splice(0, rawQ.length) : [{ x: tx, y: ty }];
      const sdt = dt / samples.length;
      for (const s of samples) {
        const px = sx, py = sy;
        if (CFG.ultraSmooth) {
          const k = 1 - Math.pow(1 - (0.22 + CFG.smooth * 0.62), sdt / 16.67);
          const dm = Math.pow(0.72, sdt / 16.67);
          vx = vx * dm + (s.x - sx) * k; vy = vy * dm + (s.y - sy) * k;
          sx += vx * 0.72; sy += vy * 0.72;
          const dk = 1 - Math.pow(1 - CFG.smooth * 0.55, sdt / 16.67);
          sx += (s.x - sx) * dk; sy += (s.y - sy) * dk;
        } else {
          const k = 1 - Math.pow(1 - CFG.smooth, sdt / 16.67);
          sx += (s.x - sx) * k; sy += (s.y - sy) * k;
        }
        if (enabled && Math.hypot(sx - px, sy - py) > 0.35) {
          pts.push({ x: sx, y: sy, age: 0, life: CFG.fade, hue });
          while (pts.length > CFG.len) pts.shift();
          if (CFG.density > 0 && Math.random() < Math.min(1, CFG.density * 0.38)) {
            const a = Math.random() * Math.PI * 2, sp = Math.random() * 0.03 * CFG.spread;
            parts.push({ x: sx, y: sy, vx: Math.cos(a)*sp, vy: Math.sin(a)*sp, age: 0, life: CFG.fade*0.9, size: CFG.size*0.58, hue, t: Math.random(), orbit: 0 });
          }
        }
      }
    }
    ctx.clearRect(0, 0, w, h);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    for (let i = pts.length - 1; i >= 0; i--) { pts[i].age += dt; if (pts[i].age >= pts[i].life) pts.splice(i, 1); }
    const sm = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const p1 = pts[i], p2 = pts[i+1];
      const p0 = i > 0 ? pts[i-1] : { x: p1.x-(p2.x-p1.x), y: p1.y-(p2.y-p1.y) };
      const p3 = i+2 < pts.length ? pts[i+2] : { x: p2.x+(p2.x-p1.x), y: p2.y+(p2.y-p1.y) };
      for (let s = 0; s < 4; s++) {
        const lt = s / 4, pt = catmull(p0, p1, p2, p3, lt);
        sm.push({ x: pt.x, y: pt.y, age: p1.age + (p2.age-p1.age)*lt, life: p1.life, hue: p1.hue, t: (i+lt)/(pts.length-1) });
      }
    }
    if (pts.length >= 2) sm.push({ ...pts[pts.length-1], t: 1 });
    for (let i = 1; i < sm.length; i++) {
      const p0 = sm[i-1], p1 = sm[i], a = Math.pow(p1.t, 1.1) * Math.max(0, 1 - p1.age / p1.life);
      ctx.shadowBlur = CFG.glow; ctx.shadowColor = pick(1-p1.t, p1.hue) + '0.9)';
      ctx.strokeStyle = pick(1-p1.t, p1.hue) + (a*0.88).toFixed(3) + ')';
      ctx.lineWidth = Math.max(0.6, CFG.size * p1.t);
      ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
    }
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.age += dt; if (p.age >= p.life) { parts.splice(i, 1); continue; }
      if (p.orbit) { const cs = Math.cos(p.orbit*dt), sn = Math.sin(p.orbit*dt), nvx = p.vx*cs - p.vy*sn; p.vy = p.vx*sn + p.vy*cs; p.vx = nvx; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      const a = Math.pow(1 - p.age / p.life, 1.32);
      ctx.shadowBlur = CFG.glow * 0.8; ctx.shadowColor = pick(p.t, p.hue) + a.toFixed(3) + ')';
      ctx.fillStyle = pick(p.t, p.hue) + a.toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(0.5, p.size * a), 0, Math.PI * 2); ctx.fill();
    }
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i]; rp.age += dt; if (rp.age >= rp.life) { ripples.splice(i, 1); continue; }
      const pr = rp.age / rp.life, ez = 1 - Math.pow(1-pr, 3), a = (1-pr)*0.85;
      ctx.shadowBlur = CFG.glow * 0.8; ctx.shadowColor = pick(0.1, rp.hue) + a.toFixed(3) + ')';
      ctx.strokeStyle = pick(0.1, rp.hue) + a.toFixed(3) + ')';
      ctx.lineWidth = Math.max(0.7, 2.2 * (1-pr));
      ctx.beginPath(); ctx.arc(rp.x, rp.y, rp.r * ez, 0, Math.PI * 2); ctx.stroke();
      if (rp.dbl) { ctx.strokeStyle = 'rgba(255,255,255,' + (a*0.75).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(rp.x, rp.y, rp.r * 0.62 * ez, 0, Math.PI * 2); ctx.stroke(); }
    }
    ctx.restore();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
`;
}

export function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
