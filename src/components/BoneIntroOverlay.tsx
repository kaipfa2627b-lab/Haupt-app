import React, { useEffect, useRef, useState } from 'react';
import { INTRO_BONE31_COMIC_IMAGE } from '../data/initialData';
import { loadIntroVideoUrl } from '../utils/videoStore';

interface BoneIntroOverlayProps {
  onContinue: () => void;
  onSwitchIntroStyle?: () => void;
}

const DURATION_MS = 8500;

export const BoneIntroOverlay: React.FC<BoneIntroOverlayProps> = ({
  onContinue,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [customVideoUrl, setCustomVideoUrl] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const elapsedRef = useRef(0);
  const finishedRef = useRef(false);
  const lastPctRef = useRef(-1);

  useEffect(() => {
    let active = true;
    let loadedUrl: string | null = null;
    void loadIntroVideoUrl().then((url) => {
      if (active && url) {
        loadedUrl = url;
        setCustomVideoUrl(url);
      }
    });
    return () => {
      active = false;
      if (loadedUrl) URL.revokeObjectURL(loadedUrl);
    };
  }, []);

  useEffect(() => {
    if (customVideoUrl) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.src = INTRO_BONE31_COMIC_IMAGE;

    let rafId = 0;
    let lastTs = performance.now();

    const particles = Array.from({ length: 36 }, (_, i) => ({
      x: (i * 73) % 100,
      y: (i * 41) % 100,
      r: 1.5 + (i % 4),
      speedY: 0.012 + (i % 5) * 0.004,
      speedX: ((i % 3) - 1) * 0.006,
      alpha: 0.3 + (i % 4) * 0.14,
    }));

    const render = (now: number) => {
      if (finishedRef.current) return;
      const dt = Math.max(0, Math.min(50, now - lastTs));
      lastTs = now;

      elapsedRef.current = Math.max(0, elapsedRef.current + dt);
      const pct = Math.max(0, Math.min(1, elapsedRef.current / DURATION_MS));
      const rounded = Math.round(pct * 100);
      if (rounded !== lastPctRef.current) {
        lastPctRef.current = rounded;
        setProgress(pct);
      }
      if (pct >= 1) {
        finishedRef.current = true;
        onContinue();
        return;
      }

      const t = pct;
      const w = (canvas.width = canvas.clientWidth || 1280);
      const h = (canvas.height = canvas.clientHeight || 720);

      ctx.fillStyle = '#0B0C0E';
      ctx.fillRect(0, 0, w, h);

      if (img.complete && img.naturalWidth > 0) {
        const iw = img.naturalWidth;
        const ih = img.naturalHeight;

        let sx = 0;
        let sy = 0;
        let sw = iw;
        let sh = ih;

        if (t < 0.34) {
          const p = t / 0.34;
          sh = ih * 0.44;
          sw = sh * (w / h);
          if (sw > iw) sw = iw;
          sx = (iw - sw) * (0.05 + p * 0.85);
          sy = ih * 0.01;
        } else if (t < 0.68) {
          const p = (t - 0.34) / 0.34;
          sh = ih * 0.36;
          sw = sh * (w / h);
          if (sw > iw) sw = iw;
          sx = (iw - sw) * Math.min(1, p * 1.1);
          sy = ih * 0.35;
        } else {
          const p = (t - 0.68) / 0.32;
          const zoom = 1.18 - p * 0.18;
          sw = iw / zoom;
          sh = ih / zoom;
          sx = (iw - sw) * 0.5;
          sy = (ih - sh) * (0.7 - p * 0.2);
        }

        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);

        const pulse = Math.sin(now * 0.014);
        if (t < 0.34) {
          const beamX = w * (0.65 + Math.sin(now * 0.003) * 0.18);
          const beam = ctx.createRadialGradient(beamX, h * 0.2, 5, beamX, h * 0.55, w * 0.28);
          beam.addColorStop(0, `rgba(183, 255, 53, ${0.14 + Math.max(0, pulse) * 0.12})`);
          beam.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = beam;
          ctx.fillRect(0, 0, w, h);
        } else if (t < 0.68) {
          const sprayGlow = ctx.createRadialGradient(
            w * 0.48,
            h * 0.52,
            10,
            w * 0.48,
            h * 0.52,
            w * 0.4
          );
          sprayGlow.addColorStop(0, `rgba(183, 255, 53, ${0.14 + Math.abs(pulse) * 0.12})`);
          sprayGlow.addColorStop(1, 'rgba(183, 255, 53, 0)');
          ctx.fillStyle = sprayGlow;
          ctx.fillRect(0, 0, w, h);
        }
      }

      particles.forEach((pt) => {
        pt.y -= pt.speedY * (dt * 0.06);
        pt.x += pt.speedX * (dt * 0.06);
        if (pt.y < -2) pt.y = 102;
        if (pt.x < 0) pt.x = 100;
        if (pt.x > 100) pt.x = 0;
        ctx.beginPath();
        ctx.arc((pt.x / 100) * w, (pt.y / 100) * h, pt.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(183, 255, 53, ${pt.alpha})`;
        ctx.fill();
      });

      const vig = ctx.createLinearGradient(0, h * 0.54, 0, h);
      vig.addColorStop(0, 'rgba(11, 12, 14, 0)');
      vig.addColorStop(0.68, 'rgba(11, 12, 14, 0.84)');
      vig.addColorStop(1, 'rgba(11, 12, 14, 0.96)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, h * 0.54, w, h * 0.46);

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [customVideoUrl, onContinue]);

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-[#0B0C0E] text-white">
      {customVideoUrl ? (
        <video
          ref={videoRef}
          src={customVideoUrl}
          autoPlay
          playsInline
          onTimeUpdate={(e) => {
            const v = e.currentTarget;
            if (v.duration) setProgress(v.currentTime / v.duration);
          }}
          onEnded={onContinue}
          className="h-full w-full object-cover"
        />
      ) : (
        <canvas ref={canvasRef} className="h-full w-full" />
      )}

      <div className="fixed bottom-5 right-6 z-10">
        <button
          type="button"
          onClick={onContinue}
          className="rounded-lg bg-[#B7FF35] px-4 py-2 text-xs font-bold text-zinc-950 shadow-lg transition hover:bg-[#c8ff66]"
        >
          Weiter →
        </button>
      </div>

      <div className="fixed inset-x-0 bottom-0 h-[3px] bg-white/15">
        <div
          className="h-full bg-[#B7FF35] transition-all duration-100"
          style={{ width: `${Math.round(progress * 100)}%` }}
        />
      </div>
    </div>
  );
};
