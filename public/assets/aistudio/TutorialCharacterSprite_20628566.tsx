import React, { useEffect, useState } from 'react';

export type TutorialHostId = 'blade' | 'joint' | 'lighter' | 'bong';

interface SpriteRegion {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  excludeMask?: (relX: number, relY: number) => boolean;
}

const SHEET_PATH = '/assets/aistudio/Screenshot_20260915_014951_Pinterest_45b0f552.jpg';

const REGIONS: Record<TutorialHostId, SpriteRegion> = {
  blade: {
    sx: 385,
    sy: 20,
    sw: 660,
    sh: 705,
  },
  joint: {
    sx: 130,
    sy: 675,
    sw: 1205,
    sh: 295,
  },
  lighter: {
    sx: 130,
    sy: 948,
    sw: 1135,
    sh: 530,
    excludeMask: (rx, ry) => rx < 0.62 && ry > 0.77,
  },
  bong: {
    sx: 100,
    sy: 1412,
    sw: 1308,
    sh: 560,
    excludeMask: (rx, ry) => (rx > 0.57 && ry < 0.27) || (rx > 0.84 && ry > 0.71),
  },
};

const spriteCache = new Map<TutorialHostId, string>();
let sheetPromise: Promise<HTMLImageElement> | null = null;

function loadSpriteSheet(): Promise<HTMLImageElement> {
  if (!sheetPromise) {
    sheetPromise = new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = SHEET_PATH;
    });
  }
  return sheetPromise;
}

function extractTransparentSprite(img: HTMLImageElement, hostId: TutorialHostId): string {
  const cached = spriteCache.get(hostId);
  if (cached) return cached;

  const region = REGIONS[hostId];
  const maxDim = 300;
  const scale = Math.min(1, maxDim / Math.max(region.sw, region.sh));
  const w = Math.max(40, Math.round(region.sw * scale));
  const h = Math.max(40, Math.round(region.sh * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return SHEET_PATH;

  ctx.drawImage(img, region.sx, region.sy, region.sw, region.sh, 0, 0, w, h);
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  // Mask out adjacent-character corners before flood-fill
  if (region.excludeMask) {
    for (let y = 0; y < h; y++) {
      const ry = y / h;
      for (let x = 0; x < w; x++) {
        if (region.excludeMask(x / w, ry)) {
          data[(y * w + x) * 4 + 3] = 0;
        }
      }
    }
  }

  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const isBgColor = (idx: number) => {
    const a = data[idx + 3];
    if (a === 0) return true;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    return r >= 224 && g >= 214 && b >= 220;
  };

  const enqueue = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const pos = y * w + x;
    if (visited[pos]) return;
    const idx = pos * 4;
    if (isBgColor(idx)) {
      visited[pos] = 1;
      queue[tail++] = pos;
    }
  };

  // Seed flood-fill from all outer edges + masked transparency boundaries
  for (let x = 0; x < w; x++) {
    enqueue(x, 0);
    enqueue(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    enqueue(0, y);
    enqueue(w - 1, y);
  }
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      if (data[(y * w + x) * 4 + 3] === 0) {
        enqueue(x + 1, y);
        enqueue(x - 1, y);
        enqueue(x, y + 1);
        enqueue(x, y - 1);
      }
    }
  }

  while (head < tail) {
    const pos = queue[head++];
    data[pos * 4 + 3] = 0;
    const x = pos % w;
    const y = (pos - x) / w;
    enqueue(x + 1, y);
    enqueue(x - 1, y);
    enqueue(x, y + 1);
    enqueue(x, y - 1);
  }

  // Tightly crop transparent padding so the character fills the 3D stage cleanly
  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 20) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);

  if (maxX <= minX || maxY <= minY) {
    const fallbackUrl = canvas.toDataURL('image/png');
    spriteCache.set(hostId, fallbackUrl);
    return fallbackUrl;
  }

  const pad = 4;
  const cx = Math.max(0, minX - pad);
  const cy = Math.max(0, minY - pad);
  const cw = Math.min(w - cx, maxX - minX + 1 + pad * 2);
  const ch = Math.min(h - cy, maxY - minY + 1 + pad * 2);

  const outCanvas = document.createElement('canvas');
  outCanvas.width = cw;
  outCanvas.height = ch;
  const outCtx = outCanvas.getContext('2d');
  if (outCtx) {
    outCtx.drawImage(canvas, cx, cy, cw, ch, 0, 0, cw, ch);
  }
  const url = outCanvas.toDataURL('image/png');
  spriteCache.set(hostId, url);
  return url;
}

interface TutorialCharacterSpriteProps {
  hostId: TutorialHostId;
  active?: boolean;
  bounceKey?: number;
  sizeClass?: string;
}

export const TutorialCharacterSprite: React.FC<TutorialCharacterSpriteProps> = ({
  hostId,
  active = true,
  bounceKey = 0,
  sizeClass = 'h-24 w-24',
}) => {
  const [src, setSrc] = useState<string | null>(() => spriteCache.get(hostId) ?? null);
  const [popping, setPopping] = useState(false);

  useEffect(() => {
    let mounted = true;
    const cached = spriteCache.get(hostId);
    if (cached) {
      setSrc(cached);
      return;
    }
    loadSpriteSheet()
      .then((img) => {
        if (!mounted) return;
        setSrc(extractTransparentSprite(img, hostId));
      })
      .catch(() => {
        // Ignore image decode failure
      });
    return () => {
      mounted = false;
    };
  }, [hostId]);

  useEffect(() => {
    if (bounceKey === 0) return;
    setPopping(true);
    const t = window.setTimeout(() => setPopping(false), 450);
    return () => window.clearTimeout(t);
  }, [bounceKey]);

  return (
    <div
      className={`relative flex items-center justify-center select-none ${sizeClass}`}
      style={{ transformStyle: 'preserve-3d' }}
    >
      {/* Interactive Character Particle FX */}
      {active && hostId === 'joint' && (
        <div className="pointer-events-none absolute -top-2 right-2 flex gap-1">
          <span className="h-2.5 w-2.5 animate-ping rounded-full bg-white/75" />
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#BAE6FD]" />
        </div>
      )}
      {active && hostId === 'lighter' && (
        <div className="pointer-events-none absolute top-1 right-2 h-4 w-3 animate-pulse rounded-full bg-gradient-to-t from-[#F97316] via-[#FACC15] to-white blur-[2px]" />
      )}
      {active && hostId === 'bong' && (
        <div className="pointer-events-none absolute top-2 left-3 flex flex-col gap-1">
          <span className="h-2 w-2 animate-bounce rounded-full bg-[#38BDF8]/80" />
          <span className="h-1.5 w-1.5 animate-ping rounded-full bg-[#BAE6FD]" />
        </div>
      )}
      {active && hostId === 'blade' && (
        <div className="pointer-events-none absolute inset-1 animate-pulse rounded-full bg-gradient-to-tr from-transparent via-white/25 to-transparent" />
      )}

      {src ? (
        <img
          src={src}
          alt={hostId}
          draggable={false}
          className={`max-h-full max-w-full object-contain drop-shadow-[0_12px_18px_rgba(15,30,46,0.34)] transition-transform duration-300 ${
            popping ? 'scale-125 -rotate-6' : active ? 'tutorial-prism-float' : 'opacity-80'
          }`}
        />
      ) : (
        <div className="h-12 w-12 animate-pulse rounded-full bg-[#EDF5FC]" />
      )}
    </div>
  );
};
