/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { BroadcastHUD } from './components/BroadcastHUD';
import { ConfigDrawer } from './components/ConfigDrawer';
import { ExportModal } from './components/ExportModal';
import { IntroEndingOverlay, OverlayRenderState } from './components/IntroEndingOverlay';
import { AudioManager } from './engine/AudioManager';
import { CompetitionManager } from './engine/CompetitionManager';
import { SceneManager } from './engine/SceneManager';
import {
  AudioSettings,
  CameraMode,
  DEFAULT_CONFIG,
  SimulationConfig,
  SimulationSnapshot,
} from './engine/types';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const sceneMgrRef = useRef<SceneManager | null>(null);
  const compMgrRef = useRef<CompetitionManager | null>(null);
  const audioMgrRef = useRef<AudioManager | null>(null);

  const [config, setConfig] = useState<SimulationConfig>(DEFAULT_CONFIG);
  const [audio, setAudio] = useState<AudioSettings>({
    muted: false,
    masterVolume: 0.75,
    sfxVolume: 0.85,
    musicVolume: 0.45,
  });
  const [paused, setPaused] = useState(false);
  const [cleanMode, setCleanMode] = useState(false);
  const [configOpen, setConfigOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [snapshot, setSnapshot] = useState<SimulationSnapshot | null>(null);
  const [previewOverlay, setPreviewOverlay] = useState<{
    phase: 'intro' | 'ending';
    startedAt: number;
    durationMs: number;
  } | null>(null);

  const configRef = useRef(config);
  configRef.current = config;
  const previewOverlayRef = useRef(previewOverlay);
  previewOverlayRef.current = previewOverlay;
  const exportOpenRef = useRef(exportOpen);
  exportOpenRef.current = exportOpen;

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const sceneMgr = new SceneManager(mount, false);
    const audioMgr = new AudioManager();
    const compMgr = new CompetitionManager(
      sceneMgr.scene,
      sceneMgr.camera,
      sceneMgr.isSoftwareGl,
      sceneMgr.renderer.capabilities.getMaxAnisotropy(),
      audioMgr,
      DEFAULT_CONFIG,
      (scenario) => sceneMgr.applyScenarioTheme(scenario)
    );

    sceneMgr.setContextCallbacks(
      () => setContextLost(true),
      () => setContextLost(false)
    );
    sceneMgr.prewarmShaders();

    sceneMgrRef.current = sceneMgr;
    audioMgrRef.current = audioMgr;
    compMgrRef.current = compMgr;

    setSnapshot(compMgr.getSnapshot());

    const handleResize = () => {
      if (!mount) return;
      const w = mount.clientWidth || window.innerWidth;
      const h = mount.clientHeight || window.innerHeight;
      sceneMgr.resize(w, h);
    };
    window.addEventListener('resize', handleResize);

    const handleUnlockAudio = () => {
      audioMgr.unlock();
    };
    window.addEventListener('pointerdown', handleUnlockAudio, { once: true });
    window.addEventListener('keydown', handleUnlockAudio, { once: true });

    let frameId = 0;
    let timeoutId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let lastHudSync = 0;

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (!exportOpenRef.current) {
        compMgr.step(rawDt, true);
        sceneMgr.updateKeyLightTarget(compMgr.getActorZ());
        sceneMgr.render();

        if (now - lastHudSync >= 90) {
          lastHudSync = now;
          setSnapshot(compMgr.getSnapshot());
        }
      }

      if (sceneMgr.isSoftwareGl) {
        timeoutId = sceneMgr.afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (sceneMgr.isSoftwareGl) {
      timeoutId = sceneMgr.afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(timeoutId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointerdown', handleUnlockAudio);
      window.removeEventListener('keydown', handleUnlockAudio);
      compMgr.dispose();
      audioMgr.dispose();
      sceneMgr.dispose();
      compMgrRef.current = null;
      audioMgrRef.current = null;
      sceneMgrRef.current = null;
    };
  }, []);

  // Keyboard shortcuts: H = Clean Video Mode, Space = Pause/Resume
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setCleanMode((v) => !v);
      } else if (e.code === 'Space' && !exportOpen) {
        e.preventDefault();
        setPaused((prev) => {
          const next = !prev;
          compMgrRef.current?.setPaused(next);
          if (compMgrRef.current) setSnapshot(compMgrRef.current.getSnapshot());
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [exportOpen]);

  useEffect(() => {
    if (!previewOverlay) return;
    const timer = window.setTimeout(() => {
      setPreviewOverlay(null);
    }, previewOverlay.durationMs);
    return () => window.clearTimeout(timer);
  }, [previewOverlay]);

  const handleUpdateConfig = useCallback((partial: Partial<SimulationConfig>) => {
    audioMgrRef.current?.unlock();
    setConfig((prev) => {
      const next = { ...prev, ...partial };
      compMgrRef.current?.applyConfig(partial);
      if (compMgrRef.current) {
        setSnapshot(compMgrRef.current.getSnapshot());
      }
      return next;
    });
  }, []);

  const handleUpdateAudio = useCallback((next: AudioSettings) => {
    audioMgrRef.current?.unlock();
    setAudio(next);
    audioMgrRef.current?.updateSettings(next);
  }, []);

  const handleTogglePause = useCallback(() => {
    audioMgrRef.current?.unlock();
    setPaused((prev) => {
      const next = !prev;
      compMgrRef.current?.setPaused(next);
      if (compMgrRef.current) setSnapshot(compMgrRef.current.getSnapshot());
      return next;
    });
  }, []);

  const handleToggleMute = useCallback(() => {
    audioMgrRef.current?.unlock();
    setAudio((prev) => {
      const next = { ...prev, muted: !prev.muted };
      audioMgrRef.current?.updateSettings(next);
      return next;
    });
  }, []);

  const handleRestartSame = useCallback(() => {
    audioMgrRef.current?.unlock();
    compMgrRef.current?.restartSameCourse();
    if (compMgrRef.current) setSnapshot(compMgrRef.current.getSnapshot());
  }, []);

  const handleNewCourse = useCallback(() => {
    audioMgrRef.current?.unlock();
    compMgrRef.current?.generateNewCourse();
    if (compMgrRef.current) {
      setConfig(compMgrRef.current.getConfig());
      setSnapshot(compMgrRef.current.getSnapshot());
    }
  }, []);

  const handleOpenExport = useCallback(() => {
    audioMgrRef.current?.unlock();
    // Pause live loop during heavy offline 1080p/4K export to preserve GPU memory & bandwidth
    setPaused(true);
    compMgrRef.current?.setPaused(true);
    setExportOpen(true);
  }, []);

  const handleCloseExport = useCallback(() => {
    setExportOpen(false);
  }, []);

  const handlePreviewIntro = useCallback(() => {
    audioMgrRef.current?.unlock();
    setConfigOpen(false);
    audioMgrRef.current?.playKidsIntroJingle();
    setPreviewOverlay({
      phase: 'intro',
      startedAt: performance.now(),
      durationMs: 3600,
    });
  }, []);

  const handlePreviewEnding = useCallback(() => {
    audioMgrRef.current?.unlock();
    setConfigOpen(false);
    audioMgrRef.current?.playKidsEndingJingle();
    setPreviewOverlay({
      phase: 'ending',
      startedAt: performance.now(),
      durationMs: 5500,
    });
  }, []);

  const getOverlayState = useCallback((): OverlayRenderState => {
    const preview = previewOverlayRef.current;
    const snap = compMgrRef.current?.getSnapshot();
    const cfg = configRef.current;

    if (preview) {
      const elapsed = performance.now() - preview.startedAt;
      const progress = Math.max(0, Math.min(1, elapsed / preview.durationMs));
      const fallbackWinner =
        snap?.winner ??
        snap?.competitors.find((c) => c.id === snap.activeCompetitorId) ??
        snap?.competitors[0] ??
        null;
      return {
        phase: preview.phase,
        progress,
        channelName: cfg.channelName,
        winner: fallbackWinner,
        round: snap?.round ?? 1,
      };
    }

    return {
      phase: snap?.overlayPhase ?? 'none',
      progress: snap?.overlayProgress ?? 0,
      channelName: cfg.channelName,
      winner: snap?.winner ?? null,
      round: snap?.round ?? 1,
    };
  }, []);

  const handleSkipOrCloseOverlay = useCallback(() => {
    if (previewOverlayRef.current) {
      setPreviewOverlay(null);
      return;
    }
    const snap = compMgrRef.current?.getSnapshot();
    if (snap?.overlayPhase === 'intro') {
      compMgrRef.current?.skipIntro();
      if (compMgrRef.current) setSnapshot(compMgrRef.current.getSnapshot());
    } else if (snap?.overlayPhase === 'ending') {
      compMgrRef.current?.generateNewCourse();
      if (compMgrRef.current) {
        setConfig(compMgrRef.current.getConfig());
        setSnapshot(compMgrRef.current.getSnapshot());
      }
    }
  }, []);

  const overlayActive =
    Boolean(previewOverlay) || (snapshot?.overlayPhase ?? 'none') !== 'none';

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#070b14]">
      {/* Isolated WebGL Canvas Mount */}
      <div ref={canvasMountRef} className="fixed inset-0 z-0" />

      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070b14]/95 p-6 text-center">
          <div className="max-w-md rounded-xl border border-slate-700 bg-slate-900 p-6">
            <h2 className="font-display text-lg font-bold text-white">
              Contexto WebGL restaurando...
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              A GPU suspendeu temporariamente a renderização 3D. Recarregue a página caso
              não retorne automaticamente.
            </p>
          </div>
        </div>
      )}

      {snapshot && (
        <BroadcastHUD
          snapshot={snapshot}
          config={config}
          paused={paused}
          muted={audio.muted}
          cleanMode={cleanMode}
          onTogglePause={handleTogglePause}
          onToggleMute={handleToggleMute}
          onToggleCleanMode={() => setCleanMode((v) => !v)}
          onRestartSame={handleRestartSame}
          onNewCourse={handleNewCourse}
          onSpeedChange={(spd) => handleUpdateConfig({ speedMultiplier: spd })}
          onCameraChange={(cam: CameraMode) => handleUpdateConfig({ cameraMode: cam })}
          onOpenConfig={() => setConfigOpen(true)}
          onOpenExport={handleOpenExport}
        />
      )}

      <IntroEndingOverlay
        active={overlayActive}
        isPreview={Boolean(previewOverlay)}
        cleanMode={cleanMode}
        getState={getOverlayState}
        onSkipOrClose={handleSkipOrCloseOverlay}
      />

      <ConfigDrawer
        open={configOpen}
        config={config}
        audio={audio}
        onClose={() => setConfigOpen(false)}
        onUpdateConfig={handleUpdateConfig}
        onUpdateAudio={handleUpdateAudio}
        onPreviewIntro={handlePreviewIntro}
        onPreviewEnding={handlePreviewEnding}
      />

      <ExportModal
        open={exportOpen}
        config={config}
        onUpdateConfig={handleUpdateConfig}
        onClose={handleCloseExport}
      />
    </main>
  );
}
