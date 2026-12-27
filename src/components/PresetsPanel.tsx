import { useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { TrailConfig, TrailPreset } from '../types/trail';

interface PresetsPanelProps {
  builtinPresets: TrailPreset[];
  customPresets: TrailPreset[];
  currentConfig: TrailConfig;
  isLightBg: boolean;
  onSelect: (preset: TrailPreset) => void;
  onSaveCustom: (name: string) => void;
  onDeleteCustom: (id: string) => void;
  onClose: () => void;
}

export function PresetsPanel({
  builtinPresets,
  customPresets,
  currentConfig,
  isLightBg,
  onSelect,
  onSaveCustom,
  onDeleteCustom,
  onClose,
}: PresetsPanelProps) {
  const [name, setName] = useState('');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onSaveCustom(trimmed);
    setName('');
  };

  const panelSurface = isLightBg
    ? 'bg-white/95 border-slate-200 text-slate-900'
    : 'bg-[#101018]/95 border-white/[0.09] text-[#F4F4F8]';
  const subtleText = isLightBg ? 'text-slate-500' : 'text-[#8E8EA2]';
  const divider = isLightBg ? 'border-slate-200/80' : 'border-white/[0.07]';
  const cardCls = isLightBg
    ? 'border-slate-200 hover:border-slate-400 bg-slate-50/70'
    : 'border-white/[0.08] hover:border-white/25 bg-white/[0.025]';

  const renderCard = (preset: TrailPreset) => {
    const isMatch =
      currentConfig.style === preset.config.style &&
      currentConfig.primaryColor.toLowerCase() === preset.config.primaryColor.toLowerCase() &&
      currentConfig.trailLength === preset.config.trailLength &&
      currentConfig.rainbowMode === preset.config.rainbowMode;

    return (
      <div
        key={preset.id}
        className={`group relative rounded-xl border p-4 transition-colors flex flex-col justify-between gap-3 ${cardCls}`}
        style={isMatch ? { borderColor: preset.config.primaryColor } : undefined}
      >
        <div className="space-y-2">
          {/* Compact visual trail preview bar */}
          <div className="h-2 w-full rounded-full overflow-hidden bg-black/25">
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${Math.max(28, Math.min(100, (preset.config.trailLength / 36) * 100))}%`,
                background:
                  preset.config.rainbowMode || preset.config.colorFlow === 'spectrum'
                    ? 'linear-gradient(90deg, #22D3EE, #A78BFA, #FB7185, #FBBF24)'
                    : preset.config.colorFlow === 'tri'
                      ? `linear-gradient(90deg, ${preset.config.secondaryColor}40, ${preset.config.midColor}, ${preset.config.primaryColor})`
                      : `linear-gradient(90deg, ${preset.config.secondaryColor}40, ${preset.config.primaryColor})`,
              }}
            />
          </div>
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold tracking-tight">{preset.name}</h3>
              <p className={`text-xs mt-0.5 leading-relaxed ${subtleText}`}>
                {preset.description}
              </p>
            </div>
            {preset.isCustom && (
              <button
                type="button"
                onClick={() => onDeleteCustom(preset.id)}
                title="Delete preset"
                className={`p-1 rounded-md transition-colors cursor-pointer ${
                  isLightBg
                    ? 'text-slate-400 hover:text-red-600'
                    : 'text-[#6F6F82] hover:text-red-400'
                }`}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between pt-1">
          <span className={`text-[11px] font-mono tabular-nums ${subtleText}`}>
            {preset.config.style} · {preset.config.clickEffect || 'ripple'} · {preset.config.trailLength} pts
          </span>
          <button
            type="button"
            onClick={() => onSelect(preset)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              isMatch
                ? isLightBg
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-950'
                : isLightBg
                  ? 'bg-slate-200/80 text-slate-800 hover:bg-slate-900 hover:text-white'
                  : 'bg-white/[0.08] text-white hover:bg-white/[0.16]'
            }`}
          >
            {isMatch ? 'Applied' : 'Apply'}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 lg:pr-[340px] bg-black/45 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Trail presets"
        className={`w-full max-w-3xl max-h-[82vh] rounded-2xl border shadow-2xl flex flex-col overflow-hidden ${panelSurface}`}
      >
        <div className={`px-6 py-4 border-b flex items-center justify-between ${divider}`}>
          <div>
            <h2 className="text-base font-semibold tracking-tight">Trail Presets</h2>
            <p className={`text-xs mt-0.5 ${subtleText}`}>
              Tuned for crisp, compact motion on Windows 11 screens · Click Apply to test live
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close presets"
            className={`p-2 rounded-lg transition-colors cursor-pointer ${
              isLightBg ? 'hover:bg-slate-100 text-slate-600' : 'hover:bg-white/[0.08] text-[#A0A0B2]'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto studio-scroll space-y-6">
          {/* Save current form */}
          <form onSubmit={handleSave} className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Name your current custom trail..."
              maxLength={40}
              className={`flex-1 px-3.5 py-2 rounded-lg border text-sm focus:outline-none focus:ring-2 ${
                isLightBg
                  ? 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:ring-slate-400'
                  : 'bg-white/[0.04] border-white/[0.1] text-white placeholder:text-white/35 focus:ring-cyan-400/50'
              }`}
            />
            <button
              type="submit"
              disabled={!name.trim()}
              className="px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed text-slate-950"
              style={{ backgroundColor: currentConfig.primaryColor }}
            >
              Save Current
            </button>
          </form>

          {customPresets.length > 0 && (
            <div className="space-y-3">
              <h3 className={`text-xs font-medium ${subtleText}`}>Your Saved Presets</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {customPresets.map(renderCard)}
              </div>
            </div>
          )}

          <div className="space-y-3">
            <h3 className={`text-xs font-medium ${subtleText}`}>Built-in Presets</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {builtinPresets.map(renderCard)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
