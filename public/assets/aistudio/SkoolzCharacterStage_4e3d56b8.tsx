import React, { useEffect, useRef, useState } from 'react';
import { Users } from 'lucide-react';
import { RATTE_3D_IMAGE, TEAM_3D_IMAGE } from '../data/initialData';
import type { TutorialAudioMode } from '../types/os';

interface SkoolzCharacterStageProps {
  spotlightIndex: number; // -1 = full 5-character team, 0..4 = Klinge, Joint, Feuerzeug, Bong, Ratte
  isSpeaking: boolean;
  audioMode: TutorialAudioMode;
  audioLevelRef: React.MutableRefObject<number>;
  activeSentenceIndex?: number;
}

interface CharacterSpec {
  id: string;
  name: string;
  sourceKind: 'team' | 'ratte';
  srcX: number;
  srcY: number;
  srcW: number;
  srcH: number;
  mouthX: number;
  mouthY: number;
  mouthRx: number;
  mouthRy: number;
  glowColor: string;
  stageTop: string;
  stageMid: string;
  stageFloor: string;
  homeX: number;
  strideSpeed: number;
  strideRange: number;
  bobHeight: number;
  tiltAngle: number;
}

const CHARACTER_SPECS: CharacterSpec[] = [
  {
    id: 'klinge',
    name: 'Klinge',
    sourceKind: 'team',
    srcX: 0.02,
    srcY: 0.03,
    srcW: 0.34,
    srcH: 0.8,
    mouthX: 0.198,
    mouthY: 0.44,
    mouthRx: 0.048,
    mouthRy: 0.052,
    glowColor: 'rgba(168, 85, 247, 0.58)',
    stageTop: '#160d2e',
    stageMid: '#26144a',
    stageFloor: '#090614',
    homeX: 0.125,
    strideSpeed: 4.5,
    strideRange: 108,
    bobHeight: 15,
    tiltAngle: 0.045,
  },
  {
    id: 'joint',
    name: 'Joint',
    sourceKind: 'team',
    srcX: 0.34,
    srcY: 0.12,
    srcW: 0.16,
    srcH: 0.8,
    mouthX: 0.416,
    mouthY: 0.48,
    mouthRx: 0.035,
    mouthRy: 0.045,
    glowColor: 'rgba(245, 158, 11, 0.55)',
    stageTop: '#07241a',
    stageMid: '#19351e',
    stageFloor: '#040d0a',
    homeX: 0.315,
    strideSpeed: 2.9,
    strideRange: 86,
    bobHeight: 10,
    tiltAngle: 0.032,
  },
  {
    id: 'feuerzeug',
    name: 'Feuerzeug',
    sourceKind: 'team',
    srcX: 0.49,
    srcY: 0.05,
    srcW: 0.24,
    srcH: 0.86,
    mouthX: 0.596,
    mouthY: 0.45,
    mouthRx: 0.044,
    mouthRy: 0.045,
    glowColor: 'rgba(34, 197, 94, 0.58)',
    stageTop: '#072914',
    stageMid: '#1f3611',
    stageFloor: '#050e08',
    homeX: 0.49,
    strideSpeed: 4.9,
    strideRange: 115,
    bobHeight: 17,
    tiltAngle: 0.048,
  },
  {
    id: 'bong',
    name: 'Bong',
    sourceKind: 'team',
    srcX: 0.72,
    srcY: 0.05,
    srcW: 0.26,
    srcH: 0.87,
    mouthX: 0.818,
    mouthY: 0.562,
    mouthRx: 0.044,
    mouthRy: 0.046,
    glowColor: 'rgba(56, 189, 248, 0.6)',
    stageTop: '#07233b',
    stageMid: '#0d3459',
    stageFloor: '#030b16',
    homeX: 0.685,
    strideSpeed: 3.4,
    strideRange: 94,
    bobHeight: 12,
    tiltAngle: 0.035,
  },
  {
    id: 'ratte',
    name: 'Ratte',
    sourceKind: 'ratte',
    srcX: 0.19,
    srcY: 0.06,
    srcW: 0.62,
    srcH: 0.89,
    mouthX: 0.5,
    mouthY: 0.415,
    mouthRx: 0.095,
    mouthRy: 0.056,
    glowColor: 'rgba(236, 72, 153, 0.62)',
    stageTop: '#240724',
    stageMid: '#3d103c',
    stageFloor: '#0d040f',
    homeX: 0.865,
    strideSpeed: 4.2,
    strideRange: 105,
    bobHeight: 14,
    tiltAngle: 0.042,
  },
];

