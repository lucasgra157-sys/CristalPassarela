import React from 'react';
import { X } from 'lucide-react';
import {
  AudioSettings,
  DifficultyLevel,
  IntelligenceMode,
  SimulationConfig,
} from '../engine/types';

interface ConfigDrawerProps {
  open: boolean;
  config: SimulationConfig;
  audio: AudioSettings;
  onClose: () => void;
  onUpdateConfig: (partial: Partial<SimulationConfig>) => void;
  onUpdateAudio: (next: AudioSettings) => void;
  onPreviewIntro: () => void;
  onPreviewEnding: () => void;
}

const STEP_COUNTS = [10, 15, 20, 30, 40, 50] as const;
const COMPETITOR_COUNTS = [5, 10, 20, 50, 100] as const;
const SPEEDS = [0.5, 1, 2, 4, 8] as const;

const DIFFICULTIES: { id: DifficultyLevel; label: string }[] = [
  { id: 'easy', label: 'Fácil' },
  { id: 'normal', label: 'Normal' },
  { id: 'hard', label: 'Difícil' },
  { id: 'extreme', label: 'Extremo' },
];

const INTELLIGENCE_MODES: { id: IntelligenceMode; label: string }[] = [
  { id: 'random', label: 'Aleatória' },
  { id: 'collective', label: 'Memória Coletiva' },
  { id: 'individual', label: 'Individual' },
  { id: 'mixed', label: 'Competidores Mistos' },
];

