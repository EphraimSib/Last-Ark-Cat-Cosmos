import React, { useRef, useState } from 'react';
import { Radio } from 'lucide-react';
import { InteractPrompt } from '../types';

interface TouchControlsProps {
  mode: 'TITLE' | 'SHIP' | 'PLANET';
  prompt: InteractPrompt | null;
  onMove: (x: number, y: number) => void;
  onInteractDown: () => void;
  onInteractUp: () => void;
  onDeployBeacon: () => void;
}

export function TouchControls({
  mode,
  prompt,
  onMove,
  onInteractDown,
  onInteractUp,
  onDeployBeacon,
}: TouchControlsProps) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const activePointerId = useRef<number | null>(null);

  if (mode === 'TITLE') return null;

  const updateFromPointer = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnob({ x: dx, y: dy });
    onMove(dx / maxR, dy / maxR);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    activePointerId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromPointer(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    updateFromPointer(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    activePointerId.current = null;
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-10 flex items-end justify-between px-4 pb-4 safe-bottom safe-left safe-right">
      {/* Virtual Left Joystick (translucent, 320px safe) */}
      <div
        ref={padRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="pointer-events-auto relative flex h-24 w-24 touch-none items-center justify-center rounded-full border border-[#60a5fa]/45 bg-[#08101f]/55 sm:h-28 sm:w-28"
        aria-label="Movement Joystick"
      >
        <div
          className="h-10 w-10 rounded-full border border-[#93c5fd]/75 bg-[#2563eb]/55 transition-transform duration-75"
          style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
        />
      </div>

      {/* Right Context Action Controls */}
      <div className="pointer-events-auto flex flex-col items-end gap-2">
        {mode === 'PLANET' && (
          <button
            onClick={onDeployBeacon}
            className="cursor-pointer flex h-10 items-center gap-1.5 rounded-md border border-[#60a5fa]/65 bg-[#0d1a33]/85 px-3 text-xs font-semibold text-[#93c5fd] active:scale-95 whitespace-nowrap"
          >
            <Radio className="h-3.5 w-3.5" />
            Beacon (B)
          </button>
        )}

        <button
          onPointerDown={(e) => {
            e.preventDefault();
            onInteractDown();
          }}
          onPointerUp={onInteractUp}
          onPointerLeave={onInteractUp}
          onPointerCancel={onInteractUp}
          disabled={!prompt}
          className={`cursor-pointer flex min-w-[104px] flex-col items-center justify-center rounded-xl border-2 px-4 py-3 text-center transition-all active:scale-95 sm:min-w-[118px] ${
            prompt
              ? 'border-[#f5a623] bg-[#f5a623]/90 text-[#08101f] shadow-lg'
              : 'border-[#2f518f]/60 bg-[#0d1a33]/65 text-[#64748b] cursor-default'
          }`}
        >
          <span className="text-xs font-bold leading-tight whitespace-nowrap">
            {prompt ? prompt.label : 'Interact'}
          </span>
          {prompt?.sublabel && (
            <span className="mt-0.5 text-[10px] font-medium opacity-85 whitespace-nowrap">
              {prompt.sublabel}
            </span>
          )}
          {prompt?.hold && (prompt.progress ?? 0) > 0 && (
            <div className="mt-1 h-1 w-16 overflow-hidden rounded bg-[#08101f]/40">
              <div
                className="h-full bg-[#08101f]"
                style={{ width: `${Math.round((prompt.progress ?? 0) * 100)}%` }}
              />
            </div>
          )}
        </button>
      </div>
    </div>
  );
}
