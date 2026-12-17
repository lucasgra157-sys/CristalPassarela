import * as THREE from 'three';
import { CompetitorRecord, SCENARIO_LABELS, ScenarioTheme } from './types';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  points = 5,
  rot = 0
): void {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = rot + (i * Math.PI) / points - Math.PI / 2;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

const THEME_BILLBOARD_STYLE: Record<
  ScenarioTheme,
  { bg1: string; bg2: string; accent: string; frameHex: number; slides: string[] }
> = {
  kpop: {
    bg1: '#4c0549',
    bg2: '#831843',
    accent: '#f472b6',
    frameHex: 0xf472b6,
    slides: ['PALCO K-POP', 'LIGHTSTICK SHOW', 'SUPER ESTRELA'],
  },
  natal: {
    bg1: '#0f2942',
    bg2: '#7f1d1d',
    accent: '#38bdf8',
    frameHex: 0x38bdf8,
    slides: ['ÁRVORE DE NATAL', 'PRESENTES MÁGICOS', 'NOITE NEVADA'],
  },
  papel: {
    bg1: '#0f766e',
    bg2: '#b45309',
    accent: '#fde047',
    frameHex: 0x34d399,
    slides: ['RAPOSA ORIGAMI', 'COELHO DE PAPEL', 'SAPINHO DOBRADO'],
  },
  fundo_mar: {
    bg1: '#083344',
    bg2: '#0369a1',
    accent: '#22d3ee',
    frameHex: 0x22d3ee,
    slides: ['BALEIA FELIZ', 'POLVO AMIGÃO', 'TESOURO DO MAR'],
  },
  doces: {
    bg1: '#be185d',
    bg2: '#7c3aed',
    accent: '#fde047',
    frameHex: 0xf9a8d4,
    slides: ['CUPCAKE DOCE', 'ROSQUINHA COLORIDA', 'SORVETE GIGANTE'],
  },
  espaco: {
    bg1: '#090d24',
    bg2: '#312e81',
    accent: '#818cf8',
    frameHex: 0x818cf8,
    slides: ['FOGUETE TURBO', 'PLANETA SATURNO', 'VIAGEM LUNAR'],
  },
  princesas: {
    bg1: '#581c87',
    bg2: '#9d174d',
    accent: '#fde047',
    frameHex: 0xe879f9,
    slides: ['COROA REAL', 'CASTELO MÁGICO', 'VARINHA ESTRELAR'],
  },
  dinossauros: {
    bg1: '#14532d',
    bg2: '#3f6212',
    accent: '#facc15',
    frameHex: 0x4ade80,
    slides: ['T-REX AMIGO', 'VALE DOS DINOS', 'OVO SURPRESA'],
  },
  cyber_abyss: {
    bg1: '#0f172a',
    bg2: '#0369a1',
    accent: '#38bdf8',
    frameHex: 0x38bdf8,
    slides: ['PONTE CRISTAL', 'DESAFIO SUPREMO', 'RUMOS AO PORTAL'],
  },
};

export class BillboardManager {
  private scene: THREE.Scene;
  private rootGroup: THREE.Group;
  private mainCanvas: HTMLCanvasElement;
  private mainCtx: CanvasRenderingContext2D;
  private mainTexture: THREE.CanvasTexture;
  private miniCanvas: HTMLCanvasElement;
  private miniCtx: CanvasRenderingContext2D;
  private miniTexture: THREE.CanvasTexture;
  private frameMat: THREE.MeshStandardMaterial | null = null;
  private customImages: string[] = [];
  private imageCache = new Map<
    string,
    { img: HTMLImageElement; loaded: boolean; ready: Promise<void> }
  >();

  private lastMainSig = '';
  private lastMiniSig = '';

  constructor(scene: THREE.Scene, maxAnisotropy = 4) {
    this.scene = scene;
    this.rootGroup = new THREE.Group();
    this.rootGroup.name = 'GiantBillboardOutdoor';
    this.scene.add(this.rootGroup);

    this.mainCanvas = document.createElement('canvas');
    this.mainCanvas.width = 1024;
    this.mainCanvas.height = 512;
    this.mainCtx = this.mainCanvas.getContext('2d')!;

    this.mainTexture = new THREE.CanvasTexture(this.mainCanvas);
    this.mainTexture.colorSpace = THREE.SRGBColorSpace;
    this.mainTexture.anisotropy = maxAnisotropy;

    this.miniCanvas = document.createElement('canvas');
    this.miniCanvas.width = 1024;
    this.miniCanvas.height = 256;
    this.miniCtx = this.miniCanvas.getContext('2d')!;

    this.miniTexture = new THREE.CanvasTexture(this.miniCanvas);
    this.miniTexture.colorSpace = THREE.SRGBColorSpace;
    this.miniTexture.anisotropy = maxAnisotropy;
  }

  public build(finishZ: number, bridgeHeight: number, scenario: ScenarioTheme): void {
    this.clear();
    this.lastMainSig = '';
    this.lastMiniSig = '';

    const style = THEME_BILLBOARD_STYLE[scenario] ?? THEME_BILLBOARD_STYLE.kpop;
    const zPos = finishZ - 14.5;

    // 1. GIANT MAIN OUTDOOR (Full-image display)
    const boardY = 18.8;
    const boardW = 28;
    const boardH = 14;

    // 2. MINI OUTDOOR BELOW MAIN OUTDOOR (Live stats: Restam X + Na Ponte)
    const miniY = 9.3;
    const miniW = 22;
    const miniH = 4.2;

    const holder = new THREE.Group();
    holder.position.set(0, 0, zPos);

    // Steel structural pylons descending into the abyss supporting both boards
    const steelMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.85,
      roughness: 0.3,
    });
    const legH = boardY + bridgeHeight * 0.7;
    const legGeo = new THREE.BoxGeometry(1.1, legH, 1.1);
    [-8.5, 8.5].forEach((lx) => {
      const leg = new THREE.Mesh(legGeo, steelMat);
      leg.position.set(lx, boardY - legH * 0.5, -0.7);
      holder.add(leg);
    });

    // Main Outdoor Cabinet + Frame + Screen
    const backBox = new THREE.Mesh(
      new THREE.BoxGeometry(boardW + 1.2, boardH + 1.2, 1.1),
      steelMat
    );
    backBox.position.set(0, boardY, -0.65);
    holder.add(backBox);

    this.frameMat = new THREE.MeshStandardMaterial({
      color: style.frameHex,
      emissive: style.frameHex,
      emissiveIntensity: 0.55,
      roughness: 0.25,
      metalness: 0.5,
    });
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(boardW + 1.5, 0.45, 1.3), this.frameMat);
    topBar.position.set(0, boardY + boardH * 0.5 + 0.45, -0.5);
    const botBar = new THREE.Mesh(new THREE.BoxGeometry(boardW + 1.5, 0.45, 1.3), this.frameMat);
    botBar.position.set(0, boardY - boardH * 0.5 - 0.45, -0.5);
    holder.add(topBar, botBar);

    const screenMat = new THREE.MeshBasicMaterial({
      map: this.mainTexture,
      toneMapped: false,
    });
    const screenMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(boardW, boardH),
      screenMat
    );
    screenMesh.position.set(0, boardY, 0.02);
    holder.add(screenMesh);

    // Mini Outdoor Cabinet + Frame + Screen (Directly below the giant outdoor)
    const miniBackBox = new THREE.Mesh(
      new THREE.BoxGeometry(miniW + 0.9, miniH + 0.8, 0.95),
      steelMat
    );
    miniBackBox.position.set(0, miniY, -0.55);
    holder.add(miniBackBox);

    const miniTopBar = new THREE.Mesh(
      new THREE.BoxGeometry(miniW + 1.1, 0.26, 1.1),
      this.frameMat
    );
    miniTopBar.position.set(0, miniY + miniH * 0.5 + 0.26, -0.45);
    const miniBotBar = new THREE.Mesh(
      new THREE.BoxGeometry(miniW + 1.1, 0.26, 1.1),
      this.frameMat
    );
    miniBotBar.position.set(0, miniY - miniH * 0.5 - 0.26, -0.45);
    holder.add(miniTopBar, miniBotBar);

    const miniScreenMat = new THREE.MeshBasicMaterial({
      map: this.miniTexture,
      toneMapped: false,
    });
    const miniScreenMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(miniW, miniH),
      miniScreenMat
    );
    miniScreenMesh.position.set(0, miniY, 0.04);
    holder.add(miniScreenMesh);

    this.rootGroup.add(holder);
  }

  public setCustomImages(urls: string[]): void {
    this.customImages = urls ?? [];
    const activeSet = new Set(this.customImages);
    for (const key of Array.from(this.imageCache.keys())) {
      if (!activeSet.has(key)) {
        this.imageCache.delete(key);
      }
    }

    for (const url of this.customImages) {
      if (this.imageCache.has(url)) continue;
      const img = new Image();
      const entry = {
        img,
        loaded: false,
        ready: Promise.resolve(),
      };
      entry.ready = new Promise<void>((resolve) => {
        img.onload = () => {
          entry.loaded = true;
          this.lastMainSig = '';
          resolve();
        };
        img.onerror = () => resolve();
      });
      img.src = url;
      if (img.complete && img.naturalWidth > 0) {
        entry.loaded = true;
      }
      this.imageCache.set(url, entry);
    }
    this.lastMainSig = '';
  }

  public async waitForAssetsReady(): Promise<void> {
    const promises = Array.from(this.imageCache.values()).map((e) => e.ready);
    await Promise.all(promises);
  }

  public update(
    elapsed: number,
    scenario: ScenarioTheme,
    remainingCount: number,
    activeNumber: string,
    winner: CompetitorRecord | null
  ): void {
    const customCount = this.customImages.length;
    const slideCount = customCount > 0 ? customCount : 3;
    const slideIndex = Math.floor(elapsed / 4.2) % slideCount;
    const customUrl = customCount > 0 ? this.customImages[slideIndex] : '';
    const loadedState = customUrl ? (this.imageCache.get(customUrl)?.loaded ? 1 : 0) : 0;

    const mainSig = `${scenario}|${slideIndex}|${customCount}|${loadedState}|${customUrl.slice(
      0,
      24
    )}`;
    if (mainSig !== this.lastMainSig) {
      this.lastMainSig = mainSig;
      this.redrawMainBillboard(scenario, slideIndex);
      this.mainTexture.needsUpdate = true;
    }

    const miniSig = `${scenario}|${remainingCount}|${activeNumber}|${winner?.id ?? 0}`;
    if (miniSig !== this.lastMiniSig) {
      this.lastMiniSig = miniSig;
      this.redrawMiniBillboard(scenario, remainingCount, activeNumber, winner);
      this.miniTexture.needsUpdate = true;
    }
  }

  private redrawMainBillboard(scenario: ScenarioTheme, slideIndex: number): void {
    const ctx = this.mainCtx;
    const w = 1024;
    const h = 512;
    const style = THEME_BILLBOARD_STYLE[scenario] ?? THEME_BILLBOARD_STYLE.kpop;

    const hasCustom = this.customImages.length > 0;
    const customUrl = hasCustom
      ? this.customImages[slideIndex % this.customImages.length]
      : null;
    const cachedEntry = customUrl ? this.imageCache.get(customUrl) : null;

    if (cachedEntry && cachedEntry.loaded && cachedEntry.img.naturalWidth > 0) {
      const img = cachedEntry.img;
      // Blurred full-bleed ambient fill behind + crisp full image ("imagem inteira") centered
      ctx.save();
      ctx.fillStyle = '#090d1a';
      ctx.fillRect(0, 0, w, h);

      const coverScale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
      const cw = img.naturalWidth * coverScale;
      const ch = img.naturalHeight * coverScale;
      ctx.globalAlpha = 0.35;
      ctx.filter = 'blur(18px)';
      ctx.drawImage(img, (w - cw) * 0.5, (h - ch) * 0.5, cw, ch);
      ctx.restore();

      const containScale = Math.min(w / img.naturalWidth, h / img.naturalHeight);
      const dw = img.naturalWidth * containScale;
      const dh = img.naturalHeight * containScale;
      ctx.drawImage(img, (w - dw) * 0.5, (h - dh) * 0.5, dw, dh);

      // Subtle slide dots at bottom center if multiple custom images
      if (this.customImages.length > 1) {
        const totalDots = Math.min(10, this.customImages.length);
        const activeDot = slideIndex % totalDots;
        const startX = w * 0.5 - ((totalDots - 1) * 28) * 0.5;
        for (let i = 0; i < totalDots; i++) {
          ctx.beginPath();
          ctx.arc(startX + i * 28, h - 22, i === activeDot ? 9 : 6, 0, Math.PI * 2);
          ctx.fillStyle = i === activeDot ? '#fde047' : 'rgba(255,255,255,0.55)';
          ctx.fill();
        }
      }
      return;
    }

    // Default full-billboard themed visual
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, style.bg1);
    bg.addColorStop(1, style.bg2);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
    for (let x = -200; x < w + 200; x += 90) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 40, 0);
      ctx.lineTo(x - 140, h);
      ctx.lineTo(x - 180, h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    this.drawThemeSlideArt(ctx, scenario, slideIndex % 3, w * 0.5, 215, style.accent);

    drawRoundedRect(ctx, w * 0.5 - 320, h - 98, 640, 68, 34);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = style.accent;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 34px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      `${SCENARIO_LABELS[scenario].toUpperCase()}  •  ${style.slides[slideIndex % 3]}`,
      w * 0.5,
      h - 64
    );
  }

  private redrawMiniBillboard(
    scenario: ScenarioTheme,
    remainingCount: number,
    activeNumber: string,
    winner: CompetitorRecord | null
  ): void {
    const ctx = this.miniCtx;
    const w = 1024;
    const h = 256;
    const style = THEME_BILLBOARD_STYLE[scenario] ?? THEME_BILLBOARD_STYLE.kpop;

    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#090f1f');
    bg.addColorStop(1, style.bg1);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Left panel: Remaining count ("RESTAM X!") or Winner
    const counterText = winner
      ? `VENCEDOR #${winner.numberLabel}!`
      : remainingCount === 1
      ? 'RESTA 1!'
      : `RESTAM ${remainingCount}!`;

    drawRoundedRect(ctx, 28, 26, 480, 204, 30);
    ctx.fillStyle = winner ? '#fbbf24' : '#0f172a';
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = winner ? '#ffffff' : style.accent;
    ctx.stroke();

    ctx.fillStyle = winner ? '#0f172a' : '#ffffff';
    ctx.font = `900 ${winner ? 56 : 78}px Outfit, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(counterText, 268, 130);

    // Right panel: Active runner ("NA PONTE: #XX")
    drawRoundedRect(ctx, 532, 26, 464, 204, 30);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.stroke();

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '800 32px Outfit, sans-serif';
    ctx.fillText(winner ? 'DESAFIO CONCLUÍDO' : 'NA PONTE AGORA', 764, 82);

    ctx.fillStyle = '#fde047';
    ctx.font = '900 76px Outfit, sans-serif';
    ctx.fillText(winner ? 'PARABÉNS!' : `#${activeNumber}`, 764, 162);
  }

  private drawThemeSlideArt(
    ctx: CanvasRenderingContext2D,
    scenario: ScenarioTheme,
    slideIndex: number,
    cx: number,
    cy: number,
    accent: string
  ): void {
    ctx.save();
    // Circular showcase medallion
    ctx.beginPath();
    ctx.arc(cx, cy, 175, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = accent;
    ctx.stroke();

    ctx.translate(cx, cy);

    switch (scenario) {
      case 'kpop': {
        if (slideIndex === 0) {
          // Heart lightstick
          ctx.fillStyle = '#f472b6';
          ctx.beginPath();
          ctx.arc(-32, -28, 42, 0, Math.PI * 2);
          ctx.arc(32, -28, 42, 0, Math.PI * 2);
          ctx.moveTo(-70, -10);
          ctx.lineTo(0, 62);
          ctx.lineTo(70, -10);
          ctx.fill();
          ctx.fillStyle = '#e2e8f0';
          drawRoundedRect(ctx, -14, 52, 28, 86, 10);
          ctx.fill();
        } else if (slideIndex === 1) {
          // Stage equalizer bars
          const cols = ['#f472b6', '#38bdf8', '#fde047', '#c084fc', '#fb7185'];
          const heights = [90, 155, 190, 130, 105];
          for (let i = 0; i < 5; i++) {
            ctx.fillStyle = cols[i];
            drawRoundedRect(ctx, -105 + i * 44, 90 - heights[i], 32, heights[i], 8);
            ctx.fill();
          }
        } else {
          drawStar(ctx, 0, 0, 115, 52, 5, 0.1);
          ctx.fillStyle = '#fde047';
          ctx.fill();
          drawStar(ctx, 0, 0, 68, 30, 5, 0.1);
          ctx.fillStyle = '#f472b6';
          ctx.fill();
        }
        break;
      }

      case 'natal': {
        if (slideIndex === 0) {
          // Christmas tree
          ctx.fillStyle = '#16a34a';
          [[-85, 55, 85, -10], [-70, 0, 70, -65], [-52, -52, 52, -112]].forEach(
            ([lx, by, rx, ty]) => {
              ctx.beginPath();
              ctx.moveTo(lx, by);
              ctx.lineTo(rx, by);
              ctx.lineTo(0, ty);
              ctx.closePath();
              ctx.fill();
            }
          );
          ctx.fillStyle = '#92400e';
          ctx.fillRect(-18, 55, 36, 48);
          drawStar(ctx, 0, -118, 24, 10, 5, 0);
          ctx.fillStyle = '#fde047';
          ctx.fill();
        } else if (slideIndex === 1) {
          // Gift box
          drawRoundedRect(ctx, -78, -50, 156, 135, 16);
          ctx.fillStyle = '#ef4444';
          ctx.fill();
          ctx.fillStyle = '#fde047';
          ctx.fillRect(-16, -50, 32, 135);
          ctx.fillRect(-78, 2, 156, 30);
          ctx.beginPath();
          ctx.arc(-26, -68, 24, 0, Math.PI * 2);
          ctx.arc(26, -68, 24, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Smiling snowman
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(0, 48, 58, 0, Math.PI * 2);
          ctx.arc(0, -35, 42, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(-44, 0, 88, 18);
          ctx.fillStyle = '#f97316';
          ctx.beginPath();
          ctx.moveTo(0, -34);
          ctx.lineTo(36, -26);
          ctx.lineTo(0, -20);
          ctx.fill();
        }
        break;
      }

      case 'papel': {
        // Origami geometric craft animals
        const mainColor =
          slideIndex === 0 ? '#fb923c' : slideIndex === 1 ? '#f8fafc' : '#34d399';
        ctx.fillStyle = mainColor;
        ctx.beginPath();
        ctx.moveTo(-88, -18);
        ctx.lineTo(88, -18);
        ctx.lineTo(0, 92);
        ctx.closePath();
        ctx.fill();
        // Paper ears
        ctx.beginPath();
        ctx.moveTo(-82, -18);
        ctx.lineTo(-55, -108);
        ctx.lineTo(-18, -18);
        ctx.moveTo(82, -18);
        ctx.lineTo(55, -108);
        ctx.lineTo(18, -18);
        ctx.fill();
        // Cute eyes & nose
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(-28, 10, 10, 0, Math.PI * 2);
        ctx.arc(28, 10, 10, 0, Math.PI * 2);
        ctx.arc(0, 48, 12, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'fundo_mar': {
        if (slideIndex === 0) {
          // Cute whale
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.ellipse(-10, 15, 92, 62, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(74, 15);
          ctx.lineTo(122, -25);
          ctx.lineTo(114, 48);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.arc(-48, 4, 10, 0, Math.PI * 2);
          ctx.fill();
        } else if (slideIndex === 1) {
          // Cute pink octopus
          ctx.fillStyle = '#f472b6';
          ctx.beginPath();
          ctx.arc(0, -24, 64, 0, Math.PI * 2);
          ctx.fill();
          for (let t = -3; t <= 3; t++) {
            drawRoundedRect(ctx, t * 24 - 10, 22, 20, 68, 10);
            ctx.fill();
          }
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.arc(-22, -26, 9, 0, Math.PI * 2);
          ctx.arc(22, -26, 9, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Golden treasure star + fish
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath();
          ctx.ellipse(-15, 0, 74, 48, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(52, 0);
          ctx.lineTo(106, -42);
          ctx.lineTo(106, 42);
          ctx.closePath();
          ctx.fill();
        }
        break;
      }

      case 'doces': {
        if (slideIndex === 0) {
          // Cupcake
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath();
          ctx.moveTo(-64, 10);
          ctx.lineTo(64, 10);
          ctx.lineTo(46, 92);
          ctx.lineTo(-46, 92);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#f472b6';
          ctx.beginPath();
          ctx.arc(0, -14, 68, Math.PI, 0);
          ctx.fill();
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.arc(0, -88, 18, 0, Math.PI * 2);
          ctx.fill();
        } else if (slideIndex === 1) {
          // Sprinkled donut
          ctx.fillStyle = '#f59e0b';
          ctx.beginPath();
          ctx.arc(0, 0, 92, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#f472b6';
          ctx.beginPath();
          ctx.arc(0, 0, 82, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#1e1b4b';
          ctx.beginPath();
          ctx.arc(0, 0, 32, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Ice cream cone
          ctx.fillStyle = '#f59e0b';
          ctx.beginPath();
          ctx.moveTo(-48, 0);
          ctx.lineTo(48, 0);
          ctx.lineTo(0, 112);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(-22, -24, 38, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#f472b6';
          ctx.beginPath();
          ctx.arc(22, -24, 38, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.arc(0, -64, 36, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      case 'espaco': {
        if (slideIndex === 0) {
          // Rocket ship
          ctx.fillStyle = '#f8fafc';
          ctx.beginPath();
          ctx.ellipse(0, -10, 40, 86, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.moveTo(-36, 36);
          ctx.lineTo(-68, 84);
          ctx.lineTo(-22, 68);
          ctx.moveTo(36, 36);
          ctx.lineTo(68, 84);
          ctx.lineTo(22, 68);
          ctx.fill();
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(0, -24, 20, 0, Math.PI * 2);
          ctx.fill();
        } else if (slideIndex === 1) {
          // Ringed planet
          ctx.fillStyle = '#818cf8';
          ctx.beginPath();
          ctx.arc(0, 0, 62, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 14;
          ctx.beginPath();
          ctx.ellipse(0, 0, 118, 28, -0.35, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          // Crescent moon + stars
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.arc(-10, 0, 74, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#1e1b4b';
          ctx.beginPath();
          ctx.arc(24, -18, 62, 0, Math.PI * 2);
          ctx.fill();
          drawStar(ctx, 72, -62, 22, 10, 5, 0);
          ctx.fillStyle = '#ffffff';
          ctx.fill();
        }
        break;
      }

      case 'princesas': {
        if (slideIndex === 0) {
          // Royal golden crown
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath();
          ctx.moveTo(-88, 56);
          ctx.lineTo(-96, -54);
          ctx.lineTo(-38, -4);
          ctx.lineTo(0, -82);
          ctx.lineTo(38, -4);
          ctx.lineTo(96, -54);
          ctx.lineTo(88, 56);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#e879f9';
          ctx.beginPath();
          ctx.arc(0, 14, 18, 0, Math.PI * 2);
          ctx.fill();
        } else if (slideIndex === 1) {
          // Fairy castle
          ctx.fillStyle = '#f5d0fe';
          ctx.fillRect(-74, -22, 148, 106);
          ctx.fillStyle = '#e879f9';
          ctx.beginPath();
          ctx.moveTo(-88, -22);
          ctx.lineTo(-54, -92);
          ctx.lineTo(-20, -22);
          ctx.moveTo(20, -22);
          ctx.lineTo(54, -92);
          ctx.lineTo(88, -22);
          ctx.moveTo(-36, -22);
          ctx.lineTo(0, -114);
          ctx.lineTo(36, -22);
          ctx.fill();
        } else {
          // Magic star wand
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 14;
          ctx.beginPath();
          ctx.moveTo(-64, 92);
          ctx.lineTo(24, -18);
          ctx.stroke();
          drawStar(ctx, 32, -28, 62, 26, 5, 0.2);
          ctx.fillStyle = '#f472b6';
          ctx.fill();
        }
        break;
      }

      case 'dinossauros': {
        if (slideIndex === 0 || slideIndex === 1) {
          // Cute T-Rex silhouette head
          ctx.fillStyle = '#4ade80';
          drawRoundedRect(ctx, -68, -76, 144, 84, 28);
          ctx.fill();
          drawRoundedRect(ctx, -68, -10, 62, 104, 20);
          ctx.fill();
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.arc(24, -42, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          for (let t = 0; t < 3; t++) {
            ctx.beginPath();
            ctx.moveTo(12 + t * 20, 8);
            ctx.lineTo(20 + t * 20, 24);
            ctx.lineTo(28 + t * 20, 8);
            ctx.fill();
          }
        } else {
          // Cracked dino egg
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.ellipse(0, 8, 66, 86, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#4ade80';
          ctx.beginPath();
          ctx.arc(-26, -18, 16, 0, Math.PI * 2);
          ctx.arc(22, 28, 20, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      default: {
        drawStar(ctx, 0, 0, 98, 44, 6, 0);
        ctx.fillStyle = '#38bdf8';
        ctx.fill();
        break;
      }
    }

    ctx.restore();
  }

  public clear(): void {
    this.frameMat = null;
    this.rootGroup.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material?.dispose();
        }
      }
    });
    while (this.rootGroup.children.length > 0) {
      this.rootGroup.remove(this.rootGroup.children[0]);
    }
  }

  public dispose(): void {
    this.clear();
    this.mainTexture.dispose();
    this.miniTexture.dispose();
    this.scene.remove(this.rootGroup);
  }
}
