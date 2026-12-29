import {
  BookOpen,
  Cat,
  Compass,
  DoorOpen,
  Grid,
  Heart,
  Radio,
  Rocket,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { GameSnapshot } from '../types';

interface GameHUDProps {
  snap: GameSnapshot;
  onOpenModal: (modal: GameSnapshot['activeModal']) => void;
  onToggleMute: () => void;
  onToggleFps: () => void;
  onToggleDrawer: () => void;
  onToggleSpace: () => void;
  onExitToPlanet: () => void;
  onStartTakeoff: () => void;
}

function colorForRatio(ratio: number): string {
  if (ratio > 0.6) return 'text-[#34d399]';
  if (ratio >= 0.3) return 'text-[#f5a623]';
  return 'text-[#ef4444]';
}

export function GameHUD({
  snap,
  onOpenModal,
  onToggleMute,
  onToggleFps,
  onToggleDrawer,
  onToggleSpace,
  onExitToPlanet,
  onStartTakeoff,
}: GameHUDProps) {
  const isCinematic = snap.mode === 'LANDING' || snap.mode === 'TAKEOFF';
  const showBridgeExit =
    snap.mode === 'SHIP' &&
    snap.currentRoomId === 'bridge' &&
    snap.landedOnPlanet &&
    !snap.activeModal;
  const o2Ratio = snap.oxygen / Math.max(1, snap.maxOxygen);
  const hullRatio = snap.hull / Math.max(1, snap.maxHull);
  const fuelRatio = snap.fuel / Math.max(1, snap.maxFuel);
  const shieldRatio = snap.shield / Math.max(1, snap.maxShield);
  const catColor =
    snap.catStatusLabel === 'Happy'
      ? 'text-[#34d399]'
      : snap.catStatusLabel === 'Neutral'
      ? 'text-[#93c5fd]'
      : 'text-[#ef4444]';

  const readyQuests = snap.eventState.quests.filter(
    (q) => q.status === 'ready_to_claim'
  ).length;
  const hasAlert = Boolean(snap.eventState.activeEvent) || readyQuests > 0;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between">
      {/* Top compact perimeter bar */}
      <div className="hud-top pointer-events-auto flex flex-wrap items-center justify-between gap-2 border-b border-[#254173]/80 bg-[#08101f]/92 px-3 py-2 safe-top safe-left safe-right">
        {/* Vitals strip */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] sm:text-xs tabular-nums">
          {snap.mode === 'SPACE' ? (
            <>
              <div className="flex items-center gap-1 whitespace-nowrap">
                <span className="text-[#8fa9d1]">Shd</span>
                <span className={`font-semibold ${colorForRatio(shieldRatio)}`}>
                  {snap.shield}/{snap.maxShield}
                </span>
              </div>
              <span className="text-[#2f518f]" aria-hidden="true">
                ·
              </span>
              <div className="flex items-center gap-1 whitespace-nowrap">
                <span className="text-[#8fa9d1]">Wpn</span>
                <span className="font-semibold text-[#f5a623]">
                  {snap.weaponEnergy}%
                </span>
              </div>
              <span className="text-[#2f518f]" aria-hidden="true">
                ·
              </span>
            </>
          ) : (
            <>
              <div className="flex items-center gap-1 whitespace-nowrap">
                <span className="text-[#8fa9d1]">O2</span>
                <span className={`font-semibold ${colorForRatio(o2Ratio)}`}>
                  {snap.oxygen}%
                </span>
              </div>
              <span className="text-[#2f518f]" aria-hidden="true">
                ·
              </span>
            </>
          )}
          <div className="flex items-center gap-1 whitespace-nowrap">
            <Heart
              className={`h-3.5 w-3.5 shrink-0 ${
                hullRatio > 0.3 ? 'text-[#f43f5e]' : 'text-[#ef4444]'
              }`}
              fill="currentColor"
              aria-label="Life / Hull"
            />
            <span className={`font-semibold ${colorForRatio(hullRatio)}`}>
              {snap.hull}%
            </span>
          </div>
          <span className="text-[#2f518f]" aria-hidden="true">
            ·
          </span>
          <div className="flex items-center gap-1 whitespace-nowrap">
            <span className="text-[#8fa9d1]">Pwr</span>
            <span
              className={`font-semibold ${
                snap.powerOverdraw ? 'text-[#ef4444]' : 'text-[#60a5fa]'
              }`}
            >
              {snap.powerUsed}/{snap.powerMax}
            </span>
          </div>
          <span className="text-[#2f518f]" aria-hidden="true">
            ·
          </span>
          <div className="flex items-center gap-1 whitespace-nowrap">
            <span className="text-[#8fa9d1]">Fuel</span>
            <span className={`font-semibold ${colorForRatio(fuelRatio)}`}>
              {snap.fuel}
            </span>
          </div>
          <span className="text-[#2f518f] hidden sm:inline" aria-hidden="true">
            ·
          </span>
          <div className="flex items-center gap-1 whitespace-nowrap">
            <Cat className={`h-3.5 w-3.5 ${catColor}`} />
            <span className="hidden md:inline text-[#c9d7ee]">{snap.catName}</span>
            <span className={`font-semibold ${catColor}`}>
              {snap.catStatusLabel}
            </span>
          </div>
        </div>

        {/* Utility action buttons */}
        {!isCinematic && (
        <div className="flex items-center gap-1.5">
          {snap.mode !== 'PLANET' && (
            <button
              onClick={() => {
                if (snap.mode === 'SHIP' && snap.landedOnPlanet) onStartTakeoff();
                else onToggleSpace();
              }}
              title={
                snap.mode === 'SPACE'
                  ? 'Enter Ship Interior (F)'
                  : snap.landedOnPlanet
                  ? 'Vertical Takeoff to Space (F)'
                  : 'Launch Space Flight (F)'
              }
              className={`cursor-pointer flex h-9 items-center gap-1 rounded border px-2.5 text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 ${
                snap.mode === 'SPACE'
                  ? 'border-[#34d399] bg-[#34d399]/20 text-[#34d399] hover:bg-[#34d399]/30'
                  : snap.landedOnPlanet
                  ? 'border-[#f5a623] bg-[#f5a623]/20 text-[#fcd34d] hover:bg-[#f5a623]/30'
                  : 'border-[#60a5fa] bg-[#163059] text-[#eef4fc] hover:bg-[#1e4075]'
              }`}
            >
              {snap.mode === 'SHIP' && snap.landedOnPlanet && (
                <Rocket className="h-3.5 w-3.5" />
              )}
              <span>
                {snap.mode === 'SPACE'
                  ? 'Interior'
                  : snap.landedOnPlanet
                  ? 'Take Off'
                  : 'Fly Space'}
              </span>
            </button>
          )}
          <button
            onClick={() => onOpenModal('EVENTS_QUESTS')}
            title="Comms, Events & Quests (J)"
            className={`cursor-pointer flex h-9 items-center gap-1.5 rounded border px-2.5 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
              hasAlert
                ? 'border-[#f5a623] bg-[#f5a623]/20 text-[#fcd34d]'
                : 'border-[#2f518f] bg-[#0f1c36] text-[#c9d7ee] hover:bg-[#192f57]'
            }`}
          >
            <Radio className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">
              {snap.eventState.activeEvent
                ? 'Signal!'
                : readyQuests > 0
                ? `Quests (${readyQuests})`
                : 'Quests'}
            </span>
          </button>

          <button
            onClick={() => onOpenModal('STAR_MAP')}
            title="Star Map (M)"
            className="cursor-pointer flex h-9 items-center gap-1 rounded border border-[#2f518f] bg-[#0f1c36] px-2.5 text-[11px] font-semibold text-[#c9d7ee] hover:bg-[#192f57] whitespace-nowrap shrink-0"
          >
            <Compass className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Map</span>
          </button>

          <button
            onClick={() => onOpenModal('ROOM_MAP')}
            title="Room Map & Power (Tab)"
            className="cursor-pointer flex h-9 items-center gap-1 rounded border border-[#2f518f] bg-[#0f1c36] px-2.5 text-[11px] font-semibold text-[#c9d7ee] hover:bg-[#192f57] whitespace-nowrap shrink-0"
          >
            <Grid className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Ship</span>
          </button>

          <button
            onClick={() => onOpenModal('CARGO_CODEX')}
            title="Cargo & Codex"
            className="cursor-pointer flex h-9 w-9 items-center justify-center rounded border border-[#2f518f] bg-[#0f1c36] text-[#c9d7ee] hover:bg-[#192f57] shrink-0"
          >
            <BookOpen className="h-3.5 w-3.5" />
          </button>

          <button
            onClick={onToggleMute}
            title={snap.muted ? 'Unmute Audio' : 'Mute Audio'}
            className="cursor-pointer flex h-9 w-9 items-center justify-center rounded border border-[#2f518f] bg-[#0f1c36] text-[#c9d7ee] hover:bg-[#192f57] shrink-0"
          >
            {snap.muted ? (
              <VolumeX className="h-3.5 w-3.5 text-[#ef4444]" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-[#34d399]" />
            )}
          </button>

          <button onClick={onToggleDrawer} className="cursor-pointer rounded border border-[#34d399]/70 px-3 py-1.5 font-mono text-xs font-semibold text-[#34d399]" aria-label="Open AETHER Ship AI Drawer">
            AETHER
          </button>
          <button
            onClick={onToggleFps}
            title="Toggle FPS Counter"
            className="cursor-pointer hidden sm:flex h-9 items-center justify-center rounded border border-[#2f518f] bg-[#0f1c36] px-2 font-mono text-[10px] text-[#8fa9d1] hover:bg-[#192f57] shrink-0 tabular-nums"
          >
            {snap.showFps ? `${snap.fps} FPS` : 'FPS'}
          </button>
        </div>
        )}
      </div>

      {/* Subtle toast feedback */}
      {snap.toast && !isCinematic && (
        <div className="pointer-events-none mx-auto mt-2 max-w-md rounded border border-[#3b5d99] bg-[#08101f]/92 px-3.5 py-2 text-center text-xs font-medium text-[#eef4fc] shadow-lg">
          {snap.toast}
        </div>
      )}

      {/* Bridge Surface EXIT (red button) & TAKE OFF — strictly only when landed on a planet */}
      {showBridgeExit && (
        <div className="pointer-events-auto mx-auto mb-auto mt-3 flex flex-wrap items-center justify-center gap-2.5">
          <button
            onClick={onExitToPlanet}
            className="cursor-pointer flex items-center gap-2 rounded-lg border-2 border-[#fca5a5] bg-[#dc2626] px-5 py-2.5 text-sm font-extrabold tracking-wide text-white shadow-[0_0_24px_rgba(220,38,38,0.55)] transition-transform hover:bg-[#b91c1c] active:scale-95"
          >
            <DoorOpen className="h-4 w-4" />
            <span>EXIT</span>
          </button>
          <button
            onClick={onStartTakeoff}
            className="cursor-pointer flex items-center gap-2 rounded-lg border-2 border-[#fcd34d] bg-[#163059]/95 px-4 py-2.5 text-xs font-bold tracking-wide text-[#fef08a] shadow-lg transition-transform hover:bg-[#1e4075] active:scale-95"
          >
            <Rocket className="h-4 w-4" />
            <span>Take Off</span>
          </button>
        </div>
      )}

      {/* Minimal cinematic status banner during automatic landing / vertical takeoff */}
      {isCinematic && (
        <div className="pointer-events-none mx-auto mb-6 mt-auto flex flex-col items-center gap-2 rounded-lg border border-[#3b5d99]/80 bg-[#08101f]/88 px-6 py-3 shadow-2xl">
          <span className="font-mono text-xs font-bold tracking-[0.2em] text-[#fcd34d]">
            {snap.mode === 'LANDING'
              ? `AUTO LANDING · ${snap.currentPlanet.name.toUpperCase()}`
              : `VERTICAL TAKEOFF · ${snap.currentPlanet.name.toUpperCase()}`}
          </span>
          <div className="h-1.5 w-48 overflow-hidden rounded-full bg-[#1b2b4a]">
            <div
              className="h-full bg-[#34d399] transition-[width] duration-75"
              style={{ width: `${Math.round(snap.transitionProgress * 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* Bottom resource strip (subtle, unobstructed) */}
      {!isCinematic && (
      <div className="flex items-end justify-center pb-2 safe-bottom">
        <div className="hidden sm:flex items-center gap-3 rounded border border-[#254173]/80 bg-[#08101f]/88 px-3 py-1 font-mono text-[11px] text-[#c9d7ee] tabular-nums">
          <span>
            Ore <strong className="text-[#eef4fc]">{snap.resources.ore}</strong>
          </span>
          <span className="text-[#2f518f]">·</span>
          <span>
            Crystal <strong className="text-[#60a5fa]">{snap.resources.crystal}</strong>
          </span>
          <span className="text-[#2f518f]">·</span>
          <span>
            Shard <strong className="text-[#f5a623]">{snap.resources.shard}</strong>
          </span>
          <span className="text-[#2f518f]">·</span>
          <span>
            Seed <strong className="text-[#34d399]">{snap.resources.seeds}</strong>
          </span>
          <span className="text-[#2f518f]">·</span>
          <span className="text-[#8fa9d1]">
            {snap.mode === 'PLANET'
              ? `${snap.currentPlanet.name} (${snap.currentPlanet.biome})`
              : snap.mode === 'SPACE'
              ? `Sector ${snap.currentPlanet.sector} · Mined ${snap.spaceMined} · Raiders ${snap.spaceKills}`
              : snap.landedOnPlanet
              ? `Landed: ${snap.currentPlanet.name}`
              : `Orbit: ${snap.currentPlanet.name}`}
          </span>
        </div>
      </div>
      )}
    </div>
  );
}
