import React, { useEffect, useRef, useState } from 'react';
import emptySchoolSetUrl from '../assets/images/hauptschule_empty_set_1796393037527.jpg';

interface HauptschuleEntranceOverlayProps {
  userName: string;
  onContinue: () => void;
}

const DURATION_MS = 10200;

interface StepWaypoint {
  x: number;
  y: number;
  scale: number;
}

// Calibrated 6 concrete steps + doorway inside hauptschule_empty_set_1796393037527.jpg
const STEP_POINTS: StepWaypoint[] = [
  { x: 0.45, y: 0.94, scale: 1.18 }, // Vorgrund / Ansatz
  { x: 0.468, y: 0.895, scale: 1.1 }, // Stufe 1
  { x: 0.486, y: 0.842, scale: 1.03 }, // Stufe 2
  { x: 0.504, y: 0.788, scale: 0.96 }, // Stufe 3
  { x: 0.522, y: 0.735, scale: 0.89 }, // Stufe 4
  { x: 0.54, y: 0.684, scale: 0.82 }, // Stufe 5
  { x: 0.558, y: 0.635, scale: 0.76 }, // Stufe 6 (Podest vor der Tür)
];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
}

function drawComicBubble(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  label: string,
  fill: string,
  textColor: string,
  scale: number,
  alpha = 1
) {
  if (alpha <= 0.02) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const spikes = 10;
  const rx = 56;
  const ry = 30;
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const angle = (i * Math.PI) / spikes;
    const factor = i % 2 === 0 ? 1.18 : 0.84;
    const px = Math.cos(angle) * rx * factor;
    const py = Math.sin(angle) * ry * factor;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#080B0A';
  ctx.stroke();

  ctx.font = '900 22px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#080B0A';
  ctx.strokeText(label, 0, 1);
  ctx.fillStyle = textColor;
  ctx.fillText(label, 0, 1);
  ctx.restore();
}

function drawWeedBaggie(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  rotation: number,
  glowAlpha: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);

  if (glowAlpha > 0) {
    const glow = ctx.createRadialGradient(0, 0, size * 0.15, 0, 0, size * 1.45);
    glow.addColorStop(0, `rgba(183, 255, 53, ${0.55 * glowAlpha})`);
    glow.addColorStop(1, 'rgba(183, 255, 53, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, size * 1.45, 0, Math.PI * 2);
    ctx.fill();
  }

  const w = size * 0.86;
  const h = size;

  // Plastic pouch body
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, 4);
  ctx.fillStyle = 'rgba(225, 245, 232, 0.86)';
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = '#080B0A';
  ctx.stroke();

  // Red ziplock grip seal near top
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(-w / 2 + 2, -h / 2 + h * 0.14, w - 4, 3.2);

  // Comic herb buds inside baggie
  ctx.fillStyle = '#15803D';
  ctx.beginPath();
  ctx.arc(-w * 0.13, h * 0.12, size * 0.16, 0, Math.PI * 2);
  ctx.arc(w * 0.12, h * 0.16, size * 0.15, 0, Math.PI * 2);
  ctx.arc(0, h * 0.04, size * 0.17, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#4ADE80';
  ctx.beginPath();
  ctx.arc(-w * 0.05, h * 0.08, size * 0.09, 0, Math.PI * 2);
  ctx.arc(w * 0.11, h * 0.13, size * 0.07, 0, Math.PI * 2);
  ctx.fill();

  // Plastic highlight streak
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-w * 0.3, -h * 0.15);
  ctx.lineTo(-w * 0.18, h * 0.32);
  ctx.stroke();

  ctx.restore();
}

