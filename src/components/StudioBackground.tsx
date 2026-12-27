import { BackgroundMode } from '../types/trail';

interface StudioBackgroundProps {
  mode: BackgroundMode;
  accentColor: string;
}

export function StudioBackground({ mode, accentColor }: StudioBackgroundProps) {
  if (mode === 'light') {
    return (
      <div
        className="fixed inset-0 z-0 transition-colors duration-300"
        style={{
          backgroundColor: '#F3F4F6',
          backgroundImage:
            'radial-gradient(rgba(15, 23, 42, 0.09) 1px, transparent 1px)',
          backgroundSize: '26px 26px',
        }}
      />
    );
  }

  if (mode === 'dot-grid') {
    return (
      <div
        className="fixed inset-0 z-0 transition-colors duration-300"
        style={{
          backgroundColor: '#09090D',
          backgroundImage:
            'radial-gradient(rgba(255, 255, 255, 0.09) 1px, transparent 1px)',
          backgroundSize: '26px 26px',
        }}
      />
    );
  }

  if (mode === 'win11-mockup') {
    return (
      <div className="fixed inset-0 z-0 overflow-hidden bg-[#0A0E17] transition-colors duration-300">
        {/* Subtle Windows 11 inspired soft ambient blooms (understated dark neutral) */}
        <div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(circle at 28% 36%, ${accentColor}1E 0%, transparent 48%), radial-gradient(circle at 72% 62%, #1D4ED824 0%, transparent 52%), linear-gradient(180deg, #0B1120 0%, #070A12 100%)`,
          }}
        />
        {/* Crisp minimal desktop window preview to test trail legibility over text & apps */}
        <div className="absolute inset-0 flex items-center justify-center p-8 lg:pr-[352px] pointer-events-none select-none">
          <div className="w-full max-w-2xl rounded-xl border border-white/10 bg-[#121620]/75 backdrop-blur-xl shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/8 bg-white/[0.02]">
              <span className="text-xs font-medium text-white/70">Windows 11 Desktop Preview</span>
              <div className="flex items-center gap-3 text-white/35 text-xs">
                <span>—</span>
                <span>□</span>
                <span>×</span>
              </div>
            </div>
            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <p className="text-xs font-medium text-white/45 mb-2">Sample Workspace</p>
                <p className="text-sm text-white/80 leading-relaxed">
                  Move your cursor across dark chrome, text paragraphs, and open space to check that your neon trail stays crisp, compact, and easy on the eyes.
                </p>
              </div>
              <div className="space-y-2.5">
                <div className="h-9 rounded-lg bg-white/[0.04] border border-white/[0.07] px-3 flex items-center justify-between">
                  <span className="text-xs text-white/65">Browser Window</span>
                  <span className="text-[11px] font-mono text-white/35 tabular-nums">120 Hz</span>
                </div>
                <div className="h-9 rounded-lg bg-white/[0.04] border border-white/[0.07] px-3 flex items-center justify-between">
                  <span className="text-xs text-white/65">Built-in Win Trail</span>
                  <span className="text-[11px] font-mono text-white/35">Disabled</span>
                </div>
                <div className="h-9 rounded-lg bg-white/[0.04] border border-white/[0.07] px-3 flex items-center justify-between">
                  <span className="text-xs text-white/65">Normal Mouse Toggle</span>
                  <span className="text-[11px] font-mono text-white/35">Ctrl+Alt+M</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        {/* Subtle centered taskbar mockup */}
        <div className="hidden sm:flex fixed bottom-3 left-1/2 lg:left-[calc(50%-160px)] -translate-x-1/2 items-center gap-3 px-4 h-10 rounded-xl border border-white/10 bg-[#141822]/75 backdrop-blur-xl pointer-events-none select-none opacity-55">
          <div className="w-4 h-4 rounded-[3px] grid grid-cols-2 gap-[1.5px]">
            <div className="bg-sky-400/90 rounded-[1px]" />
            <div className="bg-sky-400/90 rounded-[1px]" />
            <div className="bg-sky-500/80 rounded-[1px]" />
            <div className="bg-sky-500/80 rounded-[1px]" />
          </div>
          <div className="w-24 h-5 rounded-full bg-white/10" />
          <div className="w-4 h-4 rounded bg-white/15" />
          <div className="w-4 h-4 rounded bg-white/15" />
          <div className="w-4 h-4 rounded bg-white/15" />
        </div>
      </div>
    );
  }

  // Obsidian (default)
  return (
    <div
      className="fixed inset-0 z-0 transition-colors duration-300"
      style={{
        background: `radial-gradient(circle at 38% 45%, ${accentColor}10 0%, transparent 55%), #09090D`,
      }}
    />
  );
}
