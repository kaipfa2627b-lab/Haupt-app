import React, { useRef } from 'react';
import { Maximize2, Minimize2, Minus, X } from 'lucide-react';
import type { OpenWindow } from '../types/os';

interface OsWindowFrameProps {
  win: OpenWindow;
  isFocused: boolean;
  onFocus: () => void;
  onClose: () => void;
  onMinimize: () => void;
  onToggleMaximize: () => void;
  onMove: (x: number, y: number) => void;
  children: React.ReactNode;
}

export const OsWindowFrame: React.FC<OsWindowFrameProps> = ({
  win,
  isFocused,
  onFocus,
  onClose,
  onMinimize,
  onToggleMaximize,
  onMove,
  children,
}) => {
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(
    null
  );

  if (win.minimized) return null;

  const handlePointerDown = (e: React.PointerEvent) => {
    onFocus();
    if (win.maximized) return;
    if ((e.target as HTMLElement).closest('button')) return;
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: win.x,
      origY: win.y,
    };
    const handleMove = (ev: PointerEvent) => {
      if (!dragRef.current) return;
      const dx = ev.clientX - dragRef.current.startX;
      const dy = ev.clientY - dragRef.current.startY;
      onMove(Math.max(0, dragRef.current.origX + dx), Math.max(0, dragRef.current.origY + dy));
    };
    const handleUp = () => {
      dragRef.current = null;
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
  };

  return (
    <div
      onMouseDown={onFocus}
      style={
        win.maximized
          ? { zIndex: win.zIndex, left: 10, top: 10, right: 10, bottom: 10 }
          : {
              zIndex: win.zIndex,
              left: win.x,
              top: win.y,
              width: win.w,
              height: win.h,
            }
      }
      className={`absolute flex flex-col overflow-hidden rounded-2xl border bg-white shadow-2xl transition-shadow ${
        isFocused ? 'border-[#176FA8] ring-2 ring-[#176FA8]/15' : 'border-[#DCE7F1]'
      }`}
    >
      {/* Window Titlebar */}
      <div
        onPointerDown={handlePointerDown}
        className="flex cursor-grab select-none items-center justify-between border-b border-[#DCE7F1] bg-[#EFF6FF] px-4 py-2.5 active:cursor-grabbing"
      >
        <div className="flex items-center gap-2.5">
          <span
            className="flex h-6 w-6 items-center justify-center rounded-lg text-xs font-bold"
            style={{ backgroundColor: `${win.color}20`, color: win.color }}
          >
            {win.symbol}
          </span>
          <span className="text-xs font-bold text-[#14263A]">{win.title}</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onMinimize}
            className="rounded-lg p-1.5 text-[#71849A] hover:bg-white hover:text-[#14263A]"
            title="Minimieren"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onToggleMaximize}
            className="rounded-lg p-1.5 text-[#71849A] hover:bg-white hover:text-[#14263A]"
            title={win.maximized ? 'Verkleinern' : 'Maximieren'}
          >
            {win.maximized ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#71849A] hover:bg-[#FEE2E2] hover:text-[#DC2626]"
            title="Schließen"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Window Content */}
      <div className="min-h-0 flex-1 overflow-y-auto bg-[#F3F7FC] text-[#14263A]">{children}</div>
    </div>
  );
};
