import React from 'react';
import {
  Camera,
  Eye,
  EyeOff,
  Film,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  SlidersHorizontal,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CameraMode,
  CompetitorRecord,
  PERSONALITY_LABELS,
  SimulationConfig,
  SimulationSnapshot,
} from '../engine/types';

interface BroadcastHUDProps {
  snapshot: SimulationSnapshot;
  config: SimulationConfig;
  paused: boolean;
  muted: boolean;
  cleanMode: boolean;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onToggleCleanMode: () => void;
  onRestartSame: () => void;
  onNewCourse: () => void;
  onSpeedChange: (speed: SimulationConfig['speedMultiplier']) => void;
  onCameraChange: (cam: CameraMode) => void;
  onOpenConfig: () => void;
  onOpenExport: () => void;
}

const CAMERA_OPTIONS: { id: CameraMode; label: string }[] = [
  { id: 'auto', label: 'Auto' },
  { id: 'follow', label: 'Seguir' },
  { id: 'main', label: 'Principal' },
  { id: 'side', label: 'Lateral' },
  { id: 'front', label: 'Frontal' },
  { id: 'suspense', label: 'Suspense' },
  { id: 'aerial', label: 'Aérea' },
];

const STATE_LABEL: Record<CompetitorRecord['state'], string> = {
  waiting: 'Aguardando',
  approaching: 'Entrando',
  hesitating: 'Escolhendo',
  jumping: 'Saltando',
  landing: 'Na placa',
  falling: 'Caindo',
  celebrating: 'Final',
  eliminated: 'Eliminado',
  audience: 'Na plateia',
  winner: 'Vencedor',
};