function drawDoorLeafOverlay(
  ctx: CanvasRenderingContext2D,
  stageW: number,
  stageH: number,
  openFraction: number
) {
  // Right door leaf hinge is on the right pier (~0.628 x, top ~0.355 y, bottom ~0.625 y)
  const hingeX = stageW * 0.628;
  const doorTopY = stageH * 0.352;
  const doorBottomY = stageH * 0.622;
  const closedWidth = stageW * 0.072;

  // Warm school hallway glow spilling through doorway as door opens
  if (openFraction > 0.05) {
    ctx.save();
    const hallGrad = ctx.createLinearGradient(
      stageW * 0.56,
      doorTopY,
      stageW * 0.56,
      stageH * 0.78
    );
    hallGrad.addColorStop(0, `rgba(253, 224, 71, ${0.46 * openFraction})`);
    hallGrad.addColorStop(0.55, `rgba(251, 191, 36, ${0.28 * openFraction})`);
    hallGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = hallGrad;
    ctx.beginPath();
    ctx.moveTo(stageW * 0.556, doorTopY);
    ctx.lineTo(stageW * 0.628, doorTopY);
    ctx.lineTo(stageW * 0.69, stageH * 0.78);
    ctx.lineTo(stageW * 0.48, stageH * 0.78);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Animated swinging door leaf (1 -> completely open out of sight, 0 -> shut)
  const cosAngle = Math.cos(openFraction * 1.38);
  const currentW = Math.max(4, closedWidth * cosAngle);
  const tipDrop = Math.sin(openFraction * 1.38) * 10;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(hingeX, doorTopY);
  ctx.lineTo(hingeX - currentW, doorTopY + tipDrop * 0.4);
  ctx.lineTo(hingeX - currentW, doorBottomY - tipDrop * 0.3);
  ctx.lineTo(hingeX, doorBottomY);
  ctx.closePath();

  ctx.fillStyle = '#534A3B';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#0B0F0D';
  ctx.stroke();

  // Wire-glass window upper panel
  if (currentW > 14) {
    const winMarginX = currentW * 0.22;
    const winW = currentW - winMarginX * 2;
    const winH = (doorBottomY - doorTopY) * 0.34;
    ctx.fillStyle = openFraction > 0.35 ? 'rgba(253, 224, 71, 0.45)' : '#1E293B';
    ctx.fillRect(hingeX - currentW + winMarginX, doorTopY + 14, winW, winH);
    ctx.strokeRect(hingeX - currentW + winMarginX, doorTopY + 14, winW, winH);

    // Door handle bar
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(hingeX - currentW + 4, (doorTopY + doorBottomY) * 0.52, 5, 16);
  }
  ctx.restore();
}

function drawBoneCharacter(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  stridePhase: number,
  armReach: number,
  lookBackAmount: number,
  baggieStillInPocket: boolean,
  alpha = 1
) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Subtle neon lime comic rim halo behind BONE_31
  const aura = ctx.createRadialGradient(0, -68, 8, 0, -68, 88);
  aura.addColorStop(0, 'rgba(183, 255, 53, 0.34)');
  aura.addColorStop(1, 'rgba(183, 255, 53, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, -68, 88, 0, Math.PI * 2);
  ctx.fill();

  // Ground contact shadow on step
  ctx.fillStyle = 'rgba(8, 11, 10, 0.55)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 24, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  const swing = Math.sin(stridePhase);
  const leftLift = Math.max(0, swing) * 14;
  const rightLift = Math.max(0, -swing) * 14;
  const bodyBob = Math.abs(Math.sin(stridePhase)) * 4;

  // Left Leg + Boot
  ctx.save();
  ctx.translate(-9, -46 - bodyBob);
  ctx.fillStyle = '#1E242B';
  ctx.strokeStyle = '#080B0A';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.roundRect(-8, 0, 15, 36 - leftLift * 0.5, 5);
  ctx.fill();
  ctx.stroke();
  // Sneaker/Boot
  ctx.fillStyle = '#0E1216';
  ctx.beginPath();
  ctx.roundRect(-10, 32 - leftLift, 19, 13, 4);
  ctx.fill();
  ctx.stroke();
  // White sole edge
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(-9, 41 - leftLift, 17, 3);
  ctx.restore();

  // Right Leg + Boot
  ctx.save();
  ctx.translate(10, -46 - bodyBob);
  ctx.fillStyle = '#191E24';
  ctx.strokeStyle = '#080B0A';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.roundRect(-7, 0, 15, 36 - rightLift * 0.5, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#0E1216';
  ctx.beginPath();
  ctx.roundRect(-8, 32 - rightLift, 19, 13, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(-7, 41 - rightLift, 17, 3);
  ctx.restore();

  // Back Jeans Hip + Pocket (clearly visible!)
  ctx.save();
  ctx.translate(0, -56 - bodyBob);
  ctx.fillStyle = '#242B33';
  ctx.strokeStyle = '#080B0A';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.roundRect(-18, -4, 36, 20, 6);
  ctx.fill();
  ctx.stroke();

  // Right back pocket
  ctx.fillStyle = '#1B2027';
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(3, 1, 11, 11, 2);
  ctx.fill();
  ctx.stroke();

  if (baggieStillInPocket) {
    // Tiny corner of baggie peeking out of back pocket before it falls!
    ctx.fillStyle = '#B7FF35';
    ctx.strokeStyle = '#080B0A';
    ctx.lineWidth = 1.4;
    ctx.fillRect(5, -3, 7, 6);
    ctx.strokeRect(5, -3, 7, 6);
  }
  ctx.restore();

  // Left Arm
  ctx.save();
  ctx.translate(-19, -95 - bodyBob);
  ctx.rotate(-swing * 0.28);
  ctx.fillStyle = '#14171A';
  ctx.strokeStyle = '#080B0A';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-6, 0, 12, 34, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#F2C6A0';
  ctx.beginPath();
  ctx.arc(0, 36, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Right Arm (reaches forward to open door handle!)
  ctx.save();
  ctx.translate(19, -95 - bodyBob);
  ctx.rotate(swing * 0.28 - armReach * 1.05);
  ctx.fillStyle = '#14171A';
  ctx.strokeStyle = '#080B0A';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-6, 0, 12, 34, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#F2C6A0';
  ctx.beginPath();
  ctx.arc(0, 36, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Black Hoodie Torso + Neon Rim Highlight
  ctx.save();
  ctx.translate(0, -100 - bodyBob);
  ctx.fillStyle = '#15191D';
  ctx.strokeStyle = '#080B0A';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.roundRect(-21, 0, 42, 46, 10);
  ctx.fill();
  ctx.stroke();

  // Cel highlight along left hoodie edge
  ctx.strokeStyle = '#B7FF35';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-18, 8);
  ctx.lineTo(-18, 38);
  ctx.stroke();

  // Dropped hood on back
  ctx.fillStyle = '#1F252B';
  ctx.strokeStyle = '#080B0A';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(0, 4, 15, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Head + Black Cap ("BONE_31") + Face Mask (turns around when baggie falls!)
  ctx.save();
  ctx.translate(0, -118 - bodyBob);

  // Neck/Face skin when looking back
  ctx.fillStyle = '#E8B890';
  ctx.strokeStyle = '#080B0A';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(0, 0, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (lookBackAmount > 0.2) {
    // Turned head: shows wide surprised comic eyes & black face mask!
    ctx.fillStyle = '#0F1317';
    ctx.beginPath();
    ctx.roundRect(-14, 1, 28, 15, 7);
    ctx.fill();
    ctx.stroke();

    // Wide comic eyes looking down-left toward fallen baggie
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(-6, -4, 4.4, 5.2, 0, 0, Math.PI * 2);
    ctx.ellipse(5, -4, 4.4, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = '#080B0A';
    ctx.beginPath();
    ctx.arc(-7, -2.5, 2.1, 0, Math.PI * 2);
    ctx.arc(4, -2.5, 2.1, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Back/3-quarter hair & mask wrap
    ctx.fillStyle = '#2A1D15';
    ctx.beginPath();
    ctx.arc(0, 2, 15, 0.1, Math.PI - 0.1);
    ctx.fill();
  }

  // Iconic BONE_31 Black Snapback Cap
  ctx.fillStyle = '#111519';
  ctx.strokeStyle = '#080B0A';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, -6, 17, Math.PI, 0);
  ctx.lineTo(18, -4);
  ctx.lineTo(-18, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cap visor
  ctx.fillStyle = '#1A2026';
  ctx.beginPath();
  ctx.ellipse(lookBackAmount > 0.2 ? -6 : 9, -5, 14, 4.5, lookBackAmount > 0.2 ? -0.15 : 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // White graffiti lettering BONE_31 on cap
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 7.5px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BONE_31', 0, -9);

  ctx.restore();
  ctx.restore();
}

export const HauptschuleEntranceOverlay: React.FC<HauptschuleEntranceOverlayProps> = ({
  userName,
  onContinue,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [progress, setProgress] = useState(0);
  const [subTitle, setSubTitle] = useState('BONE_31 läuft die 6 Treppenstufen hoch …');
  const elapsedRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bgImg = new Image();
    bgImg.src = emptySchoolSetUrl;

    let rafId = 0;
    let lastTs = performance.now();

    const particles = Array.from({ length: 34 }, (_, i) => ({
      x: (i * 67) % 100,
      y: (i * 43) % 100,
      r: 1.4 + (i % 3),
      speedY: 0.012 + (i % 4) * 0.005,
      alpha: 0.26 + (i % 4) * 0.14,
    }));

    const render = (now: number) => {
      const dt = Math.max(0, Math.min(50, now - lastTs));
      lastTs = now;

      elapsedRef.current = Math.max(0, elapsedRef.current + dt);
      const pct = Math.max(0, Math.min(1, elapsedRef.current / DURATION_MS));
      setProgress(pct);
      if (pct >= 1) {
        onContinue();
        return;
      }

      const t = pct;
      const cw = (canvas.width = canvas.clientWidth || 1280);
      const ch = (canvas.height = canvas.clientHeight || 720);

      ctx.fillStyle = '#080B0A';
      ctx.fillRect(0, 0, cw, ch);

      // Fit full 16:9 image cleanly inside canvas so "HAUPTSCHULE" and all 6 stairs are NEVER cropped off
      const imgAspect = 16 / 9;
      const viewAspect = cw / ch;
      let baseW = cw;
      let baseH = ch;
      if (viewAspect > imgAspect) {
        baseH = ch;
        baseW = baseH * imgAspect;
      } else {
        baseW = cw;
        baseH = baseW / imgAspect;
      }

      // Gentle film zoom focused cleanly toward doorway/steps while preserving HAUPTSCHULE sign
      let zoom = 1.0;
      let camShiftX = 0;
      let camShiftY = 0;
      if (t >= 0.45 && t < 0.72) {
        const p = (t - 0.45) / 0.27;
        zoom = 1 + easeOutCubic(p) * 0.1;
        camShiftX = -0.04 * easeOutCubic(p);
        camShiftY = -0.02 * easeOutCubic(p);
      } else if (t >= 0.72) {
        const p = (t - 0.72) / 0.28;
        zoom = 1.1 + easeOutCubic(p) * 0.08;
        camShiftX = -0.04 - 0.02 * easeOutCubic(p);
        camShiftY = -0.02 - 0.04 * easeOutCubic(p);
      }

      const drawW = baseW * zoom;
      const drawH = baseH * zoom;
      const originX = (cw - drawW) * 0.5 + camShiftX * drawW;
      const originY = (ch - drawH) * 0.5 + camShiftY * drawH;

      ctx.save();
      // Clip to 16:9 cinema frame
      const frameX = (cw - baseW) * 0.5;
      const frameY = (ch - baseH) * 0.5;
      ctx.beginPath();
      ctx.rect(frameX, frameY, baseW, baseH);
      ctx.clip();

      if (bgImg.complete && bgImg.naturalWidth > 0) {
        ctx.drawImage(bgImg, originX, originY, drawW, drawH);
      }

      // Compute timeline phases
      // 0.00 -> 0.50: Climbing 6 stairs step by step
      // 0.50 -> 0.66: Reaching & swinging open HAUPTSCHULE door ("KLACK!")
      // 0.66 -> 1.00: Stepping inside -> Weed baggie pops out of back pocket & bounces onto stair!
      let charNormX = STEP_POINTS[0].x;
      let charNormY = STEP_POINTS[0].y;
      let charScale = STEP_POINTS[0].scale * (drawW / 1280);
      let stridePhase = 0;
      let armReach = 0;
      let lookBack = 0;
      let charAlpha = 1;
      let doorOpen = 0.04;
      let baggieInPocket = true;

      if (t < 0.5) {
        const walkT = Math.max(0, t) / 0.5; // 0..1 across 6 steps
        const exactIdx = walkT * 6;
        const stepIdx = Math.max(0, Math.min(STEP_POINTS.length - 2, Math.floor(exactIdx)));
        const stepFrac = easeOutCubic(exactIdx - stepIdx);
        const pA = STEP_POINTS[stepIdx];
        const pB = STEP_POINTS[stepIdx + 1];
        charNormX = lerp(pA.x, pB.x, stepFrac);
        charNormY = lerp(pA.y, pB.y, stepFrac) - Math.sin(stepFrac * Math.PI) * 0.022;
        charScale = lerp(pA.scale, pB.scale, stepFrac) * (drawW / 1280);
        stridePhase = exactIdx * Math.PI;

        setSubTitle('BONE_31 läuft die 6 Stufen zur Hauptschule hoch …');
      } else if (t < 0.66) {
        const doorT = (t - 0.5) / 0.16;
        charNormX = lerp(STEP_POINTS[6].x, 0.576, easeOutCubic(doorT));
        charNormY = lerp(STEP_POINTS[6].y, 0.625, easeOutCubic(doorT));
        charScale = lerp(STEP_POINTS[6].scale, 0.74, doorT) * (drawW / 1280);
        armReach = Math.sin(Math.min(1, doorT * 1.4) * Math.PI);
        doorOpen = doorT < 0.2 ? 0.04 : lerp(0.04, 1.0, easeOutCubic((doorT - 0.2) / 0.8));

        setSubTitle('KLACK! Die Eingangstür schwingt auf …');
      } else {
        const dropT = (t - 0.66) / 0.34;
        doorOpen = 1.0;
        const enterProgress = Math.min(1, dropT / 0.35);
        charNormX = lerp(0.576, 0.592, easeOutCubic(enterProgress));
        charNormY = lerp(0.625, 0.606, easeOutCubic(enterProgress));
        charScale = lerp(0.74, 0.69, enterProgress) * (drawW / 1280);
        charAlpha = 1;
        baggieInPocket = dropT < 0.12;
        lookBack = dropT > 0.32 ? easeOutCubic((dropT - 0.32) / 0.22) : 0;

        setSubTitle('Beim Reingehen fällt das Weed-Baggi auf die Treppe!');
      }

      ctx.restore();

      // Let's render the interactive doorway, character, and baggie cleanly in the stage coordinate space!
      ctx.save();
      ctx.beginPath();
      ctx.rect(frameX, frameY, baseW, baseH);
      ctx.clip();
      ctx.translate(originX, originY);

      drawDoorLeafOverlay(ctx, drawW, drawH, doorOpen);

      drawBoneCharacter(
        ctx,
        charNormX * drawW,
        charNormY * drawH,
        charScale,
        stridePhase,
        armReach,
        lookBack,
        baggieInPocket,
        charAlpha
      );

      // Draw KLACK! bubble when door opens
      if (t >= 0.54 && t < 0.72) {
        const bT = (t - 0.54) / 0.18;
        const pop = bT < 0.25 ? easeOutCubic(bT / 0.25) * 1.08 : bT > 0.8 ? 1 - (bT - 0.8) * 5 : 1;
        drawComicBubble(
          ctx,
          drawW * 0.68,
          drawH * 0.42,
          'KLACK!',
          '#FDE047',
          '#FFFFFF',
          (drawW / 1280) * Math.max(0.1, pop),
          bT > 0.8 ? 1 - (bT - 0.8) * 5 : 1
        );
      }

      // Animate Weed Baggie falling from back pocket onto concrete stairs (t >= 0.70)
      if (t >= 0.7) {
        const fallT = Math.min(1, (t - 0.7) / 0.16);
        const startX = charNormX * drawW + 6 * charScale;
        const startY = charNormY * drawH - 54 * charScale;
        const landX = drawW * 0.495;
        const landY = drawH * 0.765;

        // Parabolic arc + bounce on concrete step 3/4
        let bx = lerp(startX, landX, easeOutCubic(fallT));
        let by =
          lerp(startY, landY, fallT * fallT) - Math.sin(fallT * Math.PI) * drawH * 0.08;
        let rot = fallT * 5.2;

        if (t >= 0.86) {
          const bounceT = Math.min(1, (t - 0.86) / 0.1);
          bx = landX - bounceT * drawW * 0.014;
          by = landY - Math.abs(Math.sin(bounceT * Math.PI)) * drawH * 0.032;
          rot = 5.2 + bounceT * 0.6;
        }

        drawWeedBaggie(
          ctx,
          bx,
          by,
          Math.max(30, 42 * (drawW / 1280)),
          rot,
          t >= 0.84 ? 1 : 0.7
        );

        // Surprised "?!" comic bubble above BONE_31
        if (t >= 0.79) {
          const qT = Math.min(1, (t - 0.79) / 0.08);
          drawComicBubble(
            ctx,
            charNormX * drawW - 38 * charScale,
            charNormY * drawH - 138 * charScale,
            '?!',
            '#B7FF35',
            '#FFFFFF',
            (drawW / 1280) * easeOutCubic(qT) * 0.95,
            1
          );
        }
      }

      // Subtle floating neon spray particles
      particles.forEach((pt) => {
        pt.y -= pt.speedY * (dt * 0.06);
        if (pt.y < -2) pt.y = 102;
        ctx.beginPath();
        ctx.arc((pt.x / 100) * drawW, (pt.y / 100) * drawH, pt.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(183, 255, 53, ${pt.alpha})`;
        ctx.fill();
      });

      ctx.restore();

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [onContinue]);

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-[#070A0D] text-white">
      {/* Full-Screen 16:9 Animated Comic Film Stage */}
      <canvas ref={canvasRef} className="h-full w-full" />

      {/* Subtle Bottom Gradient Overlay with Narrative + Discreet Skip Pill */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-black/80 via-black/30 to-transparent px-7 pb-6 pt-16">
        <div className="min-w-0">
          <div className="truncate text-sm font-bold text-white">{subTitle}</div>
          <div className="text-xs text-white/60">Persönlicher Space · {userName}</div>
        </div>

        <button
          type="button"
          onClick={onContinue}
          className="pointer-events-auto shrink-0 rounded-full border border-white/20 bg-white/12 px-4 py-2 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-white/22"
        >
          Weiter →
        </button>
      </div>

      {/* Ultra-slim Edge Progress Accent */}
      <div className="fixed inset-x-0 bottom-0 h-[2px] bg-white/10">
        <div
          className="h-full bg-[#38BDF8] transition-all duration-100"
          style={{ width: `${Math.round(progress * 100)}%` }}
        />
      </div>
    </div>
  );
};
