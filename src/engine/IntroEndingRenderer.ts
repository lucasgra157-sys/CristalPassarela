import { CompetitorRecord } from './types';

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutBack(x: number): number {
  const t = clamp01(x);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function easeOutCubic(x: number): number {
  const t = clamp01(x);
  return 1 - Math.pow(1 - t, 3);
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  points = 5,
  rotation = 0
): void {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = rotation + (i * Math.PI) / points - Math.PI / 2;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawRobloxMascotHead(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  capColor: string,
  withCrown: boolean,
  waveAngle: number
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(waveAngle * 0.08);

  // Cute blocky Roblox-style head (golden yellow)
  const hw = size * 0.5;
  const hh = size * 0.48;
  drawRoundedRect(ctx, -hw, -hh, hw * 2, hh * 2, size * 0.22);
  ctx.fillStyle = '#fde047';
  ctx.fill();
  ctx.lineWidth = Math.max(2, size * 0.06);
  ctx.strokeStyle = '#0f172a';
  ctx.stroke();

  // Cheek blush
  ctx.fillStyle = 'rgba(244, 114, 182, 0.45)';
  ctx.beginPath();
  ctx.ellipse(-size * 0.28, size * 0.12, size * 0.1, size * 0.06, 0, 0, Math.PI * 2);
  ctx.ellipse(size * 0.28, size * 0.12, size * 0.1, size * 0.06, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyes (friendly glossy Roblox smile face)
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.ellipse(-size * 0.16, -size * 0.06, size * 0.065, size * 0.095, 0, 0, Math.PI * 2);
  ctx.ellipse(size * 0.16, -size * 0.06, size * 0.065, size * 0.095, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-size * 0.18, -size * 0.09, size * 0.025, 0, Math.PI * 2);
  ctx.arc(size * 0.14, -size * 0.09, size * 0.025, 0, Math.PI * 2);
  ctx.fill();

  // Cheerful smile
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = Math.max(2, size * 0.055);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, size * 0.04, size * 0.2, 0.2, Math.PI - 0.2);
  ctx.stroke();

  if (withCrown) {
    // Golden Winner Crown
    ctx.beginPath();
    ctx.moveTo(-size * 0.34, -hh + size * 0.04);
    ctx.lineTo(-size * 0.38, -hh - size * 0.34);
    ctx.lineTo(-size * 0.14, -hh - size * 0.14);
    ctx.lineTo(0, -hh - size * 0.42);
    ctx.lineTo(size * 0.14, -hh - size * 0.14);
    ctx.lineTo(size * 0.38, -hh - size * 0.34);
    ctx.lineTo(size * 0.34, -hh + size * 0.04);
    ctx.closePath();
    ctx.fillStyle = '#fbbf24';
    ctx.fill();
    ctx.lineWidth = Math.max(2, size * 0.05);
    ctx.strokeStyle = '#0f172a';
    ctx.stroke();

    // Gems on crown
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(0, -hh - size * 0.16, size * 0.05, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Colorful cap dome + brim
    ctx.beginPath();
    ctx.arc(0, -hh + size * 0.08, size * 0.52, Math.PI, 0);
    ctx.closePath();
    ctx.fillStyle = capColor;
    ctx.fill();
    ctx.lineWidth = Math.max(2, size * 0.055);
    ctx.strokeStyle = '#0f172a';
    ctx.stroke();

    drawRoundedRect(ctx, -size * 0.12, -hh - size * 0.04, size * 0.72, size * 0.14, size * 0.06);
    ctx.fillStyle = capColor;
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

const SPARKLE_PALETTE = [
  '#fbbf24',
  '#38bdf8',
  '#f472b6',
  '#34d399',
  '#a855f7',
  '#fb7185',
];

export class IntroEndingRenderer {
  public static drawIntro(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    progress: number,
    channelName: string,
    round: number
  ): void {
    const p = clamp01(progress);
    const s = Math.min(width / 1920, height / 1080);
    const cx = width * 0.5;
    const cy = height * 0.5;

    // Fade curtain out smoothly from p = 0.78 -> 1.0 to reveal the 3D Crystal Bridge
    const globalAlpha = p > 0.78 ? 1 - easeOutCubic((p - 0.78) / 0.22) : 1;
    if (globalAlpha <= 0.005) return;

    ctx.save();
    ctx.globalAlpha = globalAlpha;

    // 1. Cheerful vibrant kids gradient backdrop
    const bgGrad = ctx.createLinearGradient(0, 0, width, height);
    bgGrad.addColorStop(0, 'rgba(14, 165, 233, 0.90)');
    bgGrad.addColorStop(0.5, 'rgba(99, 102, 241, 0.88)');
    bgGrad.addColorStop(1, 'rgba(236, 72, 153, 0.86)');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Subtle radial highlight behind title
    const radGrad = ctx.createRadialGradient(cx, cy * 0.92, 40 * s, cx, cy * 0.92, 760 * s);
    radGrad.addColorStop(0, 'rgba(255, 255, 255, 0.24)');
    radGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = radGrad;
    ctx.fillRect(0, 0, width, height);

    // 2. Playful floating candy bubbles & stars
    for (let i = 0; i < 22; i++) {
      const seed = i * 1.37;
      const px = (((Math.sin(seed * 7.1) * 0.5 + 0.5) * 0.9 + 0.05) + p * 0.04 * (i % 2 === 0 ? 1 : -1)) * width;
      const py = (((Math.cos(seed * 4.3) * 0.5 + 0.5) * 0.82 + 0.08) - p * 0.08 * ((i % 3) + 1) * 0.4) * height;
      const color = SPARKLE_PALETTE[i % SPARKLE_PALETTE.length];
      const bob = Math.sin(p * Math.PI * 4 + seed) * 10 * s;

      ctx.save();
      ctx.globalAlpha = globalAlpha * 0.72;
      if (i % 2 === 0) {
        drawStar(ctx, px, py + bob, (18 + (i % 4) * 7) * s, (8 + (i % 4) * 3) * s, 5, p * 3 + seed);
        ctx.fillStyle = color;
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(px, py + bob, (12 + (i % 5) * 6) * s, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
      }
      ctx.restore();
    }

    // 3. Cute Roblox-style kids mascot bouncing above title
    const mascotPop = easeOutBack(p / 0.24);
    const wave = Math.sin(p * Math.PI * 8);
    ctx.save();
    ctx.translate(cx, cy - 215 * s);
    ctx.scale(mascotPop, mascotPop);
    drawRobloxMascotHead(ctx, 0, 0, 148 * s, '#38bdf8', false, wave);
    ctx.restore();

    // 4. Big playful Channel Name
    const titlePop = easeOutBack((p - 0.06) / 0.25);
    const displayChannel = (channelName.trim() || 'SUPER PONTE KIDS').toUpperCase();
    ctx.save();
    ctx.translate(cx, cy - 38 * s);
    ctx.scale(titlePop, titlePop);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 ${Math.round(108 * s)}px Outfit, sans-serif`;
    ctx.lineJoin = 'round';
    ctx.lineWidth = 18 * s;
    ctx.strokeStyle = '#0f172a';
    ctx.strokeText(displayChannel, 0, 0);

    const txtGrad = ctx.createLinearGradient(0, -55 * s, 0, 55 * s);
    txtGrad.addColorStop(0, '#ffffff');
    txtGrad.addColorStop(0.55, '#fef08a');
    txtGrad.addColorStop(1, '#fbbf24');
    ctx.fillStyle = txtGrad;
    ctx.fillText(displayChannel, 0, 0);
    ctx.restore();

    // 5. Subtitle Ribbon Banner
    const subPop = easeOutBack((p - 0.14) / 0.24);
    ctx.save();
    ctx.translate(cx, cy + 78 * s);
    ctx.scale(subPop, subPop);
    const pillW = 780 * s;
    const pillH = 74 * s;
    drawRoundedRect(ctx, -pillW * 0.5, -pillH * 0.5, pillW, pillH, 37 * s);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.lineWidth = 5 * s;
    ctx.strokeStyle = '#38bdf8';
    ctx.stroke();

    ctx.fillStyle = '#e0f2fe';
    ctx.font = `800 ${Math.round(34 * s)}px Outfit, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`PONTE DE CRISTAL  •  RODADA #${round}`, 0, 2 * s);
    ctx.restore();

    // 6. Cheerful Countdown Pill ("PREPAREM-SE" -> 3 -> 2 -> 1 -> VAI!)
    let countText = 'PREPAREM-SE!';
    let beatLocal = (p / 0.25) % 1;
    let badgeColor = '#38bdf8';
    if (p >= 0.68) {
      countText = 'VAI!';
      beatLocal = (p - 0.68) / 0.2;
      badgeColor = '#34d399';
    } else if (p >= 0.52) {
      countText = '1';
      beatLocal = (p - 0.52) / 0.16;
      badgeColor = '#fb7185';
    } else if (p >= 0.36) {
      countText = '2';
      beatLocal = (p - 0.36) / 0.16;
      badgeColor = '#fbbf24';
    } else if (p >= 0.22) {
      countText = '3';
      beatLocal = (p - 0.22) / 0.14;
      badgeColor = '#a855f7';
    }

    const beatScale = 0.85 + 0.25 * easeOutBack(Math.min(1, beatLocal * 2.2));
    ctx.save();
    ctx.translate(cx, cy + 225 * s);
    ctx.scale(beatScale, beatScale);
    const cW = countText.length > 4 ? 390 * s : 210 * s;
    const cH = 92 * s;
    drawRoundedRect(ctx, -cW * 0.5, -cH * 0.5, cW, cH, 46 * s);
    ctx.fillStyle = badgeColor;
    ctx.fill();
    ctx.lineWidth = 7 * s;
    ctx.strokeStyle = '#0f172a';
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.font = `900 ${Math.round(46 * s)}px Outfit, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(countText, 0, 3 * s);
    ctx.restore();

    ctx.restore();
  }

  public static drawEnding(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    progress: number,
    channelName: string,
    winner: CompetitorRecord | null,
    round: number
  ): void {
    const p = clamp01(progress);
    const s = Math.min(width / 1920, height / 1080);
    const cx = width * 0.5;
    const cy = height * 0.5;

    const fadeIn = p < 0.14 ? easeOutCubic(p / 0.14) : 1;
    ctx.save();
    ctx.globalAlpha = fadeIn;

    // 1. Starry Kids End-Screen Backdrop (lets confetti/portal shimmer softly behind)
    const bgGrad = ctx.createLinearGradient(0, 0, width, height);
    bgGrad.addColorStop(0, 'rgba(15, 23, 42, 0.86)');
    bgGrad.addColorStop(0.55, 'rgba(49, 46, 129, 0.86)');
    bgGrad.addColorStop(1, 'rgba(15, 23, 42, 0.90)');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Floating celebratory stars & confetti
    for (let i = 0; i < 28; i++) {
      const seed = i * 2.13;
      const px = ((Math.sin(seed * 5.7) * 0.5 + 0.5) * 0.94 + 0.03) * width;
      const py = (((Math.cos(seed * 3.9) * 0.5 + 0.5) * 0.88 + 0.06) + Math.sin(p * Math.PI * 2 + seed) * 0.025) * height;
      const color = SPARKLE_PALETTE[i % SPARKLE_PALETTE.length];
      ctx.save();
      ctx.globalAlpha = fadeIn * (0.45 + 0.35 * Math.sin(p * 12 + seed));
      drawStar(ctx, px, py, (14 + (i % 3) * 6) * s, (6 + (i % 3) * 2.5) * s, 5, p * 4 + seed);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.restore();
    }

    // 2. Top Thank-You Banner
    const topPop = easeOutBack(p / 0.22);
    const displayChannel = (channelName.trim() || 'SUPER PONTE KIDS').toUpperCase();
    ctx.save();
    ctx.translate(cx, 132 * s);
    ctx.scale(topPop, topPop);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.font = `900 ${Math.round(82 * s)}px Outfit, sans-serif`;
    ctx.lineJoin = 'round';
    ctx.lineWidth = 14 * s;
    ctx.strokeStyle = '#0f172a';
    ctx.strokeText('OBRIGADO POR ASSISTIR!', 0, 0);
    const headGrad = ctx.createLinearGradient(0, -40 * s, 0, 40 * s);
    headGrad.addColorStop(0, '#ffffff');
    headGrad.addColorStop(0.6, '#fef08a');
    headGrad.addColorStop(1, '#fbbf24');
    ctx.fillStyle = headGrad;
    ctx.fillText('OBRIGADO POR ASSISTIR!', 0, 0);

    ctx.font = `800 ${Math.round(32 * s)}px Outfit, sans-serif`;
    ctx.fillStyle = '#7dd3fc';
    ctx.fillText(displayChannel, 0, 68 * s);
    ctx.restore();

    // 3. Left Winner Showcase Card
    const cardPop = easeOutBack((p - 0.08) / 0.24);
    const leftCardX = cx - 440 * s;
    const cardY = cy + 20 * s;
    ctx.save();
    ctx.translate(leftCardX, cardY);
    ctx.scale(cardPop, cardPop);

    const cW = 540 * s;
    const cH = 440 * s;
    drawRoundedRect(ctx, -cW * 0.5, -cH * 0.5, cW, cH, 32 * s);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.fill();
    ctx.lineWidth = 6 * s;
    ctx.strokeStyle = '#fbbf24';
    ctx.stroke();

    // Smiling crowned Roblox champion head
    const wave = Math.sin(p * Math.PI * 10);
    drawRobloxMascotHead(ctx, 0, -68 * s, 146 * s, winner?.colorHex ?? '#38bdf8', true, wave);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fde047';
    ctx.font = `800 ${Math.round(30 * s)}px Outfit, sans-serif`;
    ctx.fillText(`CAMPEÃO DA RODADA #${round}`, 0, 56 * s);

    // Winner number pill
    const badgeColor = winner?.colorHex ?? '#38bdf8';
    drawRoundedRect(ctx, -195 * s, 96 * s, 390 * s, 68 * s, 34 * s);
    ctx.fillStyle = badgeColor;
    ctx.fill();
    ctx.lineWidth = 4 * s;
    ctx.strokeStyle = '#0f172a';
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.font = `900 ${Math.round(34 * s)}px Outfit, sans-serif`;
    ctx.fillText(
      winner ? `COMPETIDOR #${winner.numberLabel}` : 'DESAFIO CONCLUÍDO!',
      0,
      131 * s
    );
    ctx.restore();

    // 4. Right YouTube End-Screen Recommendation Frames (16:9 safe slots)
    const slotsPop = easeOutBack((p - 0.14) / 0.24);
    const rightColX = cx + 290 * s;
    const slotW = 520 * s;
    const slotH = 292 * s;

    // Two clean stacked/side-by-side YouTube end-screen slots
    const slots = [
      {
        x: rightColX - 150 * s,
        y: cardY - 82 * s,
        w: slotW * 0.72,
        h: slotH * 0.72,
        label: 'PRÓXIMO VÍDEO',
        border: '#38bdf8',
      },
      {
        x: rightColX + 260 * s,
        y: cardY - 82 * s,
        w: slotW * 0.72,
        h: slotH * 0.72,
        label: 'MAIS DESAFIOS',
        border: '#f472b6',
      },
    ];

    slots.forEach((slot) => {
      ctx.save();
      ctx.translate(slot.x, slot.y);
      ctx.scale(slotsPop, slotsPop);
      drawRoundedRect(ctx, -slot.w * 0.5, -slot.h * 0.5, slot.w, slot.h, 22 * s);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
      ctx.fill();
      ctx.lineWidth = 5 * s;
      ctx.strokeStyle = slot.border;
      ctx.stroke();

      // Play icon triangle inside slot
      ctx.beginPath();
      ctx.moveTo(-20 * s, -28 * s);
      ctx.lineTo(32 * s, 0);
      ctx.lineTo(-20 * s, 28 * s);
      ctx.closePath();
      ctx.fillStyle = slot.border;
      ctx.fill();

      ctx.fillStyle = '#e2e8f0';
      ctx.font = `800 ${Math.round(22 * s)}px Outfit, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(slot.label, 0, slot.h * 0.32);
      ctx.restore();
    });

    // 5. Subscribe & Like CTA Buttons (bottom right & bottom center)
    const subBounce = 1 + 0.05 * Math.sin(p * Math.PI * 10);
    ctx.save();
    ctx.translate(rightColX - 105 * s, cardY + 148 * s);
    ctx.scale(slotsPop * subBounce, slotsPop * subBounce);
    drawRoundedRect(ctx, -185 * s, -52 * s, 370 * s, 104 * s, 52 * s);
    ctx.fillStyle = '#ef4444';
    ctx.fill();
    ctx.lineWidth = 6 * s;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    // Bell icon
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(-120 * s, -4 * s, 18 * s, Math.PI, 0);
    ctx.lineTo(-100 * s, 16 * s);
    ctx.lineTo(-140 * s, 16 * s);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${Math.round(34 * s)}px Outfit, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('INSCREVA-SE!', 22 * s, 2 * s);
    ctx.restore();

    const likeBounce = 1 + 0.05 * Math.sin(p * Math.PI * 10 + 1.5);
    ctx.save();
    ctx.translate(rightColX + 270 * s, cardY + 148 * s);
    ctx.scale(slotsPop * likeBounce, slotsPop * likeBounce);
    drawRoundedRect(ctx, -165 * s, -52 * s, 330 * s, 104 * s, 52 * s);
    ctx.fillStyle = '#0ea5e9';
    ctx.fill();
    ctx.lineWidth = 6 * s;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    // Star/Heart spark next to Like
    drawStar(ctx, -108 * s, 0, 20 * s, 9 * s, 5, p * 4);
    ctx.fillStyle = '#fde047';
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${Math.round(32 * s)}px Outfit, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('DEIXE O LIKE!', 20 * s, 2 * s);
    ctx.restore();

    ctx.restore();
  }
}
