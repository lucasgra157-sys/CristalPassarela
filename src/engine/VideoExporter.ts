import { ArrayBufferTarget, Muxer } from 'mp4-muxer';
import { AudioManager } from './AudioManager';
import { CompetitionManager } from './CompetitionManager';
import { IntroEndingRenderer } from './IntroEndingRenderer';
import { SceneManager } from './SceneManager';
import { SimulationConfig } from './types';

export type ExportResolution = '1080p' | '4k';
export type ExportFPS = 30 | 60;
export type ExportMode = 'full_match' | 'fixed_clip';

export interface VideoExportOptions {
  resolution: ExportResolution;
  fps: ExportFPS;
  mode: ExportMode;
  clipDurationSec: number; // used for fixed_clip or max cap for full_match
  config: SimulationConfig;
}

export interface VideoExportProgress {
  phase: 'preparing' | 'rendering' | 'muxing' | 'done' | 'cancelled' | 'error';
  currentFrame: number;
  estimatedTotalFrames: number;
  percent: number;
  elapsedRenderSec: number;
  statusLabel: string;
  fileSizeBytes?: number;
  downloadUrl?: string;
  fileName?: string;
  errorMessage?: string;
}

export class VideoExporter {
  private cancelled = false;

  public cancel(): void {
    this.cancelled = true;
  }

  public static isWebCodecsSupported(): boolean {
    return (
      typeof window !== 'undefined' &&
      'VideoEncoder' in window &&
      'VideoFrame' in window
    );
  }

  private async pickSupportedH264Codec(
    width: number,
    height: number,
    fps: number,
    bitrate: number
  ): Promise<string | null> {
    if (!VideoExporter.isWebCodecsSupported()) return null;
    const candidates =
      width >= 3840
        ? ['avc1.640033', 'avc1.4d0033', 'avc1.420033', 'avc1.640032']
        : ['avc1.64002a', 'avc1.4d002a', 'avc1.42002a', 'avc1.42001f'];

    for (const codec of candidates) {
      try {
        const res = await VideoEncoder.isConfigSupported({
          codec,
          width,
          height,
          bitrate,
          framerate: fps,
        });
        if (res.supported) return codec;
      } catch {
        // try next profile
      }
    }
    return null;
  }

