import React, { useRef, useState } from 'react';
import { Crosshair, Eye, Flame, Radio, ShieldAlert, Zap } from 'lucide-react';
import { GameMode, InteractPrompt } from '../types';
import { toStageDelta } from '../viewport';

interface TouchControlsProps {
  mode: GameMode;
  prompt: InteractPrompt | null;
  hideSpaceActions?: boolean;
  viewFirst?: boolean;
  showWarCall?: boolean;
  onMove: (x: number, y: number) => void;
  onInteractDown: () => void;
  onInteractUp: () => void;
  onDeployBeacon: () => void;
  onFireDown: () => void;
  onFireUp: () => void;
  onPlasma: () => void;
  onBoostDown: () => void;
  onBoostUp: () => void;
  onToggleView?: () => void;
  onRequestWarCall?: () => void;
}

export function TouchControls({
  mode,
  prompt,
  hideSpaceActions = false,
  viewFirst = false,
  showWarCall = false,
  onMove,
  onInteractDown,
  onInteractUp,
  onDeployBeacon,
  onFireDown,
  onFireUp,
  onPlasma,
  onBoostDown,
  onBoostUp,
  onToggleView,
  onRequestWarCall,
}: TouchControlsProps) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const activePointerId = useRef<number | null>(null);

  if (mode === 'TITLE' || mode === 'LANDING' || mode === 'TAKEOFF') return null;

  const updateFromPointer = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    const rawDx = clientX - cx;
    const rawDy = clientY - cy;
    let { dx, dy } = toStageDelta(rawDx, rawDy);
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

  const showLandPrompt = Boolean(prompt && !prompt.label.startsWith('Plasma'));

  return (
    <div className="ui-touch pointer-events-none fixed inset-x-0 bottom-0 z-10 flex items-end justify-between gap-2 px-3 pb-3 safe-bottom safe-left safe-right">
      {/* Left side: Virtual Joystick + straight horizontal row in SPACE (Plasma • View • Ally Call) */}
      <div className="flex items-end gap-2">
        <div
          ref={padRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="pointer-events-auto relative flex h-[88px] w-[88px] shrink-0 touch-none items-center justify-center rounded-full border border-[#60a5fa]/45 bg-[#08101f]/55 sm:h-24 sm:w-24"
          aria-label="Movement Joystick"
        >
          <div
            className="h-9 w-9 rounded-full border border-[#93c5fd]/75 bg-[#2563eb]/55 transition-transform duration-75 sm:h-10 sm:w-10"
            style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
          />
        </div>

        {mode === 'SPACE' && !hideSpaceActions && (
          <div className="pointer-events-auto mb-0.5 flex flex-row flex-nowrap items-center gap-1.5">
            <button
              onClick={onPlasma}
              className="cursor-pointer flex h-10 items-center gap-1 rounded-lg border border-[#f5a623]/85 bg-[#f5a623]/22 px-2.5 text-[11px] font-bold text-[#fcd34d] shadow active:scale-95 whitespace-nowrap"
            >
              <Zap className="h-3.5 w-3.5 shrink-0" />
              Plasma
            </button>
            {onToggleView && (
              <button
                onClick={onToggleView}
                className="cursor-pointer flex h-10 items-center gap-1 rounded-lg border border-amber-300/90 bg-[#0b1426]/90 px-2.5 text-[11px] font-bold text-amber-200 shadow active:scale-95 whitespace-nowrap"
              >
                <Eye className="h-3.5 w-3.5 shrink-0" />
                {viewFirst ? 'VIEW: 1ST' : 'VIEW: 3RD'}
              </button>
            )}
            {showWarCall && onRequestWarCall && (
              <button
                onClick={onRequestWarCall}
                className="cursor-pointer flex h-10 items-center gap-1 rounded-lg border border-rose-400/85 bg-rose-950/90 px-2.5 text-[11px] font-bold text-rose-200 shadow hover:bg-rose-900 active:scale-95 whitespace-nowrap"
              >
                <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                Ally Call
              </button>
            )}
          </div>
        )}
      </div>

      {/* Right Context Action Controls */}
      {mode === 'SPACE' ? (
        !hideSpaceActions ? (
          <div className="pointer-events-auto mb-0.5 flex flex-row flex-nowrap items-center gap-1.5">
            {showLandPrompt && prompt && (
              <button
                onPointerDown={(e) => {
                  e.preventDefault();
                  onInteractDown();
                }}
                onPointerUp={onInteractUp}
                onPointerLeave={onInteractUp}
                onPointerCancel={onInteractUp}
                className="cursor-pointer flex h-11 items-center justify-center rounded-xl border-2 border-[#34d399] bg-[#34d399]/92 px-3 text-center text-[#08101f] shadow-lg active:scale-95 whitespace-nowrap"
              >
                <span className="text-[11px] font-extrabold leading-tight">
                  {prompt.label}
                </span>
              </button>
            )}
            <button
              onPointerDown={(e) => {
                e.preventDefault();
                onBoostDown();
              }}
              onPointerUp={onBoostUp}
              onPointerLeave={onBoostUp}
              onPointerCancel={onBoostUp}
              className="cursor-pointer flex h-11 items-center gap-1 rounded-xl border border-[#60a5fa]/85 bg-[#0d1a33]/90 px-3 text-[11px] font-bold text-[#93c5fd] shadow active:scale-95 whitespace-nowrap"
            >
              <Flame className="h-3.5 w-3.5 shrink-0" />
              Boost
            </button>
            <button
              onPointerDown={(e) => {
                e.preventDefault();
                onFireDown();
              }}
              onPointerUp={onFireUp}
              onPointerLeave={onFireUp}
              onPointerCancel={onFireUp}
              className="cursor-pointer flex h-12 min-w-[78px] items-center justify-center gap-1 rounded-xl border-2 border-[#f5a623] bg-[#f5a623]/95 px-3.5 text-xs font-extrabold text-[#08101f] shadow-lg active:scale-95 whitespace-nowrap"
            >
              <Crosshair className="h-4 w-4 shrink-0" />
              Fire
            </button>
          </div>
        ) : (
          <div />
        )
      ) : (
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
      )}
    </div>
  );
}
