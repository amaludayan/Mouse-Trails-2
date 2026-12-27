import { useMemo, useState } from 'react';
import { Check, Copy, Download, Monitor, Globe, X } from 'lucide-react';
import { TrailConfig } from '../types/trail';
import {
  downloadTextFile,
  generateDisableWindowsTrailBat,
  generateLauncherBat,
  generatePowerShellOverlay,
  generateUserscript,
} from '../utils/windowsExport';

interface WindowsExportModalProps {
  config: TrailConfig;
  isLightBg: boolean;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

type ExportTab = 'windows11' | 'browser';

export function WindowsExportModal({
  config,
  isLightBg,
  onClose,
  onNotify,
}: WindowsExportModalProps) {
  const [tab, setTab] = useState<ExportTab>('windows11');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const psScript = useMemo(() => generatePowerShellOverlay(config), [config]);
  const batLauncher = useMemo(() => generateLauncherBat(), []);
  const disableTrailBat = useMemo(() => generateDisableWindowsTrailBat(), []);
  const userscript = useMemo(() => generateUserscript(config), [config]);

  const copyText = async (text: string, key: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      onNotify(`Copied ${label} to clipboard`);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      onNotify('Could not copy automatically — please use Download');
    }
  };

  const panelSurface = isLightBg
    ? 'bg-white border-slate-200 text-slate-900'
    : 'bg-[#101018] border-white/[0.1] text-[#F4F4F8]';
  const subtle = isLightBg ? 'text-slate-500' : 'text-[#8E8EA2]';
  const divider = isLightBg ? 'border-slate-200' : 'border-white/[0.08]';
  const segBg = isLightBg ? 'bg-slate-100' : 'bg-white/[0.05]';
  const segActive = isLightBg ? 'bg-white text-slate-900 shadow-sm' : 'bg-white/[0.14] text-white';
  const segInactive = isLightBg ? 'text-slate-600 hover:text-slate-900' : 'text-[#A0A0B2] hover:text-white';
  const codeBox = isLightBg
    ? 'bg-slate-50 border-slate-200 text-slate-800'
    : 'bg-[#09090D] border-white/[0.08] text-[#C8CAD8]';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Export neon mouse trail for Windows 11"
        className={`w-full max-w-3xl max-h-[86vh] rounded-2xl border shadow-2xl flex flex-col overflow-hidden ${panelSurface}`}
      >
        {/* Header */}
        <div className={`px-6 py-4 border-b flex items-center justify-between gap-4 ${divider}`}>
          <div>
            <h2 className="text-base font-semibold tracking-tight">Use on Your Windows 11 Laptop</h2>
            <p className={`text-xs mt-0.5 ${subtle}`}>
              Browsers cannot draw outside their tab — download this native click-through overlay with your exact settings.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export guide"
            className={`p-2 rounded-lg transition-colors cursor-pointer shrink-0 ${
              isLightBg ? 'hover:bg-slate-100 text-slate-600' : 'hover:bg-white/[0.08] text-[#A0A0B2]'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Bar */}
        <div className={`px-6 pt-4 pb-3 border-b ${divider}`}>
          <div className={`inline-flex p-1 rounded-lg ${segBg}`}>
            <button
              type="button"
              onClick={() => setTab('windows11')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'windows11' ? segActive : segInactive
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              <span>Windows 11 Desktop Overlay</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('browser')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'browser' ? segActive : segInactive
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Chrome / Edge Userscript</span>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5 studio-scroll">
          {tab === 'windows11' ? (
            <>
              {/* Current settings summary */}
              <div className={`flex flex-wrap items-center gap-x-3 gap-y-1 text-xs ${subtle}`}>
                <span className="font-medium" style={{ color: config.primaryColor }}>
                  {config.style.charAt(0).toUpperCase() + config.style.slice(1)} style
                </span>
                <span aria-hidden="true">·</span>
                <span>Click: {config.clickEffect === 'none' ? 'Off' : config.clickEffect}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{config.trailLength} pts</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{config.fadeMs} ms fade</span>
                <span aria-hidden="true">·</span>
                <span>Ctrl + Alt + M for normal mouse</span>
              </div>

              {/* Download Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    downloadTextFile('NeonTrail.ps1', psScript);
                    onNotify('Downloaded NeonTrail.ps1');
                  }}
                  className="flex flex-col items-start gap-1.5 p-3.5 rounded-xl border border-transparent text-left transition-transform active:scale-[0.99] cursor-pointer text-slate-950"
                  style={{ backgroundColor: config.primaryColor }}
                >
                  <span className="flex items-center gap-1.5 text-xs font-semibold">
                    <Download className="w-3.5 h-3.5" />
                    1. NeonTrail.ps1
                  </span>
                  <span className="text-[11px] opacity-80 leading-snug">
                    Main click-through neon overlay with tray menu
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    downloadTextFile('Start_NeonTrail.bat', batLauncher);
                    onNotify('Downloaded Start_NeonTrail.bat');
                  }}
                  className={`flex flex-col items-start gap-1.5 p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                    isLightBg
                      ? 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-900'
                      : 'border-white/[0.1] bg-white/[0.04] hover:bg-white/[0.08] text-white'
                  }`}
                >
                  <span className="flex items-center gap-1.5 text-xs font-semibold">
                    <Download className="w-3.5 h-3.5" />
                    2. Start_NeonTrail.bat
                  </span>
                  <span className={`text-[11px] leading-snug ${subtle}`}>
                    Double-click launcher (put in same folder)
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    downloadTextFile('Disable_Windows_Trail.bat', disableTrailBat);
                    onNotify('Downloaded Disable_Windows_Trail.bat');
                  }}
                  className={`flex flex-col items-start gap-1.5 p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                    isLightBg
                      ? 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-900'
                      : 'border-white/[0.1] bg-white/[0.04] hover:bg-white/[0.08] text-white'
                  }`}
                >
                  <span className="flex items-center gap-1.5 text-xs font-semibold">
                    <Download className="w-3.5 h-3.5" />
                    3. Fix Old Trail.bat
                  </span>
                  <span className={`text-[11px] leading-snug ${subtle}`}>
                    Turns off built-in Windows 11 pointer trail
                  </span>
                </button>
              </div>

              {/* Clean Steps */}
              <div className={`space-y-2.5 pt-2 border-t ${divider}`}>
                <h3 className="text-xs font-semibold">Quick Setup on Windows 11 (No installs needed)</h3>
                <ol className={`text-xs space-y-2 leading-relaxed list-decimal list-inside ${subtle}`}>
                  <li>
                    Put <strong className={isLightBg ? 'text-slate-900' : 'text-white'}>NeonTrail.ps1</strong> and{' '}
                    <strong className={isLightBg ? 'text-slate-900' : 'text-white'}>Start_NeonTrail.bat</strong> in the same folder on your laptop (for example, your Desktop or Documents).
                  </li>
                  <li>
                    Double-click <strong className={isLightBg ? 'text-slate-900' : 'text-white'}>Start_NeonTrail.bat</strong>. Your custom neon trail launches right away and clicks pass straight through to all apps.
                  </li>
                  <li>
                    Press <strong className={isLightBg ? 'text-slate-900' : 'text-white'}>Ctrl + Alt + M</strong> anytime to switch back to your normal mouse (or right-click the tray icon near the Windows clock to toggle or exit).
                  </li>
                  <li>
                    To remove the old Windows trail manually too: open{' '}
                    <strong className={isLightBg ? 'text-slate-900' : 'text-white'}>Settings → Bluetooth & devices → Mouse → Additional mouse settings → Pointer Options</strong> and uncheck{' '}
                    <em>Display pointer trails</em>.
                  </li>
                </ol>
              </div>

              {/* Code preview */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-medium ${subtle}`}>Preview: NeonTrail.ps1</span>
                  <button
                    type="button"
                    onClick={() => copyText(psScript, 'ps1', 'NeonTrail.ps1')}
                    className={`flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                      isLightBg
                        ? 'text-slate-700 hover:bg-slate-100'
                        : 'text-[#C8CAD8] hover:bg-white/[0.08]'
                    }`}
                  >
                    {copiedKey === 'ps1' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedKey === 'ps1' ? 'Copied' : 'Copy Script'}</span>
                  </button>
                </div>
                <pre
                  className={`p-3.5 rounded-xl border font-mono text-[11px] leading-relaxed overflow-auto max-h-52 studio-scroll ${codeBox}`}
                >
                  {psScript}
                </pre>
              </div>
            </>
          ) : (
            <>
              <div className="space-y-2">
                <p className={`text-xs leading-relaxed ${subtle}`}>
                  Prefer the trail inside Chrome, Edge, or Brave on Windows 11? Install this userscript with Tampermonkey or Violentmonkey to get your exact neon trail across every tab. Press{' '}
                  <strong className={isLightBg ? 'text-slate-900' : 'text-white'}>Alt + M</strong> on any webpage to bring back your normal mouse.
                </p>
                <div className="flex items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      downloadTextFile('lumentrail.user.js', userscript, 'application/javascript;charset=utf-8');
                      onNotify('Downloaded lumentrail.user.js');
                    }}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer text-slate-950"
                    style={{ backgroundColor: config.primaryColor }}
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Userscript</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => copyText(userscript, 'userscript', 'browser userscript')}
                    className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                      isLightBg
                        ? 'border-slate-200 hover:bg-slate-100 text-slate-800'
                        : 'border-white/[0.12] hover:bg-white/[0.08] text-white'
                    }`}
                  >
                    {copiedKey === 'userscript' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedKey === 'userscript' ? 'Copied' : 'Copy Code'}</span>
                  </button>
                </div>
              </div>

              <pre
                className={`p-3.5 rounded-xl border font-mono text-[11px] leading-relaxed overflow-auto max-h-72 studio-scroll ${codeBox}`}
              >
                {userscript}
              </pre>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