  public async exportMP4(
    options: VideoExportOptions,
    onProgress: (p: VideoExportProgress) => void
  ): Promise<void> {
    this.cancelled = false;
    const width = options.resolution === '4k' ? 3840 : 1920;
    const height = options.resolution === '4k' ? 2160 : 1080;
    const fps = options.fps;
    const bitrate =
      options.resolution === '4k'
        ? fps === 60
          ? 28_000_000
          : 18_000_000
        : fps === 60
        ? 12_000_000
        : 8_000_000;

    const startWall = performance.now();
    const maxSec =
      options.mode === 'fixed_clip'
        ? options.clipDurationSec
        : Math.max(options.clipDurationSec, 1800);
    const maxFrames = Math.round(maxSec * fps);

    onProgress({
      phase: 'preparing',
      currentFrame: 0,
      estimatedTotalFrames: maxFrames,
      percent: 0,
      elapsedRenderSec: 0,
      statusLabel: `Inicializando renderizador ${width}x${height} @ ${fps} FPS...`,
    });

    const codec = await this.pickSupportedH264Codec(width, height, fps, bitrate);
    if (!codec) {
      onProgress({
        phase: 'error',
        currentFrame: 0,
        estimatedTotalFrames: maxFrames,
        percent: 0,
        elapsedRenderSec: 0,
        statusLabel: 'Codificador H.264 WebCodecs indisponível neste navegador.',
        errorMessage:
          'Este navegador não suporta WebCodecs H.264 para exportação MP4 determinística. Utilize Chrome ou Edge atualizados com aceleração de hardware.',
      });
      return;
    }

    // Off-DOM hidden render container sized exactly to target 16:9 resolution
    const hiddenHost = document.createElement('div');
    hiddenHost.style.position = 'fixed';
    hiddenHost.style.left = '-99999px';
    hiddenHost.style.top = '-99999px';
    hiddenHost.style.width = `${width}px`;
    hiddenHost.style.height = `${height}px`;
    hiddenHost.style.pointerEvents = 'none';
    document.body.appendChild(hiddenHost);

    let sceneMgr: SceneManager | null = null;
    let compMgr: CompetitionManager | null = null;
    let audioMgr: AudioManager | null = null;
    let encoder: VideoEncoder | null = null;

    try {
      sceneMgr = new SceneManager(hiddenHost, true);
      sceneMgr.resize(width, height, 1);

      audioMgr = new AudioManager();
      audioMgr.setEnabled(false);

      const exportConfig: SimulationConfig = {
        ...options.config,
        speedMultiplier: 1,
        autoContinue: false,
      };

      const innerSceneMgr = sceneMgr;
      compMgr = new CompetitionManager(
        innerSceneMgr.scene,
        innerSceneMgr.camera,
        innerSceneMgr.isSoftwareGl,
        innerSceneMgr.renderer.capabilities.getMaxAnisotropy(),
        audioMgr,
        exportConfig,
        (scenario) => innerSceneMgr.applyScenarioTheme(scenario)
      );
      await compMgr.waitForAssetsReady();
      innerSceneMgr.prewarmShaders();

      const muxer = new Muxer({
        target: new ArrayBufferTarget(),
        video: {
          codec: 'avc',
          width,
          height,
        },
        fastStart: 'in-memory',
      });

      let encoderError: Error | null = null;
      encoder = new VideoEncoder({
        output: (chunk, meta) => {
          muxer.addVideoChunk(chunk, meta);
        },
        error: (err) => {
          encoderError = err instanceof Error ? err : new Error(String(err));
        },
      });

      encoder.configure({
        codec,
        width,
        height,
        bitrate,
        framerate: fps,
        hardwareAcceleration: 'prefer-hardware',
      });

      const compCanvas = document.createElement('canvas');
      compCanvas.width = width;
      compCanvas.height = height;
      const compCtx = compCanvas.getContext('2d');

      const dt = 1 / fps;
      const frameDurationUs = Math.round(1_000_000 / fps);
      let postVictoryFrames = 0;
      const victoryTailFrames = Math.round(3.6 * fps);
      let endingFrames = 0;
      const endingTotalFrames = Math.round(5.5 * fps);
      let frameIdx = 0;
      let hasWinner = false;

      while (
        frameIdx < maxFrames ||
        (options.mode === 'full_match' && hasWinner)
      ) {
        if (this.cancelled) {
          onProgress({
            phase: 'cancelled',
            currentFrame: frameIdx,
            estimatedTotalFrames: maxFrames,
            percent: Math.round((frameIdx / Math.max(1, maxFrames)) * 100),
            elapsedRenderSec: (performance.now() - startWall) / 1000,
            statusLabel: 'Exportação cancelada pelo usuário.',
          });
          return;
        }
        if (encoderError) throw encoderError;

        // Deterministic fixed-timestep update (no audio)
        compMgr.step(dt, false);
        sceneMgr.updateKeyLightTarget(compMgr.getActorZ());
        sceneMgr.render();

        const snap = compMgr.getSnapshot();
        if (snap.winner) hasWinner = true;
        let frameSource: HTMLCanvasElement = sceneMgr.renderer.domElement;

        if (snap.overlayPhase !== 'none' && compCtx) {
          compCtx.clearRect(0, 0, width, height);
          compCtx.drawImage(sceneMgr.renderer.domElement, 0, 0, width, height);
          if (snap.overlayPhase === 'intro') {
            IntroEndingRenderer.drawIntro(
              compCtx,
              width,
              height,
              snap.overlayProgress,
              exportConfig.channelName,
              snap.round
            );
          } else if (snap.overlayPhase === 'ending') {
            IntroEndingRenderer.drawEnding(
              compCtx,
              width,
              height,
              snap.overlayProgress,
              exportConfig.channelName,
              snap.winner,
              snap.round
            );
          }
          frameSource = compCanvas;
        }

        const timestampUs = frameIdx * frameDurationUs;
        const vFrame = new VideoFrame(frameSource, {
          timestamp: timestampUs,
          duration: frameDurationUs,
        });

        const isKeyFrame = frameIdx % (fps * 2) === 0;
        encoder.encode(vFrame, { keyFrame: isKeyFrame });
        vFrame.close();

        // Backpressure control so 4K buffers never exhaust GPU/RAM
        if (encoder.encodeQueueSize > 8) {
          await encoder.flush();
        }

        frameIdx++;

        if (options.mode === 'full_match') {
          if (exportConfig.enableEnding) {
            if (snap.overlayPhase === 'ending') {
              endingFrames++;
              if (snap.overlayProgress >= 0.995 || endingFrames >= endingTotalFrames) {
                break;
              }
            }
          } else if (snap.winner) {
            postVictoryFrames++;
            if (postVictoryFrames >= victoryTailFrames) {
              break;
            }
          }
        }

        if (frameIdx % 4 === 0 || (options.mode === 'fixed_clip' && frameIdx === maxFrames)) {
          let percent: number;
          let statusLabel: string;
          const videoSec = Math.floor(frameIdx / fps);

          if (options.mode === 'fixed_clip') {
            percent = Math.min(97, Math.round((frameIdx / maxFrames) * 100));
            statusLabel = `Renderizando frame ${frameIdx}/${maxFrames} (${width}x${height} @ ${fps}fps)...`;
          } else {
            const bridgeRatio =
              snap.totalSteps > 0 ? snap.totalDiscovered / snap.totalSteps : 0;
            if (snap.overlayPhase === 'ending') {
              percent = Math.min(97, 93 + Math.round(snap.overlayProgress * 4));
              statusLabel = `Renderizando Ending (${videoSec}s · ${width}x${height})...`;
            } else if (snap.winner) {
              percent = Math.min(93, 88 + Math.round((postVictoryFrames / victoryTailFrames) * 5));
              statusLabel = `Vencedor alcançou o portal! Finalizando (${videoSec}s)...`;
            } else {
              percent = Math.min(
                87,
                Math.round(bridgeRatio * 82 + Math.min(5, (videoSec / 120) * 5))
              );
              statusLabel = `Renderizando partida (${videoSec}s · Etapa ${snap.furthestStep}/${snap.totalSteps})...`;
            }
          }

          onProgress({
            phase: 'rendering',
            currentFrame: frameIdx,
            estimatedTotalFrames: maxFrames,
            percent,
            elapsedRenderSec: (performance.now() - startWall) / 1000,
            statusLabel,
          });
          await new Promise<void>((r) => setTimeout(r, 0));
        }
      }

      onProgress({
        phase: 'muxing',
        currentFrame: frameIdx,
        estimatedTotalFrames: frameIdx,
        percent: 98,
        elapsedRenderSec: (performance.now() - startWall) / 1000,
        statusLabel: 'Finalizando empacotamento MP4...',
      });

      await encoder.flush();
      muxer.finalize();

      const buffer = muxer.target.buffer;
      const blob = new Blob([buffer], { type: 'video/mp4' });
      const url = URL.createObjectURL(blob);
      const fileName = `crystal-bridge-${options.resolution}-${fps}fps-seed${options.config.seed}.mp4`;

      onProgress({
        phase: 'done',
        currentFrame: frameIdx,
        estimatedTotalFrames: frameIdx,
        percent: 100,
        elapsedRenderSec: (performance.now() - startWall) / 1000,
        statusLabel: `Vídeo MP4 pronto (${(blob.size / (1024 * 1024)).toFixed(1)} MB)`,
        fileSizeBytes: blob.size,
        downloadUrl: url,
        fileName,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      onProgress({
        phase: 'error',
        currentFrame: 0,
        estimatedTotalFrames: maxFrames,
        percent: 0,
        elapsedRenderSec: (performance.now() - startWall) / 1000,
        statusLabel: 'Erro durante a exportação MP4.',
        errorMessage: msg,
      });
    } finally {
      try {
        if (encoder && encoder.state !== 'closed') encoder.close();
      } catch {
        // ignore
      }
      compMgr?.dispose();
      sceneMgr?.dispose();
      audioMgr?.dispose();
      if (hiddenHost.parentElement) {
        hiddenHost.parentElement.removeChild(hiddenHost);
      }
    }
  }
}