interface StageAssetCache {
  teamImg: HTMLImageElement;
  ratteImg: HTMLImageElement;
  sprites: HTMLCanvasElement[];
  teamBg: HTMLCanvasElement;
  soloBgs: HTMLCanvasElement[];
}

let cachedStageAssets: StageAssetCache | null = null;
let cachedStagePromise: Promise<StageAssetCache> | null = null;

function buildCharacterSprite(
  img: HTMLImageElement,
  spec: CharacterSpec
): HTMLCanvasElement {
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  const sx = Math.round(spec.srcX * iw);
  const sy = Math.round(spec.srcY * ih);
  const sw = Math.round(spec.srcW * iw);
  const sh = Math.round(spec.srcH * ih);

  const off = document.createElement('canvas');
  off.width = sw;
  off.height = sh;
  const ctx = off.getContext('2d');
  if (!ctx) return off;

  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

  const imgData = ctx.getImageData(0, 0, sw, sh);
  const d = imgData.data;
  const cx = sw * 0.5;
  const cy = sh * 0.5;
  const invRx = 1 / (sw * 0.49);
  const invRy = 1 / (sh * 0.49);
  const isRatte = spec.sourceKind === 'ratte';

  for (let y = 0; y < sh; y++) {
    const dy = (y - cy) * invRy;
    const dy2 = dy * dy;
    for (let x = 0; x < sw; x++) {
      const idx = (y * sw + x) * 4;
      const dx = (x - cx) * invRx;
      const dist = Math.sqrt(dx * dx + dy2);

      let alpha = 1;
      const featherStart = isRatte ? 0.65 : 0.72;
      if (dist > featherStart) {
        alpha = Math.max(0, 1 - (dist - featherStart) / (1 - featherStart));
      }
      if (!isRatte && dist > 0.46) {
        const lum = d[idx] * 0.299 + d[idx + 1] * 0.587 + d[idx + 2] * 0.114;
        if (lum < 42) {
          alpha *= Math.max(0.05, lum / 42);
        }
      }
      d[idx + 3] = Math.round(d[idx + 3] * alpha);
    }
  }
  ctx.putImageData(imgData, 0, 0);
  return off;
}

function buildSoloBackground(img: HTMLImageElement, spec: CharacterSpec): HTMLCanvasElement {
  const bg = document.createElement('canvas');
  bg.width = 1280;
  bg.height = 720;
  const bctx = bg.getContext('2d');
  if (!bctx) return bg;

  const skyGrad = bctx.createLinearGradient(0, 0, 0, 720);
  skyGrad.addColorStop(0, spec.stageTop);
  skyGrad.addColorStop(0.58, spec.stageMid);
  skyGrad.addColorStop(1, spec.stageFloor);
  bctx.fillStyle = skyGrad;
  bctx.fillRect(0, 0, 1280, 720);

  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  bctx.save();
  bctx.globalAlpha = 0.42;
  bctx.filter = 'blur(34px) saturate(1.35) brightness(0.75)';
  bctx.drawImage(
    img,
    spec.srcX * iw,
    spec.srcY * ih,
    spec.srcW * iw,
    spec.srcH * ih,
    -60,
    -40,
    1400,
    800
  );
  bctx.restore();

  const floorGrad = bctx.createLinearGradient(0, 480, 0, 720);
  floorGrad.addColorStop(0, 'rgba(6, 12, 24, 0)');
  floorGrad.addColorStop(0.5, 'rgba(8, 15, 32, 0.55)');
  floorGrad.addColorStop(1, 'rgba(2, 5, 14, 0.94)');
  bctx.fillStyle = floorGrad;
  bctx.fillRect(0, 480, 1280, 240);

  return bg;
}