export const BroadcastHUD: React.FC<BroadcastHUDProps> = ({
  snapshot,
  config,
  paused,
  muted,
  cleanMode,
  onTogglePause,
  onToggleMute,
  onToggleCleanMode,
  onRestartSame,
  onNewCourse,
  onSpeedChange,
  onCameraChange,
  onOpenConfig,
  onOpenExport,
}) => {
  if (cleanMode) {
    return (
      <div className="pointer-events-none fixed inset-0 z-20 flex items-end justify-end p-4">
        <button
          onClick={onToggleCleanMode}
          title="Mostrar interface (H)"
          className="pointer-events-auto flex items-center gap-2 rounded-lg border border-slate-700/70 bg-[#090e1a]/80 px-3 py-2 text-xs font-medium text-slate-300 opacity-35 transition-opacity hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          <Eye className="h-3.5 w-3.5" />
          <span>Mostrar HUD (H)</span>
        </button>
      </div>
    );
  }

  const calloutStyle =
    snapshot.calloutTone === 'danger'
      ? 'border-rose-500/70 bg-rose-950/90 text-rose-100'
      : snapshot.calloutTone === 'success'
      ? 'border-emerald-400/70 bg-emerald-950/90 text-emerald-100'
      : snapshot.calloutTone === 'victory'
      ? 'border-amber-400/80 bg-amber-950/90 text-amber-100'
      : snapshot.calloutTone === 'suspense'
      ? 'border-sky-400/70 bg-slate-900/92 text-sky-100'
      : 'border-slate-700/70 bg-[#0b1222]/90 text-slate-100';

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4">
      {/* TOP BROADCAST HEADER */}
      <header className="pointer-events-auto flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-700/60 bg-[#090f1d]/88 px-4 py-2.5 shadow-lg">
        {/* Left: Brand & Round Metrics */}
        <div className="flex items-center gap-5 min-w-0">
          <h1 className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0">
            CRYSTAL BRIDGE
          </h1>
          <div className="hidden md:flex items-center gap-2.5 text-xs text-slate-300 font-mono-num whitespace-nowrap">
            <span>Rodada {snapshot.round}</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span>
              Restantes {snapshot.remainingCount}/{snapshot.totalCompetitors}
            </span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span>
              Etapa {String(snapshot.currentStep).padStart(2, '0')}/
              {String(snapshot.totalSteps).padStart(2, '0')}
            </span>
          </div>
        </div>

        {/* Center/Right: Action Controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          {/* Speed selector */}
          <div className="hidden lg:flex items-center rounded-lg border border-slate-700/70 bg-slate-900/80 p-0.5">
            {([0.5, 1, 2, 4, 8] as const).map((spd) => (
              <button
                key={spd}
                onClick={() => onSpeedChange(spd)}
                className={`px-2 py-1 text-xs font-mono-num font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  config.speedMultiplier === spd
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>

          <button
            onClick={onTogglePause}
            className="flex items-center gap-1.5 rounded-lg border border-slate-700/70 bg-slate-800/85 px-3 py-1.5 text-xs font-semibold text-slate-100 hover:bg-slate-700/90 transition-colors whitespace-nowrap shrink-0"
          >
            {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            <span>{paused ? 'Continuar' : 'Pausar'}</span>
          </button>

          <button
            onClick={onRestartSame}
            title="Repetir mesma sequência"
            className="flex items-center gap-1.5 rounded-lg border border-slate-700/70 bg-slate-800/85 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700/90 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Repetir</span>
          </button>

          <button
            onClick={onNewCourse}
            title="Gerar novo percurso"
            className="flex items-center gap-1.5 rounded-lg border border-slate-700/70 bg-slate-800/85 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700/90 transition-colors whitespace-nowrap shrink-0"
          >
            <Shuffle className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Novo Percurso</span>
          </button>

          <button
            onClick={onToggleMute}
            title={muted ? 'Ativar áudio' : 'Silenciar áudio'}
            className="flex items-center justify-center rounded-lg border border-slate-700/70 bg-slate-800/85 p-1.5 text-slate-200 hover:bg-slate-700/90 transition-colors shrink-0"
          >
            {muted ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <button
            onClick={onOpenConfig}
            className="flex items-center gap-1.5 rounded-lg border border-slate-700/70 bg-slate-800/85 px-3 py-1.5 text-xs font-semibold text-slate-100 hover:bg-slate-700/90 transition-colors whitespace-nowrap shrink-0"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Configurar</span>
          </button>

          <button
            onClick={onOpenExport}
            className="flex items-center gap-1.5 rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-sky-400 transition-colors whitespace-nowrap shrink-0"
          >
            <Film className="h-3.5 w-3.5" />
            <span>Exportar MP4</span>
          </button>

          <button
            onClick={onToggleCleanMode}
            title="Ocultar controles para vídeo limpo (H)"
            className="flex items-center gap-1.5 rounded-lg border border-slate-700/70 bg-slate-800/85 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700/90 transition-colors whitespace-nowrap shrink-0"
          >
            <EyeOff className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">Vídeo Limpo</span>
          </button>
        </div>
      </header>

      {/* MIDDLE ROW: LEFT COMPETITORS LIST | OPEN 3D VIEWPORT | RIGHT COLLECTIVE MEMORY */}
      <div className="my-2 flex flex-1 items-stretch justify-between gap-3 min-h-0">
        {/* LEFT PANEL: COMPETITORS */}
        <aside className="pointer-events-auto hidden md:flex w-56 flex-col rounded-xl border border-slate-700/60 bg-[#090f1d]/84 overflow-hidden shrink-0">
          <div className="flex items-center justify-between border-b border-slate-700/60 px-3 py-2">
            <span className="text-xs font-semibold text-slate-200">Competidores</span>
            <span className="text-xs font-mono-num text-slate-400">
              {snapshot.remainingCount} vivos
            </span>
          </div>
          <div className="hud-scroll flex-1 overflow-y-auto px-2 py-1.5 space-y-1">
            {snapshot.competitors.map((comp) => {
              const isActive = comp.id === snapshot.activeCompetitorId;
              const isEliminated =
                comp.state === 'eliminated' || comp.state === 'audience';
              const isWinner = comp.state === 'winner';
              return (
                <div
                  key={comp.id}
                  className={`flex items-center justify-between rounded-lg px-2 py-1.5 text-xs transition-colors ${
                    isActive
                      ? 'bg-sky-500/20 border border-sky-400/50 text-white'
                      : isWinner
                      ? 'bg-amber-500/20 border border-amber-400/50 text-amber-100'
                      : isEliminated
                      ? 'text-slate-500 opacity-60'
                      : 'text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="h-3 w-3 rounded-sm shrink-0"
                      style={{ backgroundColor: comp.colorHex }}
                    />
                    <span className="font-mono-num font-bold">#{comp.numberLabel}</span>
                    <span className="truncate text-[11px] text-slate-400">
                      {PERSONALITY_LABELS[comp.personality]}
                    </span>
                  </div>
                  <span
                    className={`ml-1 text-[11px] font-medium shrink-0 ${
                      isWinner
                        ? 'text-amber-300'
                        : isActive
                        ? 'text-sky-300'
                        : isEliminated
                        ? 'text-rose-400/80'
                        : 'text-slate-400'
                    }`}
                  >
                    {STATE_LABEL[comp.state]}
                  </span>
                </div>
              );
            })}
          </div>
        </aside>

        {/* CENTER: OPEN 3D SCENE + VICTORY BANNER IF WINNER */}
        <div className="relative flex flex-1 flex-col items-center justify-center pointer-events-none">
          {snapshot.winner && (
            <div className="animate-callout flex flex-col items-center rounded-2xl border border-amber-400/75 bg-[#0a1122]/92 px-8 py-5 text-center shadow-2xl">
              <div className="flex items-center gap-2 text-amber-300 mb-1">
                <Trophy className="h-6 w-6" />
                <span className="font-display text-sm font-bold tracking-wider">
                  DESAFIO CONCLUÍDO
                </span>
              </div>
              <div className="font-display text-4xl sm:text-5xl font-black tracking-tight text-white">
                VENCEDOR!
              </div>
              <div className="mt-3 flex items-center gap-3 text-sm font-semibold text-slate-200">
                <span
                  className="h-4 w-4 rounded-sm"
                  style={{ backgroundColor: snapshot.winner.colorHex }}
                />
                <span className="font-mono-num text-base font-bold text-white">
                  Competidor #{snapshot.winner.numberLabel}
                </span>
                <span className="text-slate-500">·</span>
                <span>{PERSONALITY_LABELS[snapshot.winner.personality]}</span>
                <span className="text-slate-500">·</span>
                <span className="font-mono-num">Tentativa {snapshot.attemptNumber}</span>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT PANEL: COLLECTIVE MEMORY */}
        <aside className="pointer-events-auto hidden md:flex w-56 flex-col rounded-xl border border-slate-700/60 bg-[#090f1d]/84 overflow-hidden shrink-0">
          <div className="border-b border-slate-700/60 px-3 py-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-200">Memória Coletiva</span>
              <span className="text-xs font-mono-num text-sky-300">
                {snapshot.totalDiscovered}/{snapshot.totalSteps}
              </span>
            </div>
            <div className="mt-1 flex items-center gap-2 text-[11px] font-mono-num text-slate-400">
              <span className="text-emerald-400">Acertos {snapshot.totalHits}</span>
              <span aria-hidden="true">·</span>
              <span className="text-rose-400">Quedas {snapshot.totalFalls}</span>
            </div>
          </div>

          <div className="hud-scroll flex-1 overflow-y-auto px-2.5 py-2 space-y-1">
            {snapshot.memory.map((step) => (
              <div
                key={step.stepIndex}
                className="flex items-center justify-between gap-2 text-[11px] font-mono-num"
              >
                <span className="w-6 text-slate-400">
                  {String(step.stepIndex + 1).padStart(2, '0')}
                </span>
                <div className="grid flex-1 grid-cols-2 gap-1.5">
                  <div
                    className={`rounded py-0.5 text-center font-semibold border ${
                      step.left === 'safe'
                        ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-200'
                        : step.left === 'broken'
                        ? 'border-rose-500/40 bg-rose-500/15 text-rose-300 line-through'
                        : 'border-slate-700/60 bg-slate-800/60 text-slate-500'
                    }`}
                  >
                    E
                  </div>
                  <div
                    className={`rounded py-0.5 text-center font-semibold border ${
                      step.right === 'safe'
                        ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-200'
                        : step.right === 'broken'
                        ? 'border-rose-500/40 bg-rose-500/15 text-rose-300 line-through'
                        : 'border-slate-700/60 bg-slate-800/60 text-slate-500'
                    }`}
                  >
                    D
                  </div>
                </div>
              </div>
            ))}
          </div>
        </aside>
      </div>

      {/* BOTTOM BROADCAST BAR + ANIMATED SUSPENSE CALLOUT */}
      <footer className="flex flex-col items-center gap-2">
        {/* Animated Callout */}
        <div
          key={snapshot.calloutKey}
          className={`animate-callout pointer-events-none rounded-lg border px-5 py-1.5 font-display text-base sm:text-xl font-black tracking-wide shadow-xl ${calloutStyle}`}
        >
          {snapshot.calloutText}
        </div>

        {/* Bottom Progress & Camera Dock */}
        <div className="pointer-events-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-700/60 bg-[#090f1d]/88 px-4 py-2.5">
          {/* Active Attempt Info */}
          <div className="flex items-center gap-2.5 text-xs">
            <span
              className="h-3.5 w-3.5 rounded-sm shrink-0"
              style={{ backgroundColor: snapshot.activeCompetitorColor }}
            />
            <span className="font-mono-num font-bold text-white">
              Tentativa #{snapshot.attemptNumber}
            </span>
            <span className="text-slate-500">·</span>
            <span className="text-slate-200 font-semibold">
              Competidor {snapshot.activeCompetitorNumber}
            </span>
            <span className="hidden sm:inline text-slate-500">·</span>
            <span className="hidden sm:inline text-slate-400">
              {PERSONALITY_LABELS[snapshot.activePersonality]}
            </span>
          </div>

          {/* Bridge Progress Bar */}
          <div className="flex flex-1 items-center gap-3 min-w-[180px] max-w-md">
            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-800 border border-slate-700/70">
              <div
                className="h-full bg-gradient-to-r from-sky-500 to-cyan-300 transition-[width] duration-200"
                style={{ width: `${Math.round(snapshot.progressRatio * 100)}%` }}
              />
            </div>
            <span className="text-xs font-mono-num font-bold text-sky-300 w-10 text-right">
              {Math.round(snapshot.progressRatio * 100)}%
            </span>
          </div>

          {/* Camera Selector */}
          <div className="flex flex-wrap items-center gap-1">
            <Camera className="h-3.5 w-3.5 text-slate-400 mr-1 hidden sm:block" />
            {CAMERA_OPTIONS.map((cam) => (
              <button
                key={cam.id}
                onClick={() => onCameraChange(cam.id)}
                className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  config.cameraMode === cam.id
                    ? 'bg-sky-500 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                {cam.label}
              </button>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
};
