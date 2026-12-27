import { useCallback, useEffect, useState } from 'react';
import {
  Download,
  Eraser,
  MousePointer2,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { ControlSidebar } from './components/ControlSidebar';
import { PresetsPanel } from './components/PresetsPanel';
import { StudioBackground } from './components/StudioBackground';
import { TrailCanvas } from './components/TrailCanvas';
import { WindowsExportModal } from './components/WindowsExportModal';
import { BUILTIN_PRESETS, DEFAULT_CONFIG } from './data/presets';
import {
  BackgroundMode,
  ToastMessage,
  TrailConfig,
  TrailPreset,
} from './types/trail';

const STORAGE_CONFIG_KEY = 'lumentrail.config.v1';
const STORAGE_PRESETS_KEY = 'lumentrail.customPresets.v1';
const STORAGE_BG_KEY = 'lumentrail.bg.v1';

function loadStoredConfig(): TrailConfig {
  try {
    const raw = localStorage.getItem(STORAGE_CONFIG_KEY);
    if (!raw) return DEFAULT_CONFIG;
    return { ...DEFAULT_CONFIG, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_CONFIG;
  }
}

function loadStoredPresets(): TrailPreset[] {
  try {
    const raw = localStorage.getItem(STORAGE_PRESETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadStoredBg(): BackgroundMode {
  try {
    const raw = localStorage.getItem(STORAGE_BG_KEY) as BackgroundMode | null;
    if (raw === 'obsidian' || raw === 'dot-grid' || raw === 'win11-mockup' || raw === 'light') {
      return raw;
    }
    return 'win11-mockup';
  } catch {
    return 'win11-mockup';
  }
}

export default function App() {
  const [config, setConfig] = useState<TrailConfig>(loadStoredConfig);
  const [customPresets, setCustomPresets] = useState<TrailPreset[]>(loadStoredPresets);
  const [backgroundMode, setBackgroundMode] = useState<BackgroundMode>(loadStoredBg);
  const [trailEnabled, setTrailEnabled] = useState<boolean>(true);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [presetsOpen, setPresetsOpen] = useState<boolean>(false);
  const [exportOpen, setExportOpen] = useState<boolean>(false);
  const [clearSignal, setClearSignal] = useState<number>(0);
  const [userMoved, setUserMoved] = useState<boolean>(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const isLightBg = backgroundMode === 'light';

  const notify = useCallback((text: string) => {
    const id = Date.now();
    setToast({ id, text });
    window.setTimeout(() => {
      setToast((prev) => (prev && prev.id === id ? null : prev));
    }, 2600);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(config));
    } catch {
      // Ignore storage quota errors
    }
  }, [config]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PRESETS_KEY, JSON.stringify(customPresets));
    } catch {
      // Ignore storage quota errors
    }
  }, [customPresets]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_BG_KEY, backgroundMode);
    } catch {
      // Ignore storage quota errors
    }
  }, [backgroundMode]);

  const toggleTrail = useCallback(() => {
    setTrailEnabled((prev) => {
      const next = !prev;
      notify(next ? 'Neon trail enabled' : 'Switched back to normal mouse');
      return next;
    });
  }, [notify]);

  // Global keyboard shortcuts: Alt+M toggles trail, Esc closes modal or restores normal mouse
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if (e.altKey && (e.key === 'm' || e.key === 'M')) {
        e.preventDefault();
        toggleTrail();
        return;
      }

      if (e.key === 'Escape') {
        if (exportOpen) {
          setExportOpen(false);
        } else if (presetsOpen) {
          setPresetsOpen(false);
        } else if (!isInput && trailEnabled) {
          setTrailEnabled(false);
          notify('Switched back to normal mouse');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [exportOpen, presetsOpen, trailEnabled, toggleTrail, notify]);

  const handleConfigPatch = useCallback((patch: Partial<TrailConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleReset = useCallback(() => {
    setConfig(DEFAULT_CONFIG);
    notify('Reset trail to compact defaults');
  }, [notify]);

  const handleSavePreset = useCallback(
    (name: string) => {
      const newPreset: TrailPreset = {
        id: `custom-${Date.now()}`,
        name,
        description: `Custom ${config.style} trail · ${config.rainbowMode ? 'Spectrum' : config.primaryColor}`,
        config: { ...config },
        isCustom: true,
      };
      setCustomPresets((prev) => [newPreset, ...prev]);
      notify(`Saved preset "${name}"`);
    },
    [config, notify]
  );

  const handleDeletePreset = useCallback(
    (id: string) => {
      setCustomPresets((prev) => prev.filter((p) => p.id !== id));
      notify('Deleted preset');
    },
    [notify]
  );

  const handleSelectPreset = useCallback(
    (preset: TrailPreset) => {
      setConfig({ ...preset.config });
      setTrailEnabled(true);
      notify(`Applied "${preset.name}"`);
    },
    [notify]
  );

  const headerCls = isLightBg
    ? 'bg-white/85 border-slate-200/90 text-slate-900'
    : 'bg-[#0C0C12]/85 border-white/[0.08] text-[#F4F4F8]';
  const navInactive = isLightBg
    ? 'text-slate-600 hover:text-slate-900'
    : 'text-[#9B9BAE] hover:text-white';
  const navActive = isLightBg ? 'text-slate-900' : 'text-white';

  const stageShiftCls = sidebarOpen ? 'lg:right-[332px]' : 'right-0';

  return (
    <div
      className={`relative w-full h-screen overflow-hidden ${
        isLightBg ? 'text-slate-900' : 'text-[#F4F4F8]'
      }`}
    >
      {/* Background canvas preview */}
      <StudioBackground mode={backgroundMode} accentColor={config.primaryColor} />

      {/* Live Neon Particle Canvas (non-blocking across entire viewport) */}
      <TrailCanvas
        config={config}
        enabled={trailEnabled}
        backgroundMode={backgroundMode}
        clearSignal={clearSignal}
        onUserInteract={() => setUserMoved(true)}
      />

      {/* Top Navigation Bar — 3 zones separated by gap-8 */}
      <header
        className={`fixed top-0 left-0 right-0 z-20 h-14 px-5 sm:px-6 border-b backdrop-blur-xl flex items-center justify-between gap-8 transition-colors ${headerCls}`}
      >
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={() => {
            setPresetsOpen(false);
            setExportOpen(false);
          }}
          className="text-base font-bold tracking-tight whitespace-nowrap shrink-0 cursor-pointer"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          LumenTrail
        </button>

        {/* Zone 2: Concise single-line nav links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
          <button
            type="button"
            onClick={() => {
              setPresetsOpen(false);
              setExportOpen(false);
            }}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer pb-0.5 ${
              !presetsOpen && !exportOpen
                ? `${navActive} border-b border-current`
                : navInactive
            }`}
          >
            Playground
          </button>
          <button
            type="button"
            onClick={() => {
              setExportOpen(false);
              setPresetsOpen(true);
            }}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer pb-0.5 ${
              presetsOpen ? `${navActive} border-b border-current` : navInactive
            }`}
          >
            Presets
          </button>
          <button
            type="button"
            onClick={() => {
              setPresetsOpen(false);
              setExportOpen(true);
            }}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer pb-0.5 ${
              exportOpen ? `${navActive} border-b border-current` : navInactive
            }`}
          >
            Windows 11 Guide
          </button>
        </nav>

        {/* Zone 3: Primary Action */}
        <button
          type="button"
          onClick={() => {
            setPresetsOpen(false);
            setExportOpen(true);
          }}
          className="flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-transform active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer text-slate-950"
          style={{ backgroundColor: config.primaryColor }}
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export for Win 11</span>
        </button>
      </header>

      {/* Main quiet hero caption over empty canvas (fades once user tests or chooses Win 11 mockup) */}
      <main
        className={`fixed top-14 left-0 bottom-0 z-10 pointer-events-none flex flex-col items-center justify-center px-6 transition-all duration-300 ${stageShiftCls}`}
      >
        {backgroundMode !== 'win11-mockup' && (
          <div
            className={`text-center max-w-md transition-opacity duration-500 ${
              userMoved ? 'opacity-20' : 'opacity-100'
            }`}
          >
            <h1
              className={`text-2xl sm:text-3xl font-semibold tracking-tight text-balance ${
                isLightBg ? 'text-slate-900' : 'text-[#F4F4F8]'
              }`}
            >
              {trailEnabled ? 'Move your cursor to test the trail' : 'Normal mouse mode active'}
            </h1>
            <p
              className={`text-sm mt-2 leading-relaxed ${
                isLightBg ? 'text-slate-600' : 'text-[#9898AA]'
              }`}
            >
              {trailEnabled
                ? 'Compact neon particles tuned for smooth laptop movement. Click anywhere for a subtle burst.'
                : 'Your standard Windows cursor is restored. Toggle below or press Alt+M to bring back the neon trail.'}
            </p>
          </div>
        )}
      </main>

      {/* Compact Floating Action Dock (bottom center of stage) */}
      <div
        className={`fixed bottom-5 left-0 z-20 flex justify-center px-4 pointer-events-none transition-all duration-200 ${stageShiftCls}`}
      >
        <div
          className={`pointer-events-auto flex items-center gap-1.5 p-1.5 rounded-xl border backdrop-blur-xl shadow-lg ${
            isLightBg
              ? 'bg-white/92 border-slate-200 text-slate-900'
              : 'bg-[#111118]/92 border-white/[0.1] text-[#F4F4F8]'
          }`}
        >
          {/* Toggle between Neon Trail & Normal Mouse */}
          <button
            type="button"
            onClick={toggleTrail}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              trailEnabled
                ? 'text-slate-950'
                : isLightBg
                  ? 'bg-slate-900 text-white'
                  : 'bg-white/[0.14] text-white'
            }`}
            style={trailEnabled ? { backgroundColor: config.primaryColor } : undefined}
          >
            {trailEnabled ? (
              <>
                <MousePointer2 className="w-3.5 h-3.5" />
                <span>Normal Mouse</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                <span>Enable Neon Trail</span>
              </>
            )}
          </button>

          <span
            className={`hidden sm:inline-block px-2 text-[11px] font-mono whitespace-nowrap ${
              isLightBg ? 'text-slate-500' : 'text-[#8E8EA2]'
            }`}
          >
            Alt+M
          </span>

          <div
            className={`w-px h-5 mx-0.5 ${isLightBg ? 'bg-slate-200' : 'bg-white/[0.1]'}`}
          />

          <button
            type="button"
            onClick={() => setClearSignal((n) => n + 1)}
            title="Clear trail particles"
            className={`flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isLightBg
                ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                : 'text-[#A6A6BA] hover:text-white hover:bg-white/[0.08]'
            }`}
          >
            <Eraser className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Clear</span>
          </button>

          <button
            type="button"
            onClick={() => setPresetsOpen(true)}
            className={`md:hidden px-2.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isLightBg
                ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                : 'text-[#A6A6BA] hover:text-white hover:bg-white/[0.08]'
            }`}
          >
            Presets
          </button>

          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            className={`flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              sidebarOpen
                ? isLightBg
                  ? 'bg-slate-100 text-slate-900'
                  : 'bg-white/[0.1] text-white'
                : isLightBg
                  ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  : 'text-[#A6A6BA] hover:text-white hover:bg-white/[0.08]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{sidebarOpen ? 'Hide Controls' : 'Controls'}</span>
          </button>
        </div>
      </div>

      {/* Collapsible Right Customization Sidebar */}
      <ControlSidebar
        config={config}
        backgroundMode={backgroundMode}
        isLightBg={isLightBg}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onChange={handleConfigPatch}
        onBackgroundChange={setBackgroundMode}
        onReset={handleReset}
        onOpenSavePreset={() => setPresetsOpen(true)}
      />

      {/* Presets Modal */}
      {presetsOpen && (
        <PresetsPanel
          builtinPresets={BUILTIN_PRESETS}
          customPresets={customPresets}
          currentConfig={config}
          isLightBg={isLightBg}
          onSelect={handleSelectPreset}
          onSaveCustom={handleSavePreset}
          onDeleteCustom={handleDeletePreset}
          onClose={() => setPresetsOpen(false)}
        />
      )}

      {/* Windows 11 Export & Guide Modal */}
      {exportOpen && (
        <WindowsExportModal
          config={config}
          isLightBg={isLightBg}
          onClose={() => setExportOpen(false)}
          onNotify={notify}
        />
      )}

      {/* Minimal inline toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 left-5 z-50 px-3.5 py-2 rounded-lg border text-xs font-medium shadow-lg backdrop-blur-xl ${
            isLightBg
              ? 'bg-slate-900 text-white border-slate-800'
              : 'bg-[#181822]/95 text-[#F4F4F8] border-white/[0.12]'
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