function drawCharacterSceneEffects(
  ctx: CanvasRenderingContext2D,
  spotIdx: number,
  t: number,
  active: boolean
) {
  const W = 1280;
  const H = 720;
  const intensity = active ? 1 : 0.42;

  ctx.save();
  if (spotIdx === 0) {
    // Klinge: diagonal focus light sweeps + geometric lock pulse
    for (let b = 0; b < 3; b++) {
      const bx = ((t * 110 + b * 420) % (W + 400)) - 200;
      const beam = ctx.createLinearGradient(bx, 0, bx + 180, H);
      beam.addColorStop(0, 'rgba(168, 85, 247, 0)');
      beam.addColorStop(0.5, `rgba(168, 85, 247, ${(0.11 * intensity).toFixed(3)})`);
      beam.addColorStop(1, 'rgba(168, 85, 247, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(bx, 0);
      ctx.lineTo(bx + 150, 0);
      ctx.lineTo(bx + 360, H);
      ctx.lineTo(bx + 210, H);
      ctx.closePath();
      ctx.fill();
    }
    const ringR = 130 + ((t * 55) % 210);
    ctx.strokeStyle = `rgba(192, 132, 252, ${(0.22 * intensity * (1 - (ringR - 130) / 210)).toFixed(3)})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(W / 2, H * 0.48, ringR, 0, Math.PI * 2);
    ctx.stroke();
  } else if (spotIdx === 1) {
    // Joint: calm drifting golden/emerald study wisps
    for (let k = 0; k < 10; k++) {
      const progress = (t * 0.14 + k * 0.11) % 1;
      const px = W * (0.14 + k * 0.08) + Math.sin(t * 0.9 + k * 1.4) * 38;
      const py = H * (0.88 - progress * 0.78);
      const r = 18 + Math.sin(t + k) * 6;
      const alpha = Math.sin(progress * Math.PI) * 0.18 * intensity;
      const wisp = ctx.createRadialGradient(px, py, 2, px, py, r * 2);
      wisp.addColorStop(0, `rgba(251, 191, 36, ${alpha.toFixed(3)})`);
      wisp.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = wisp;
      ctx.beginPath();
      ctx.arc(px, py, r * 2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (spotIdx === 2) {
    // Feuerzeug: rising bright sparks + sleek AI scanner light sweep
    for (let k = 0; k < 16; k++) {
      const progress = (t * 0.34 + k * 0.073) % 1;
      const px = W * (0.1 + ((k * 0.17) % 0.8)) + Math.sin(t * 2.4 + k) * 26;
      const py = H * (0.94 - progress * 0.88);
      const r = 3.5 + (k % 3) * 1.8;
      const alpha = Math.sin(progress * Math.PI) * 0.65 * intensity;
      ctx.fillStyle =
        k % 2 === 0
          ? `rgba(134, 239, 172, ${alpha.toFixed(3)})`
          : `rgba(253, 224, 71, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
    const scanY = H * (0.2 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.5)));
    const scanGrad = ctx.createLinearGradient(0, scanY - 14, 0, scanY + 14);
    scanGrad.addColorStop(0, 'rgba(74, 222, 128, 0)');
    scanGrad.addColorStop(0.5, `rgba(74, 222, 128, ${(0.22 * intensity).toFixed(3)})`);
    scanGrad.addColorStop(1, 'rgba(74, 222, 128, 0)');
    ctx.fillStyle = scanGrad;
    ctx.fillRect(0, scanY - 14, W, 28);
  } else if (spotIdx === 3) {
    // Bong: rising liquid-glass bubbles + expanding Watch-Sync wave rings
    for (let k = 0; k < 12; k++) {
      const progress = (t * 0.2 + k * 0.09) % 1;
      const px = W * (0.12 + k * 0.072) + Math.sin(t * 1.3 + k) * 20;
      const py = H * (0.96 - progress * 0.9);
      const r = 7 + (k % 4) * 5;
      const alpha = Math.sin(progress * Math.PI) * 0.28 * intensity;
      ctx.strokeStyle = `rgba(125, 211, 252, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let rIdx = 0; rIdx < 2; rIdx++) {
      const waveR = 110 + ((t * 70 + rIdx * 130) % 260);
      const waveAlpha = 0.24 * intensity * (1 - (waveR - 110) / 260);
      ctx.strokeStyle = `rgba(56, 189, 248, ${waveAlpha.toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(W / 2, H * 0.5, waveR, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (spotIdx === 4) {
    // Ratte: floating circular Watch-Sticker dials & rose-magenta sparkles
    for (let k = 0; k < 8; k++) {
      const progress = (t * 0.18 + k * 0.13) % 1;
      const px = W * (0.1 + ((k * 0.23) % 0.82)) + Math.sin(t * 1.5 + k * 1.2) * 30;
      const py = H * (0.9 - progress * 0.8);
      const r = 16 + (k % 3) * 8;
      const alpha = Math.sin(progress * Math.PI) * 0.3 * intensity;
      ctx.strokeStyle = `rgba(244, 114, 182, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = `rgba(251, 207, 232, ${(alpha * 0.7).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(px, py, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = src;
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${src}`));
  });
}

function loadStageAssets(): Promise<StageAssetCache> {
  if (cachedStageAssets) return Promise.resolve(cachedStageAssets);
  if (cachedStagePromise) return cachedStagePromise;

  cachedStagePromise = Promise.all([loadImage(TEAM_3D_IMAGE), loadImage(RATTE_3D_IMAGE)])
    .then(([teamImg, ratteImg]) => {
      const sprites = CHARACTER_SPECS.map((spec) =>
        buildCharacterSprite(spec.sourceKind === 'ratte' ? ratteImg : teamImg, spec)
      );
      const soloBgs = CHARACTER_SPECS.map((spec) =>
        buildSoloBackground(spec.sourceKind === 'ratte' ? ratteImg : teamImg, spec)
      );

      const teamBg = document.createElement('canvas');
      teamBg.width = 1280;
      teamBg.height = 720;
      const bctx = teamBg.getContext('2d');
      if (bctx) {
        bctx.fillStyle = '#070c18';
        bctx.fillRect(0, 0, 1280, 720);
        bctx.save();
        bctx.filter = 'blur(18px) brightness(0.46) saturate(1.25)';
        bctx.drawImage(teamImg, -30, -20, 1340, 760);
        bctx.restore();

        const floorGrad = bctx.createLinearGradient(0, 500, 0, 720);
        floorGrad.addColorStop(0, 'rgba(6, 12, 24, 0)');
        floorGrad.addColorStop(0.55, 'rgba(15, 28, 52, 0.55)');
        floorGrad.addColorStop(1, 'rgba(4, 8, 18, 0.94)');
        bctx.fillStyle = floorGrad;
        bctx.fillRect(0, 500, 1280, 220);
      }

      cachedStageAssets = { teamImg, ratteImg, sprites, teamBg, soloBgs };
      return cachedStageAssets;
    })
    .catch((err) => {
      cachedStagePromise = null;
      throw err;
    });

  return cachedStagePromise;
}

export const SkoolzCharacterStage: React.FC<SkoolzCharacterStageProps> = ({
  spotlightIndex,
  isSpeaking,
  audioMode,
  audioLevelRef,
  activeSentenceIndex = 0,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const assetsRef = useRef<StageAssetCache | null>(cachedStageAssets);
  const sceneElapsedRef = useRef(0);
  const sentenceBumpRef = useRef(0);

  const [imgReady, setImgReady] = useState<boolean>(Boolean(cachedStageAssets));
  const [imgError, setImgError] = useState(false);

  const propsRef = useRef({
    spotlightIndex,
    isSpeaking,
    audioMode,
    activeSentenceIndex,
  });
  useEffect(() => {
    propsRef.current = {
      spotlightIndex,
      isSpeaking,
      audioMode,
      activeSentenceIndex,
    };
    sentenceBumpRef.current = 1;
  }, [spotlightIndex, isSpeaking, audioMode, activeSentenceIndex]);

  useEffect(() => {
    if (assetsRef.current) return;
    let cancelled = false;
    void loadStageAssets()
      .then((assets) => {
        if (cancelled) return;
        assetsRef.current = assets;
        setImgReady(true);
      })
      .catch(() => {
        if (!cancelled) setImgError(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!imgReady) return;
    let rafId = 0;
    let lastTs = performance.now();
    let smoothMouth = 0;
    let motionBlend = 0;

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      const {
        spotlightIndex: spotIdx,
        isSpeaking: speaking,
        audioMode: mode,
        activeSentenceIndex: sentIdx,
      } = propsRef.current;

      sceneElapsedRef.current += dt;
      sentenceBumpRef.current = Math.max(0, sentenceBumpRef.current - dt * 1.4);
      const t = sceneElapsedRef.current;

      const targetBlend = speaking ? 1 : 0;
      motionBlend += (targetBlend - motionBlend) * Math.min(1, dt * 4.5);

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      const assets = assetsRef.current;

      if (canvas && ctx && assets && assets.sprites.length === 5) {
        const { teamImg, ratteImg, sprites, teamBg, soloBgs } = assets;
        const W = 1280;
        const H = 720;

        ctx.clearRect(0, 0, W, H);

        if (spotIdx >= 0 && spotIdx < 5) {
          ctx.drawImage(soloBgs[spotIdx], 0, 0, W, H);
          drawCharacterSceneEffects(ctx, spotIdx, t, speaking);
        } else {
          ctx.drawImage(teamBg, 0, 0, W, H);
        }

        let targetMouth = 0;
        if (speaking) {
          const liveAudio = audioLevelRef.current;
          if (mode === 'sound' && liveAudio > 0.025) {
            targetMouth = Math.min(1, liveAudio * 1.75);
          } else {
            const syll1 = Math.max(0, Math.sin(t * 14.5));
            const syll2 = Math.max(0, Math.sin(t * 9.3 + 1.1));
            const phraseGate = Math.sin(t * 2.8) > -0.66 ? 1 : 0.14;
            targetMouth = Math.min(0.95, (syll1 * 0.6 + syll2 * 0.4) * phraseGate);
          }
        }
        smoothMouth += (targetMouth - smoothMouth) * Math.min(1, dt * 18);

        if (spotIdx >= 0 && spotIdx < 5) {
          // SOLO CHARACTER FILM SEQUENCE
          const spec = CHARACTER_SPECS[spotIdx];
          const sprite = sprites[spotIdx];
          const sourceImg = spec.sourceKind === 'ratte' ? ratteImg : teamImg;
          const iw = sourceImg.naturalWidth;
          const ih = sourceImg.naturalHeight;

          const introRamp = Math.min(1, t / 0.65);
          const sentenceLift = Math.sin(sentenceBumpRef.current * Math.PI) * 0.05;
          const camZoom = 0.96 + introRamp * 0.08 + sentenceLift + Math.sin(t * 0.7) * 0.02;

          const walkX = Math.sin(t * 1.15) * spec.strideRange * motionBlend;
          const walkY =
            -Math.abs(Math.sin(t * spec.strideSpeed)) * spec.bobHeight * motionBlend +
            Math.sin(t * 1.8) * 3 * (1 - motionBlend);
          const walkTilt = Math.sin(t * spec.strideSpeed * 0.5) * spec.tiltAngle * motionBlend;

          const centerX = W * 0.5 + walkX;
          const baseCenterY = H * 0.49;
          const centerY = baseCenterY + walkY;

          const aspect = sprite.width / Math.max(1, sprite.height);
          const drawH = H * 0.84 * camZoom;
          const drawW = drawH * aspect;

          ctx.save();
          const halo = ctx.createRadialGradient(
            centerX,
            centerY,
            drawW * 0.08,
            centerX,
            centerY,
            Math.max(drawW, drawH) * 0.65
          );
          halo.addColorStop(0, spec.glowColor);
          halo.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(centerX, centerY, Math.max(drawW, drawH) * 0.65, 0, Math.PI * 2);
          ctx.fill();

          const liftFactor = Math.max(0.75, 1 + walkY / 65);
          ctx.fillStyle = 'rgba(2, 6, 18, 0.62)';
          ctx.beginPath();
          ctx.ellipse(
            centerX,
            baseCenterY + drawH * 0.46,
            drawW * 0.3 * liftFactor,
            15 * liftFactor,
            0,
            0,
            Math.PI * 2
          );
          ctx.fill();

          ctx.translate(centerX, centerY);
          ctx.rotate(walkTilt);
          ctx.drawImage(sprite, -drawW / 2, -drawH / 2, drawW, drawH);

          if (smoothMouth > 0.04) {
            const relMx = ((spec.mouthX - (spec.srcX + spec.srcW / 2)) / spec.srcW) * drawW;
            const relMy = ((spec.mouthY - (spec.srcY + spec.srcH / 2)) / spec.srcH) * drawH;
            const mRx = (spec.mouthRx / spec.srcW) * drawW;
            const mRy = (spec.mouthRy / spec.srcH) * drawH;
            const jawDrop = smoothMouth * mRy * 0.34;

            ctx.save();
            ctx.beginPath();
            ctx.ellipse(
              relMx,
              relMy + jawDrop * 0.35,
              mRx * (1 + smoothMouth * 0.07),
              mRy * (1 + smoothMouth * 0.28),
              0,
              0,
              Math.PI * 2
            );
            ctx.clip();

            ctx.fillStyle = `rgba(12, 4, 8, ${(0.58 * smoothMouth).toFixed(2)})`;
            ctx.beginPath();
            ctx.ellipse(
              relMx,
              relMy + mRy * 0.06,
              mRx * 0.68,
              mRy * (0.18 + smoothMouth * 0.34),
              0,
              0,
              Math.PI * 2
            );
            ctx.fill();

            const lowerSrcX = (spec.mouthX - spec.mouthRx * 1.1) * iw;
            const lowerSrcY = (spec.mouthY + spec.mouthRy * 0.02) * ih;
            const lowerSrcW = spec.mouthRx * 2.2 * iw;
            const lowerSrcH = spec.mouthRy * 1.15 * ih;

            ctx.drawImage(
              sourceImg,
              lowerSrcX,
              lowerSrcY,
              lowerSrcW,
              lowerSrcH,
              relMx - mRx * 1.1 * (1 + smoothMouth * 0.04),
              relMy + jawDrop * 0.85,
              mRx * 2.2 * (1 + smoothMouth * 0.04),
              mRy * 1.15
            );
            ctx.restore();
          }

          ctx.restore();
        } else {
          // 5-CHARACTER TEAM CHOREOGRAPHY (Begrüßung, Abschluss, Outro)
          const activeLead = speaking ? sentIdx % 5 : -1;

          for (let i = 0; i < 5; i++) {
            const spec = CHARACTER_SPECS[i];
            const sprite = sprites[i];
            const sourceImg = spec.sourceKind === 'ratte' ? ratteImg : teamImg;
            const iw = sourceImg.naturalWidth;
            const ih = sourceImg.naturalHeight;
            const isLead = activeLead === i;

            const beatPhase = t * 3.8 + i * 0.85;
            const entryZoom = Math.min(1, t / 0.9);
            const scale = 0.88 + entryZoom * 0.05 + (isLead ? 0.07 : 0);
            const walkX = Math.sin(t * 1.3 + i * 0.8) * 14 * motionBlend;
            const walkY =
              -Math.abs(Math.sin(beatPhase)) * (isLead ? 14 : 8) * motionBlend +
              Math.sin(t * 1.9 + i) * 3 * (1 - motionBlend);
            const walkTilt = Math.sin(beatPhase * 0.5) * 0.028 * motionBlend;

            const centerX = spec.homeX * W + walkX;
            const baseCenterY = H * 0.51;
            const centerY = baseCenterY + walkY;

            const aspect = sprite.width / Math.max(1, sprite.height);
            const drawH = H * 0.72 * scale;
            const drawW = Math.min(W * 0.34, drawH * aspect);

            ctx.save();
            if (isLead || speaking) {
              const halo = ctx.createRadialGradient(
                centerX,
                centerY,
                drawW * 0.08,
                centerX,
                centerY,
                drawW * 0.72
              );
              halo.addColorStop(0, spec.glowColor);
              halo.addColorStop(1, 'rgba(0,0,0,0)');
              ctx.fillStyle = halo;
              ctx.beginPath();
              ctx.arc(centerX, centerY, drawW * 0.72, 0, Math.PI * 2);
              ctx.fill();
            }

            const liftFactor = Math.max(0.75, 1 + walkY / 60);
            ctx.fillStyle = 'rgba(2, 6, 18, 0.56)';
            ctx.beginPath();
            ctx.ellipse(
              centerX,
              baseCenterY + drawH * 0.46,
              drawW * 0.28 * liftFactor,
              14 * liftFactor,
              0,
              0,
              Math.PI * 2
            );
            ctx.fill();

            ctx.translate(centerX, centerY);
            ctx.rotate(walkTilt);
            ctx.drawImage(sprite, -drawW / 2, -drawH / 2, drawW, drawH);

            const charTalk = isLead || (speaking && activeLead === -1);
            const mouthAmp = charTalk ? smoothMouth : smoothMouth * 0.28;
            if (mouthAmp > 0.04) {
              const relMx = ((spec.mouthX - (spec.srcX + spec.srcW / 2)) / spec.srcW) * drawW;
              const relMy = ((spec.mouthY - (spec.srcY + spec.srcH / 2)) / spec.srcH) * drawH;
              const mRx = (spec.mouthRx / spec.srcW) * drawW;
              const mRy = (spec.mouthRy / spec.srcH) * drawH;
              const jawDrop = mouthAmp * mRy * 0.32;

              ctx.save();
              ctx.beginPath();
              ctx.ellipse(
                relMx,
                relMy + jawDrop * 0.35,
                mRx * (1 + mouthAmp * 0.06),
                mRy * (1 + mouthAmp * 0.26),
                0,
                0,
                Math.PI * 2
              );
              ctx.clip();

              ctx.fillStyle = `rgba(12, 4, 8, ${(0.55 * mouthAmp).toFixed(2)})`;
              ctx.beginPath();
              ctx.ellipse(
                relMx,
                relMy + mRy * 0.06,
                mRx * 0.68,
                mRy * (0.18 + mouthAmp * 0.34),
                0,
                0,
                Math.PI * 2
              );
              ctx.fill();

              const lowerSrcX = (spec.mouthX - spec.mouthRx * 1.1) * iw;
              const lowerSrcY = (spec.mouthY + spec.mouthRy * 0.02) * ih;
              const lowerSrcW = spec.mouthRx * 2.2 * iw;
              const lowerSrcH = spec.mouthRy * 1.15 * ih;

              ctx.drawImage(
                sourceImg,
                lowerSrcX,
                lowerSrcY,
                lowerSrcW,
                lowerSrcH,
                relMx - mRx * 1.1 * (1 + mouthAmp * 0.04),
                relMy + jawDrop * 0.85,
                mRx * 2.2 * (1 + mouthAmp * 0.04),
                mRy * 1.15
              );
              ctx.restore();
            }

            ctx.restore();
          }
        }

        const edgeGrad = ctx.createRadialGradient(W / 2, H / 2, W * 0.36, W / 2, H / 2, W * 0.68);
        edgeGrad.addColorStop(0, 'rgba(0,0,0,0)');
        edgeGrad.addColorStop(1, 'rgba(4,8,18,0.48)');
        ctx.fillStyle = edgeGrad;
        ctx.fillRect(0, 0, W, H);
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => window.cancelAnimationFrame(rafId);
  }, [imgReady, audioLevelRef]);

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-slate-200/80 bg-[#0B1220] dark:border-slate-700">
      {imgError ? (
        <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-slate-900 to-sky-950 p-6 text-center">
          <Users className="h-12 w-12 text-sky-400" aria-hidden="true" />
          <p className="text-sm font-bold text-slate-100">
            Team Skoolz: Klinge, Joint, Feuerzeug, Bong &amp; Ratte
          </p>
        </div>
      ) : (
        <canvas
          ref={canvasRef}
          width={1280}
          height={720}
          aria-label="Animierte Skoolz-Charaktere"
          className="h-full w-full object-cover"
        />
      )}
    </div>
  );
};
