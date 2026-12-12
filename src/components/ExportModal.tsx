import React, { useEffect, useRef, useState } from 'react';
import { Download, Film, X } from 'lucide-react';
import { SimulationConfig } from '../engine/types';
import {
  ExportFPS,
  ExportMode,
  ExportResolution,
  VideoExporter,
  VideoExportProgress,
} from '../engine/VideoExporter';

interface ExportModalProps {
  open: boolean;
  config: SimulationConfig;
  onUpdateConfig: (partial: Partial<SimulationConfig>) => void;
  onClose: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  open,
  config,
  onUpdateConfig,
  onClose,
}) => {
  const [resolution, setResolution] = useState<ExportResolution>('1080p');
  const [fps, setFps] = useState<ExportFPS>(60);
  const [mode, setMode] = useState<ExportMode>('full_match');
  const [clipDurationSec, setClipDurationSec] = useState<number>(30);
  const [progress, setProgress] = useState<VideoExportProgress | null>(null);
  const exporterRef = useRef<VideoExporter | null>(null);

  useEffect(() => {
    return () => {
      exporterRef.current?.cancel();
    };
  }, []);

  if (!open) return null;

  const isRendering =
    progress?.phase === 'preparing' ||
    progress?.phase === 'rendering' ||
    progress?.phase === 'muxing';

  const handleStartExport = () => {
    if (progress?.downloadUrl) {
      URL.revokeObjectURL(progress.downloadUrl);
    }
    const exporter = new VideoExporter();
    exporterRef.current = exporter;

    exporter.exportMP4(
      {
        resolution,
        fps,
        mode,
        clipDurationSec: mode === 'fixed_clip' ? clipDurationSec : 1800,
        config,
      },
      (p) => setProgress(p)
    );
  };

  const handleCancel = () => {
    exporterRef.current?.cancel();
  };

  const handleClose = () => {
    if (isRendering) return;
    if (progress?.downloadUrl) {
      URL.revokeObjectURL(progress.downloadUrl);
    }
    setProgress(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-lg rounded-2xl border border-slate-700/80 bg-[#0a101f] p-6 text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <Film className="h-5 w-5 text-sky-400" />
            <h2 className="font-display text-lg font-bold text-white">
              Exportar Vídeo MP4 (16:9 Limpo)
            </h2>
          </div>
          <button
            onClick={handleClose}
            disabled={isRendering}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-40"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-4 text-sm">
          <p className="text-xs text-slate-400 leading-relaxed">
            Renderização quadro a quadro com relógio determinístico em 16:9, sem controles na
            tela, reproduzindo fielmente a semente atual ({config.seed}) até a linha de chegada.
          </p>

          {/* Resolution */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">
              Resolução
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                disabled={isRendering}
                onClick={() => setResolution('1080p')}
                className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                  resolution === '1080p'
                    ? 'border-sky-400 bg-sky-500 text-slate-950'
                    : 'border-slate-700 bg-slate-800/70 text-slate-300 hover:text-white'
                }`}
              >
                1920x1080 (Full HD)
              </button>
              <button
                disabled={isRendering}
                onClick={() => setResolution('4k')}
                className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                  resolution === '4k'
                    ? 'border-sky-400 bg-sky-500 text-slate-950'
                    : 'border-slate-700 bg-slate-800/70 text-slate-300 hover:text-white'
                }`}
              >
                3840x2160 (4K UHD)
              </button>
            </div>
          </div>

          {/* FPS */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">
              Taxa de Quadros
            </label>
            <div className="grid grid-cols-2 gap-2">
              {([30, 60] as const).map((val) => (
                <button
                  key={val}
                  disabled={isRendering}
                  onClick={() => setFps(val)}
                  className={`rounded-lg border px-3 py-2 text-xs font-mono-num font-semibold transition-colors ${
                    fps === val
                      ? 'border-sky-400 bg-sky-500 text-slate-950'
                      : 'border-slate-700 bg-slate-800/70 text-slate-300 hover:text-white'
                  }`}
                >
                  {val} FPS
                </button>
              ))}
            </div>
          </div>

          {/* Capture Mode */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">
              Duração da Gravação
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                disabled={isRendering}
                onClick={() => setMode('full_match')}
                className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                  mode === 'full_match'
                    ? 'border-sky-400 bg-sky-500 text-slate-950'
                    : 'border-slate-700 bg-slate-800/70 text-slate-300 hover:text-white'
                }`}
              >
                Partida Completa (até Vencedor)
              </button>
              <button
                disabled={isRendering}
                onClick={() => setMode('fixed_clip')}
                className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                  mode === 'fixed_clip'
                    ? 'border-sky-400 bg-sky-500 text-slate-950'
                    : 'border-slate-700 bg-slate-800/70 text-slate-300 hover:text-white'
                }`}
              >
                Clipe Fixo
              </button>
            </div>

            {mode === 'fixed_clip' && (
              <div className="mt-2 grid grid-cols-3 gap-2">
                {[15, 30, 60].map((sec) => (
                  <button
                    key={sec}
                    disabled={isRendering}
                    onClick={() => setClipDurationSec(sec)}
                    className={`rounded-lg border py-1.5 text-xs font-mono-num font-semibold ${
                      clipDurationSec === sec
                        ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                        : 'border-slate-700 bg-slate-800/50 text-slate-400'
                    }`}
                  >
                    {sec} segundos
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Intro & Ending Kids Options */}
          <div className="rounded-xl border border-slate-700/70 bg-slate-900/60 p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-sky-300">
                Canal Infantil (Intro &amp; Ending)
              </span>
              <input
                type="text"
                maxLength={28}
                disabled={isRendering}
                value={config.channelName}
                onChange={(e) => onUpdateConfig({ channelName: e.target.value })}
                placeholder="SUPER PONTE KIDS"
                className="w-44 rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs font-semibold text-white focus:border-sky-400 focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-300">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={isRendering}
                  checked={config.enableIntro}
                  onChange={(e) => onUpdateConfig({ enableIntro: e.target.checked })}
                  className="h-3.5 w-3.5 accent-sky-400"
                />
                <span>Incluir Intro (3,6s)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={isRendering}
                  checked={config.enableEnding}
                  onChange={(e) => onUpdateConfig({ enableEnding: e.target.checked })}
                  className="h-3.5 w-3.5 accent-sky-400"
                />
                <span>Incluir Ending (5,5s)</span>
              </label>
            </div>
          </div>

          {/* Progress Area */}
          {progress && (
            <div className="rounded-xl border border-slate-700/80 bg-slate-900/80 p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-200">{progress.statusLabel}</span>
                <span className="font-mono-num font-bold text-sky-400">
                  {progress.percent}%
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full transition-[width] duration-150 ${
                    progress.phase === 'error'
                      ? 'bg-rose-500'
                      : progress.phase === 'done'
                      ? 'bg-emerald-400'
                      : 'bg-sky-500'
                  }`}
                  style={{ width: `${progress.percent}%` }}
                />
              </div>
              {progress.errorMessage && (
                <p className="text-xs text-rose-300 pt-1">{progress.errorMessage}</p>
              )}
              <div className="flex justify-between text-[11px] font-mono-num text-slate-400">
                <span>
                  Frame {progress.currentFrame} (
                  {Math.floor(progress.currentFrame / fps / 60)}:
                  {String(Math.floor((progress.currentFrame / fps) % 60)).padStart(2, '0')} de vídeo)
                </span>
                <span>Decorrido {progress.elapsedRenderSec.toFixed(1)}s</span>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-2">
            {isRendering ? (
              <button
                onClick={handleCancel}
                className="rounded-lg border border-rose-500/50 bg-rose-500/15 px-4 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/25"
              >
                Cancelar Renderização
              </button>
            ) : (
              <>
                {progress?.phase === 'done' && progress.downloadUrl && (
                  <a
                    href={progress.downloadUrl}
                    download={progress.fileName}
                    className="flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 transition-colors"
                  >
                    <Download className="h-4 w-4" />
                    <span>Baixar MP4</span>
                  </a>
                )}
                <button
                  onClick={handleStartExport}
                  className="flex items-center gap-2 rounded-lg bg-sky-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-sky-400 transition-colors"
                >
                  <Film className="h-4 w-4" />
                  <span>
                    {progress?.phase === 'done'
                      ? 'Exportar Novamente'
                      : 'Iniciar Renderização MP4'}
                  </span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
