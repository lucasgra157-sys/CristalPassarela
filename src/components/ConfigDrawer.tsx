import React, { useRef } from 'react';
import { ImagePlus, Trash2, X } from 'lucide-react';
import {
  AudioSettings,
  DifficultyLevel,
  IntelligenceMode,
  PlatformImageMode,
  SCENARIO_LABELS,
  ScenarioTheme,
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

const SCENARIO_OPTIONS: { id: ScenarioTheme; swatch: string }[] = [
  { id: 'kpop', swatch: 'from-fuchsia-900 to-pink-400' },
  { id: 'natal', swatch: 'from-sky-900 to-red-500' },
  { id: 'papel', swatch: 'from-amber-200 to-emerald-500' },
  { id: 'fundo_mar', swatch: 'from-cyan-900 to-cyan-400' },
  { id: 'doces', swatch: 'from-pink-400 to-emerald-300' },
  { id: 'espaco', swatch: 'from-slate-950 to-indigo-400' },
  { id: 'princesas', swatch: 'from-purple-400 to-fuchsia-400' },
  { id: 'dinossauros', swatch: 'from-green-900 to-lime-400' },
  { id: 'cyber_abyss', swatch: 'from-slate-900 to-sky-500' },
];

async function resizeImageFileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 512;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        // Center-crop cover so any image aspect ratio fills the crystal tile cleanly
        const scale = Math.max(size / img.width, size / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        const dx = (size - w) * 0.5;
        const dy = (size - h) * 0.5;
        ctx.drawImage(img, dx, dy, w, h);
        resolve(canvas.toDataURL('image/png'));
      };
      img.onerror = () => reject(new Error('Falha ao carregar imagem'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Falha ao ler arquivo'));
    reader.readAsDataURL(file);
  });
}

