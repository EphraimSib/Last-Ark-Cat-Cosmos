import {
  BookOpen,
  Cat,
  Compass,
  Grid,
  Radio,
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
}: GameHUDProps) {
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
      <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-2 border-b border-[#254173]/80 bg-[#08101f]/92 px-3 py-2 safe-top safe-left safe-right">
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
            <span className="text-[#8fa9d1]">Hull</span>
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
        <div className="flex items-center gap-1.5">
          {snap.mode !== 'PLANET' && (
            <button
              onClick={onToggleSpace}
              title={snap.mode === 'SPACE' ? 'Enter Ship Interior (F)' : 'Launch Space Flight (F)'}
              className={`cursor-pointer flex h-9 items-center gap-1 rounded border px-2.5 text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 ${
                snap.mode === 'SPACE'
                  ? 'border-[#34d399] bg-[#34d399]/20 text-[#34d399] hover:bg-[#34d399]/30'
                  : 'border-[#60a5fa] bg-[#163059] text-[#eef4fc] hover:bg-[#1e4075]'
              }`}
            >
              <span>{snap.mode === 'SPACE' ? 'Interior' : 'Fly Space'}</span>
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

          <button
            onClick={onToggleFps}
            title="Toggle FPS Counter"
            className="cursor-pointer hidden sm:flex h-9 items-center justify-center rounded border border-[#2f518f] bg-[#0f1c36] px-2 font-mono text-[10px] text-[#8fa9d1] hover:bg-[#192f57] shrink-0 tabular-nums"
          >
            {snap.showFps ? `${snap.fps} FPS` : 'FPS'}
          </button>
        </div>
      </div>

      {/* Subtle toast feedback */}
      {snap.toast && (
        <div className="pointer-events-none mx-auto mt-2 max-w-md rounded border border-[#3b5d99] bg-[#08101f]/92 px-3.5 py-2 text-center text-xs font-medium text-[#eef4fc] shadow-lg">
          {snap.toast}
        </div>
      )}

      {/* Right-edge AETHER quick-ping pull tab */}
      <button
        onClick={onToggleDrawer}
        className="pointer-events-auto fixed right-0 top-1/2 -translate-y-1/2 cursor-pointer rounded-l-md border border-r-0 border-[#34d399]/70 bg-[#0b182e]/95 px-2 py-3.5 font-mono text-[10px] font-semibold tracking-widest text-[#34d399] transition-colors hover:bg-[#142a4d] [writing-mode:vertical-rl]"
        aria-label="Open AETHER Ship AI Drawer"
      >
        AETHER
      </button>

      {/* Bottom resource strip (subtle, unobstructed) */}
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
              : `Orbit: ${snap.currentPlanet.name}`}
          </span>
        </div>
      </div>
    </div>
  );
}
