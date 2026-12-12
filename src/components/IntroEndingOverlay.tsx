import React, { useEffect, useRef } from 'react';
import { SkipForward, X } from 'lucide-react';
import { IntroEndingRenderer } from '../engine/IntroEndingRenderer';
import { CompetitorRecord } from '../engine/types';

export interface OverlayRenderState {
  phase: 'none' | 'intro' | 'ending';
  progress: number;
  channelName: string;
  winner: CompetitorRecord | null;
  round: number;
}

interface IntroEndingOverlayProps {
  active: boolean;
  isPreview: boolean;
  cleanMode: boolean;
  getState: () => OverlayRenderState;
  onSkipOrClose: () => void;
}

export const IntroEndingOverlay: React.FC<IntroEndingOverlayProps> = ({
  active,
  isPreview,
  cleanMode,
  getState,
  onSkipOrClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const getStateRef = useRef(getState);
  getStateRef.current = getState;

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let disposed = false;

    const syncSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(320, Math.round(window.innerWidth * dpr));
      const h = Math.max(240, Math.round(window.innerHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    };

    syncSize();
    window.addEventListener('resize', syncSize);

    const drawLoop = () => {
      if (disposed) return;
      syncSize();
      const state = getStateRef.current();
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      if (state.phase === 'intro') {
        IntroEndingRenderer.drawIntro(
          ctx,
          w,
          h,
          state.progress,
          state.channelName,
          state.round
        );
      } else if (state.phase === 'ending') {
        IntroEndingRenderer.drawEnding(
          ctx,
          w,
          h,
          state.progress,
          state.channelName,
          state.winner,
          state.round
        );
      }

      rafId = requestAnimationFrame(drawLoop);
    };

    rafId = requestAnimationFrame(drawLoop);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', syncSize);
    };
  }, [active]);

  if (!active) return null;

  const state = getState();

  return (
    <div className="pointer-events-none fixed inset-0 z-30">
      <canvas
        ref={canvasRef}
        className="h-full w-full block"
      />
      {!cleanMode && (
        <div className="pointer-events-auto fixed bottom-6 right-6 flex items-center gap-2">
          <button
            onClick={onSkipOrClose}
            className="flex items-center gap-2 rounded-xl border border-slate-600/80 bg-[#090f1d]/90 px-4 py-2 text-xs font-bold text-white shadow-xl hover:bg-slate-800 transition-colors"
          >
            {isPreview ? (
              <>
                <X className="h-3.5 w-3.5" />
                <span>Fechar Prévia</span>
              </>
            ) : (
              <>
                <SkipForward className="h-3.5 w-3.5" />
                <span>
                  {state.phase === 'intro' ? 'Pular Intro' : 'Próxima Rodada'}
                </span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
};