async function resizeBillboardImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 1280;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/png'));
      };
      img.onerror = () => reject(new Error('Falha ao carregar imagem'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Falha ao ler arquivo'));
    reader.readAsDataURL(file);
  });
}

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
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const billboardInputRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const handleImageFilesSelected = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    const encoded = await Promise.all(
      files.map((f) => resizeImageFileToDataUrl(f).catch(() => null))
    );
    const valid = encoded.filter((x): x is string => Boolean(x));
    if (valid.length > 0) {
      onUpdateConfig({
        platformImages: [...config.platformImages, ...valid],
      });
    }
  };

  const handleRemovePlatformImage = (idx: number) => {
    onUpdateConfig({
      platformImages: config.platformImages.filter((_, i) => i !== idx),
    });
  };

  const handleBillboardFilesSelected = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    const encoded = await Promise.all(
      files.map((f) => resizeBillboardImageToDataUrl(f).catch(() => null))
    );
    const valid = encoded.filter((x): x is string => Boolean(x));
    if (valid.length > 0) {
      onUpdateConfig({
        billboardImages: [...config.billboardImages, ...valid],
      });
    }
  };

  const handleRemoveBillboardImage = (idx: number) => {
    onUpdateConfig({
      billboardImages: config.billboardImages.filter((_, i) => i !== idx),
    });
  };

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

          {/* CENÁRIO 3D */}
          <section className="space-y-3">
            <h3 className="text-xs font-bold tracking-wide text-sky-400">
              Cenário 3D
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {SCENARIO_OPTIONS.map((sc) => (
                <button
                  key={sc.id}
                  onClick={() => onUpdateConfig({ scenario: sc.id })}
                  className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs font-semibold transition-colors ${
                    config.scenario === sc.id
                      ? 'border-sky-400 bg-sky-500/20 text-white'
                      : 'border-slate-700 bg-slate-800/70 text-slate-300 hover:text-white'
                  }`}
                >
                  <span
                    className={`h-4 w-4 rounded-sm bg-gradient-to-br ${sc.swatch} shrink-0 border border-white/20`}
                  />
                  <span className="truncate">{SCENARIO_LABELS[sc.id]}</span>
                </button>
              ))}
            </div>
          </section>

          <hr className="border-slate-800" />

          {/* IMAGENS NAS PLATAFORMAS */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold tracking-wide text-sky-400">
                Imagens nas Plataformas
              </h3>
              {config.platformImages.length > 0 && (
                <button
                  onClick={() => onUpdateConfig({ platformImages: [] })}
                  className="flex items-center gap-1 text-[11px] font-medium text-rose-300 hover:text-rose-200"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>Limpar todas</span>
                </button>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleImageFilesSelected}
              className="hidden"
            />

            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-sky-500/60 bg-sky-500/10 px-3 py-2.5 text-xs font-semibold text-sky-200 hover:bg-sky-500/20 transition-colors"
            >
              <ImagePlus className="h-4 w-4" />
              <span>Adicionar Imagens às Plataformas</span>
            </button>

            <p className="text-[11px] text-slate-400 leading-relaxed">
              {config.platformImages.length === 0
                ? 'Nenhuma imagem adicionada (usando vidro cristalino padrão).'
                : config.platformImages.length === 1
                ? '1 imagem adicionada: ela se repete em todos os pares (esquerda e direita).'
                : config.platformImageMode === 'per_pair'
                ? `${config.platformImages.length} imagens adicionadas: cada par horizontal usa a mesma imagem, intercalando entre as etapas.`
                : `${config.platformImages.length} imagens adicionadas: alternadas entre esquerda e direita.`}
            </p>

            {config.platformImages.length >= 2 && (
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'per_pair', label: 'Mesma imagem no par (E = D)' },
                    { id: 'per_tile', label: 'Alternar E / D' },
                  ] as { id: PlatformImageMode; label: string }[]
                ).map((m) => (
                  <button
                    key={m.id}
                    onClick={() => onUpdateConfig({ platformImageMode: m.id })}
                    className={`rounded-lg border py-1.5 px-2 text-[11px] font-semibold transition-colors ${
                      config.platformImageMode === m.id
                        ? 'border-sky-400 bg-sky-500 text-slate-950'
                        : 'border-slate-700 bg-slate-800/70 text-slate-300 hover:text-white'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            )}

            {config.platformImages.length > 0 && (
              <div className="grid grid-cols-4 gap-2 pt-1">
                {config.platformImages.map((src, idx) => (
                  <div
                    key={`${idx}-${src.slice(0, 24)}`}
                    className="group relative aspect-square overflow-hidden rounded-lg border border-slate-700 bg-slate-900"
                  >
                    <img
                      src={src}
                      alt={`Plataforma ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute bottom-1 left-1 rounded bg-slate-950/80 px-1 text-[10px] font-mono-num font-bold text-white">
                      #{idx + 1}
                    </span>
                    <button
                      onClick={() => handleRemovePlatformImage(idx)}
                      title="Remover imagem"
                      className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded bg-rose-600/90 text-white opacity-85 hover:opacity-100"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <hr className="border-slate-800" />

          {/* IMAGENS DO OUTDOOR GIGANTE */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold tracking-wide text-sky-400">
                Imagens do Outdoor Gigante
              </h3>
              {config.billboardImages.length > 0 && (
                <button
                  onClick={() => onUpdateConfig({ billboardImages: [] })}
                  className="flex items-center gap-1 text-[11px] font-medium text-rose-300 hover:text-rose-200"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>Limpar todas</span>
                </button>
              )}
            </div>

            <input
              ref={billboardInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleBillboardFilesSelected}
              className="hidden"
            />

            <button
              onClick={() => billboardInputRef.current?.click()}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-fuchsia-500/60 bg-fuchsia-500/10 px-3 py-2.5 text-xs font-semibold text-fuchsia-200 hover:bg-fuchsia-500/20 transition-colors"
            >
              <ImagePlus className="h-4 w-4" />
              <span>Importar Imagens para o Outdoor</span>
            </button>

            <p className="text-[11px] text-slate-400 leading-relaxed">
              {config.billboardImages.length === 0
                ? 'Nenhuma imagem importada (usando ilustrações automáticas do tema).'
                : config.billboardImages.length === 1
                ? '1 imagem importada: exibida no outdoor junto com o contador "Restam X!".'
                : `${config.billboardImages.length} imagens importadas: o outdoor alterna entre elas automaticamente durante a partida.`}
            </p>

            {config.billboardImages.length > 0 && (
              <div className="grid grid-cols-4 gap-2 pt-1">
                {config.billboardImages.map((src, idx) => (
                  <div
                    key={`bb-${idx}-${src.slice(0, 24)}`}
                    className="group relative aspect-square overflow-hidden rounded-lg border border-slate-700 bg-slate-900"
                  >
                    <img
                      src={src}
                      alt={`Outdoor ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute bottom-1 left-1 rounded bg-slate-950/80 px-1 text-[10px] font-mono-num font-bold text-white">
                      #{idx + 1}
                    </span>
                    <button
                      onClick={() => handleRemoveBillboardImage(idx)}
                      title="Remover imagem do outdoor"
                      className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded bg-rose-600/90 text-white opacity-85 hover:opacity-100"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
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
