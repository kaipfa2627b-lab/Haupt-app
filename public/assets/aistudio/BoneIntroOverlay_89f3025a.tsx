import React, { useEffect, useRef, useState } from 'react';
import { loadIntroVideoUrl } from '../utils/videoStore';

interface BoneIntroOverlayProps {
  onContinue: () => void;
}

const DURATION_MS = 8500;

export const BoneIntroOverlay: React.FC<BoneIntroOverlayProps> = ({ onContinue }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [customVideoUrl, setCustomVideoUrl] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const elapsedRef = useRef(0);

  useEffect(() => {
    let active = true;
    let loadedUrl: string | null = null;
    loadIntroVideoUrl().then((url) => {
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

  // Animated 3-shot scene renderer on Canvas using /intro_bone31.png
  useEffect(() => {
    if (customVideoUrl) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.src = '/intro_bone31.png';

    let rafId = 0;
    let lastTs = performance.now();

    const particles = Array.from({ length: 42 }, (_, i) => ({
      x: (i * 73) % 100,
      y: (i * 41) % 100,
      r: 1.5 + (i % 4),
      speedY: 0.012 + (i % 5) * 0.004,
      speedX: ((i % 3) - 1) * 0.006,
      alpha: 0.35 + (i % 4) * 0.15,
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
      const w = (canvas.width = canvas.clientWidth || 1280);
      const h = (canvas.height = canvas.clientHeight || 720);

      ctx.fillStyle = '#080B0A';
      ctx.fillRect(0, 0, w, h);

      if (img.complete && img.naturalWidth > 0) {
        const iw = img.naturalWidth;
        const ih = img.naturalHeight;

        // 3-act camera choreography across the 3 horizontal comic panels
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

        // Dynamic Scene Lighting FX
        const pulse = Math.sin(now * 0.014);
        if (t < 0.34) {
          // Police siren blue flash on left + red pulse
          const blueGrad = ctx.createRadialGradient(w * 0.18, h * 0.35, 10, w * 0.18, h * 0.35, w * 0.35);
          blueGrad.addColorStop(0, `rgba(60, 160, 255, ${0.22 + Math.max(0, pulse) * 0.24})`);
          blueGrad.addColorStop(1, 'rgba(60, 160, 255, 0)');
          ctx.fillStyle = blueGrad;
          ctx.fillRect(0, 0, w, h);

          // Helicopter searchlight sweep
          const beamX = w * (0.65 + Math.sin(now * 0.003) * 0.18);
          const beam = ctx.createRadialGradient(beamX, h * 0.2, 5, beamX, h * 0.55, w * 0.28);
          beam.addColorStop(0, 'rgba(210, 255, 160, 0.16)');
          beam.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = beam;
          ctx.fillRect(0, 0, w, h);
        } else if (t < 0.68) {
          // Neon lime spray glow
          const sprayGlow = ctx.createRadialGradient(w * 0.48, h * 0.52, 10, w * 0.48, h * 0.52, w * 0.4);
          sprayGlow.addColorStop(0, `rgba(183, 255, 53, ${0.14 + Math.abs(pulse) * 0.12})`);
          sprayGlow.addColorStop(1, 'rgba(183, 255, 53, 0)');
          ctx.fillStyle = sprayGlow;
          ctx.fillRect(0, 0, w, h);
        }
      }

      // Drifting Neon Green Spray / Ember Particles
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

      // Cinematic bottom vignette
      const vig = ctx.createLinearGradient(0, h * 0.52, 0, h);
      vig.addColorStop(0, 'rgba(8, 11, 10, 0)');
      vig.addColorStop(0.65, 'rgba(8, 11, 10, 0.86)');
      vig.addColorStop(1, 'rgba(8, 11, 10, 0.98)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, h * 0.52, w, h * 0.48);

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [customVideoUrl, onContinue]);

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-[#070A0D]">
      {/* Full-Bleed App Opener Scene */}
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

      {/* Subtle Corner Title + Discreet Skip Action */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-black/75 via-black/25 to-transparent px-7 pb-6 pt-20">
        <div>
          <h1 className="text-lg font-bold tracking-tight text-white">SchulOrdner OS</h1>
          <p className="text-xs text-white/65">Lernen, planen und fokussiert arbeiten</p>
        </div>

        <button
          type="button"
          onClick={onContinue}
          className="pointer-events-auto rounded-full border border-white/20 bg-white/12 px-4 py-2 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-white/22"
        >
          Überspringen →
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