export const ConfigDrawer: React.FC<ConfigDrawerProps> = ({
  open,
  config,
  audio,
  onClose,
  onUpdateConfig,
  onUpdateAudio,
  onPreviewIntro,
  onPreviewEnding,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-black/55">
      <div className="hud-scroll flex h-full w-full max-w-md flex-col border-l border-slate-700/70 bg-[#0a101f] text-slate-100 shadow-2xl overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <h2 className="font-display text-lg font-bold text-white">
            Configurações da Simulação
          </h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
            aria-label="Fechar configurações"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-6 p-5 text-sm">
          {/* PERCURSO */}
          <section className="space-y-3">
            <h3 className="text-xs font-bold tracking-wide text-sky-400">Percurso</h3>

            <div>
              <label className="mb-1.5 block text-xs text-slate-300">
                Quantidade de Etapas
              </label>
              <div className="grid grid-cols-6 gap-1.5">
                {STEP_COUNTS.map((s) => (
                  <button
                    key={s}
                    onClick={() => onUpdateConfig({ steps: s })}
                    className={`rounded-lg py-1.5 text-xs font-mono-num font-semibold border transition-colors ${
                      config.steps === s
                        ? 'border-sky-400 bg-sky-500 text-slate-950'
                        : 'border-slate-700 bg-slate-800/70 text-slate-300 hover:text-white'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs text-slate-300">
                Quantidade de Competidores
              </label>
              <div className="grid grid-cols-5 gap-1.5">
                {COMPETITOR_COUNTS.map((c) => (
                  <button
                    key={c}
                    onClick={() => onUpdateConfig({ competitorCount: c })}
                    className={`rounded-lg py-1.5 text-xs font-mono-num font-semibold border transition-colors ${
                      config.competitorCount === c
                        ? 'border-sky-400 bg-sky-500 text-slate-950'
                        : 'border-slate-700 bg-slate-800/70 text-slate-300 hover:text-white'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5 pt-1">
              <div>
                <div className="flex justify-between text-xs text-slate-300 mb-1">
                  <span>Largura da Ponte</span>
                  <span className="font-mono-num">{config.bridgeWidth.toFixed(1)} m</span>
                </div>
                <input
                  type="range"
                  min={4.5}
                  max={9.0}
                  step={0.3}
                  value={config.bridgeWidth}
                  onChange={(e) =>
                    onUpdateConfig({ bridgeWidth: parseFloat(e.target.value) })
                  }
                  className="w-full accent-sky-400"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs text-slate-300 mb-1">
                  <span>Altura da Ponte (Abismo)</span>
                  <span className="font-mono-num">{config.bridgeHeight} m</span>
                </div>
                <input
                  type="range"
                  min={35}
                  max={120}
                  step={5}
                  value={config.bridgeHeight}
                  onChange={(e) =>
                    onUpdateConfig({ bridgeHeight: parseInt(e.target.value, 10) })
                  }
                  className="w-full accent-sky-400"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs text-slate-300 mb-1">
                  <span>Distância Entre Plataformas</span>
                  <span className="font-mono-num">{config.stepDistance.toFixed(1)} m</span>
                </div>
                <input
                  type="range"
                  min={2.8}
                  max={5.2}
                  step={0.2}
                  value={config.stepDistance}
                  onChange={(e) =>
                    onUpdateConfig({ stepDistance: parseFloat(e.target.value) })
                  }
                  className="w-full accent-sky-400"
                />
              </div>
            </div>
          </section>

          <hr className="border-slate-800" />

          {/* DIFICULDADE E INTELIGÊNCIA */}
          <section className="space-y-3">
            <h3 className="text-xs font-bold tracking-wide text-sky-400">
              Dificuldade e Inteligência Artificial
            </h3>

            <div>
              <label className="mb-1.5 block text-xs text-slate-300">Dificuldade</label>
              <div className="grid grid-cols-4 gap-1.5">
                {DIFFICULTIES.map((d) => (
                  <button
                    key={d.id}
                    onClick={() => onUpdateConfig({ difficulty: d.id })}
                    className={`rounded-lg py-1.5 text-xs font-semibold border transition-colors ${
                      config.difficulty === d.id
                        ? 'border-sky-400 bg-sky-500 text-slate-950'
                        : 'border-slate-700 bg-slate-800/70 text-slate-300 hover:text-white'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs text-slate-300">
                Sistema de Inteligência
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {INTELLIGENCE_MODES.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => onUpdateConfig({ intelligenceMode: m.id })}
                    className={`rounded-lg py-1.5 px-2 text-xs font-semibold border transition-colors ${
                      config.intelligenceMode === m.id
                        ? 'border-sky-400 bg-sky-500 text-slate-950'
                        : 'border-slate-700 bg-slate-800/70 text-slate-300 hover:text-white'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          <hr className="border-slate-800" />

          {/* VELOCIDADE E ANIMAÇÃO */}
          <section className="space-y-3">
            <h3 className="text-xs font-bold tracking-wide text-sky-400">
              Velocidade e Tempos de Animação
            </h3>

            <div>
              <label className="mb-1.5 block text-xs text-slate-300">
                Multiplicador de Velocidade
              </label>
              <div className="grid grid-cols-5 gap-1.5">
                {SPEEDS.map((spd) => (
                  <button
                    key={spd}
                    onClick={() => onUpdateConfig({ speedMultiplier: spd })}
                    className={`rounded-lg py-1.5 text-xs font-mono-num font-semibold border transition-colors ${
                      config.speedMultiplier === spd
                        ? 'border-sky-400 bg-sky-500 text-slate-950'
                        : 'border-slate-700 bg-slate-800/70 text-slate-300 hover:text-white'
                    }`}
                  >
                    {spd}x
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5">
              <div>
                <div className="flex justify-between text-xs text-slate-300 mb-1">
                  <span>Tempo de Suspense</span>
                  <span className="font-mono-num">{config.suspenseTime.toFixed(2)} s</span>
                </div>
                <input
                  type="range"
                  min={0.4}
                  max={3.5}
                  step={0.1}
                  value={config.suspenseTime}
                  onChange={(e) =>
                    onUpdateConfig({ suspenseTime: parseFloat(e.target.value) })
                  }
                  className="w-full accent-sky-400"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs text-slate-300 mb-1">
                  <span>Tempo de Caminhada / Salto</span>
                  <span className="font-mono-num">{config.walkTime.toFixed(2)} s</span>
                </div>
                <input
                  type="range"
                  min={0.35}
                  max={1.6}
                  step={0.05}
                  value={config.walkTime}
                  onChange={(e) =>
                    onUpdateConfig({ walkTime: parseFloat(e.target.value) })
                  }
                  className="w-full accent-sky-400"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs text-slate-300 mb-1">
                  <span>Tempo de Queda</span>
                  <span className="font-mono-num">{config.fallTime.toFixed(2)} s</span>
                </div>
                <input
                  type="range"
                  min={1.2}
                  max={3.8}
                  step={0.1}
                  value={config.fallTime}
                  onChange={(e) =>
                    onUpdateConfig({ fallTime: parseFloat(e.target.value) })
                  }
                  className="w-full accent-sky-400"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs text-slate-300 mb-1">
                  <span>Intervalo Entre Competidores</span>
                  <span className="font-mono-num">{config.betweenDelay.toFixed(2)} s</span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={2.5}
                  step={0.1}
                  value={config.betweenDelay}
                  onChange={(e) =>
                    onUpdateConfig({ betweenDelay: parseFloat(e.target.value) })
                  }
                  className="w-full accent-sky-400"
                />
              </div>

              <label className="flex items-center justify-between pt-1 cursor-pointer">
                <span className="text-xs text-slate-300">
                  Continuar indefinidamente após vitória
                </span>
                <input
                  type="checkbox"
                  checked={config.autoContinue}
                  onChange={(e) => onUpdateConfig({ autoContinue: e.target.checked })}
                  className="h-4 w-4 accent-sky-400"
                />
              </label>
            </div>
          </section>

          <hr className="border-slate-800" />

          {/* CANAL INFANTIL: INTRO E ENDING */}
          <section className="space-y-3">
            <h3 className="text-xs font-bold tracking-wide text-sky-400">
              Canal Infantil (Intro e Ending)
            </h3>

            <div>
              <label className="mb-1.5 block text-xs text-slate-300">
                Nome do Canal (exibido na abertura e tela final)
              </label>
              <input
                type="text"
                maxLength={28}
                value={config.channelName}
                onChange={(e) => onUpdateConfig({ channelName: e.target.value })}
                placeholder="SUPER PONTE KIDS"
                className="w-full rounded-lg border border-slate-700 bg-slate-900/90 px-3 py-2 text-xs font-semibold text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
              />
            </div>

            <div className="space-y-2">
              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-xs text-slate-300">
                  Ativar Intro animada no início
                </span>
                <input
                  type="checkbox"
                  checked={config.enableIntro}
                  onChange={(e) => onUpdateConfig({ enableIntro: e.target.checked })}
                  className="h-4 w-4 accent-sky-400"
                />
              </label>

              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-xs text-slate-300">
                  Ativar Ending (Tela Final YouTube Kids)
                </span>
                <input
                  type="checkbox"
                  checked={config.enableEnding}
                  onChange={(e) => onUpdateConfig({ enableEnding: e.target.checked })}
                  className="h-4 w-4 accent-sky-400"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                onClick={onPreviewIntro}
                className="rounded-lg border border-sky-500/50 bg-sky-500/15 py-2 text-xs font-semibold text-sky-200 hover:bg-sky-500/25 transition-colors"
              >
                Visualizar Intro
              </button>
              <button
                onClick={onPreviewEnding}
                className="rounded-lg border border-amber-400/50 bg-amber-500/15 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-500/25 transition-colors"
              >
                Visualizar Ending
              </button>
            </div>
          </section>

          <hr className="border-slate-800" />

          {/* ÁUDIO */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold tracking-wide text-sky-400">
                Áudio e Efeitos Sonoros
              </h3>
              <button
                onClick={() => onUpdateAudio({ ...audio, muted: !audio.muted })}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                  audio.muted
                    ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                    : 'bg-slate-800 text-slate-200 border border-slate-700'
                }`}
              >
                {audio.muted ? 'Som Desligado' : 'Som Ligado'}
              </button>
            </div>

            <div className="space-y-2">
              <div>
                <div className="flex justify-between text-xs text-slate-300 mb-1">
                  <span>Volume Geral</span>
                  <span className="font-mono-num">
                    {Math.round(audio.masterVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={audio.masterVolume}
                  onChange={(e) =>
                    onUpdateAudio({ ...audio, masterVolume: parseFloat(e.target.value) })
                  }
                  className="w-full accent-sky-400"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs text-slate-300 mb-1">
                  <span>Efeitos (Passos, Vidro, Quebra)</span>
                  <span className="font-mono-num">
                    {Math.round(audio.sfxVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={audio.sfxVolume}
                  onChange={(e) =>
                    onUpdateAudio({ ...audio, sfxVolume: parseFloat(e.target.value) })
                  }
                  className="w-full accent-sky-400"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs text-slate-300 mb-1">
                  <span>Música de Suspense e Vitória</span>
                  <span className="font-mono-num">
                    {Math.round(audio.musicVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={audio.musicVolume}
                  onChange={(e) =>
                    onUpdateAudio({ ...audio, musicVolume: parseFloat(e.target.value) })
                  }
                  className="w-full accent-sky-400"
                />
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
