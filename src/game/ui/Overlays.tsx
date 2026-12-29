import React, { useState } from 'react';
import { X } from 'lucide-react';
import { CRAFT_RECIPES, ROOM_DEFINITIONS } from '../../data/blueprints';
import { SPECIES_CATALOG } from '../../data/species';
import { aether } from '../ai/aether';
import { GameSnapshot, RoomId } from '../types';
import { getArchetypeLabel, getPlanetArchetype } from '../world';
import { ForgeOutfitsContent } from './Menus';

interface OverlaysProps {
  snap: GameSnapshot;
  onClose: () => void;
  onScanPlanet: (planetId: string) => void;
  onWarpPlanet: (planetId: string) => void;
  onLandPlanet: () => void;
  onReturnShip: () => void;
  onLaunchSpace: () => void;
  onExitToPlanet: () => void;
  onStartTakeoff: () => void;
  onCraft: (recipeId: string) => void;
  onToggleRoomPower: (roomId: RoomId) => void;
  onAdjustPower: (delta: number) => void;
  onPlantSeed: (plotId: number) => void;
  onWaterPlot: (plotId: number) => void;
  onHarvestPlot: (plotId: number) => void;
  onRestMedbay: () => { title: string; text: string };
  onSaveNow: () => void;
  onRenameCat: (name: string) => void;
  onTogglePurr: () => void;
  onCompleteRepairMiniGame: () => void;
  onResetGame: () => void;
  onOpenModal: (modal: GameSnapshot['activeModal']) => void;
  onSpendCrystals: (n: number) => boolean;
}

function ModalShell({
  title,
  subtitle,
  onClose,
  children,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="ui-modal fixed inset-0 z-30 flex items-center justify-center bg-[#060c18]/80 p-3 safe-top safe-bottom">
      <div className="flex max-h-[88%] min-h-0 w-full max-w-3xl flex-col overflow-hidden rounded-lg border border-[#3b5d99] bg-[#0b172e] shadow-2xl">
        <div className="flex shrink-0 items-center justify-between border-b border-[#254173] px-4 py-3">
          <div className="min-w-0 pr-2">
            <h2 className="font-display truncate text-lg font-bold text-[#eef4fc]">
              {title}
            </h2>
            {subtitle && (
              <p className="truncate text-xs text-[#8fa9d1]">{subtitle}</p>
            )}
          </div>
          <button
            onClick={onClose}
            className="shrink-0 cursor-pointer rounded border border-[#2f518f] p-1.5 text-[#c9d7ee] hover:bg-[#192f57]"
            aria-label="Close panel"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="game-scroll min-h-0 flex-1 p-4">{children}</div>
      </div>
    </div>
  );
}

export function Overlays(props: OverlaysProps) {
  const { snap, onClose } = props;
  const [selectedPlanetId, setSelectedPlanetId] = useState<string>(
    snap.currentPlanet.id
  );
  const [catInput, setCatInput] = useState(snap.catName);
  const [lastMemory, setLastMemory] = useState<{ title: string; text: string } | null>(
    null
  );
  const [repairNodes, setRepairNodes] = useState<boolean[]>([
    false,
    false,
    false,
    false,
  ]);
  const [workshopTab, setWorkshopTab] = useState<'craft' | 'forge'>('craft');

  if (!snap.activeModal || snap.activeModal === 'EVENTS_QUESTS') return null;

  // Star Map
  if (snap.activeModal === 'STAR_MAP') {
    const selected =
      snap.planets.find((p) => p.id === selectedPlanetId) || snap.currentPlanet;
    const isCurrent = selected.id === snap.currentPlanet.id;
    const eff = 1 - (snap.upgrades.thrusterEfficiency - 1) * 0.2;
    const fuelCost = Math.max(4, Math.round(selected.fuelCost * eff));

    return (
      <ModalShell
        title="Sector Star Map"
        subtitle={`Fuel: ${snap.fuel}/${snap.maxFuel} · Sectors 1–3`}
        onClose={onClose}
      >
        <div className="space-y-4">
          {/* Interactive star chart */}
          <div className="relative h-56 w-full overflow-hidden rounded-md border border-[#2f518f] bg-[#060f20] sm:h-64">
            {/* Sector dividing lines */}
            <div className="pointer-events-none absolute inset-y-0 left-1/3 border-r border-dashed border-[#2f518f]/60" />
            <div className="pointer-events-none absolute inset-y-0 left-2/3 border-r border-dashed border-[#2f518f]/60" />
            <span className="absolute left-3 top-2 font-mono text-[10px] text-[#8fa9d1]">
              Sector 1
            </span>
            <span className="absolute left-[35%] top-2 font-mono text-[10px] text-[#8fa9d1]">
              Sector 2
            </span>
            <span className="absolute left-[68%] top-2 font-mono text-[10px] text-[#8fa9d1]">
              Sector 3
            </span>

            {snap.planets.map((p) => {
              const active = p.id === selected.id;
              const current = p.id === snap.currentPlanet.id;
              const color =
                p.biome === 'Oceanic'
                  ? '#38bdf8'
                  : p.biome === 'Fungal'
                  ? '#a78bfa'
                  : p.biome === 'Crystalline'
                  ? '#7dd3fc'
                  : p.biome === 'Ash'
                  ? '#fb923c'
                  : p.biome === 'Amber Jungle'
                  ? '#fbbf24'
                  : '#cbd5e1';
              return (
                <button
                  key={p.id}
                  onClick={() => setSelectedPlanetId(p.id)}
                  style={{ left: `${p.mapX}%`, top: `${p.mapY}%` }}
                  className="cursor-pointer absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1 group"
                >
                  <span
                    className={`block rounded-full transition-transform ${
                      active
                        ? 'h-5 w-5 ring-2 ring-[#f5a623] ring-offset-2 ring-offset-[#060f20]'
                        : 'h-3.5 w-3.5 group-hover:scale-125'
                    }`}
                    style={{ backgroundColor: color }}
                  />
                  <span
                    className={`font-mono text-[9px] whitespace-nowrap ${
                      current ? 'text-[#34d399] font-bold' : 'text-[#c9d7ee]'
                    }`}
                  >
                    {p.name}
                    {current ? ' ★' : ''}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Selected planet briefing */}
          <div className="rounded-md border border-[#254173] bg-[#0f1c36] p-4">
            <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-base font-bold text-[#eef4fc]">
                  {selected.name} · Sector {selected.sector}
                </h3>
                {(() => {
                  const arch = getPlanetArchetype(selected.id);
                  const cls =
                    arch === 'empty'
                      ? 'border-slate-400/60 bg-slate-800/80 text-slate-200'
                      : arch === 'arena'
                      ? 'border-rose-400/70 bg-rose-950/70 text-rose-200'
                      : arch === 'wildlife'
                      ? 'border-emerald-400/60 bg-emerald-950/70 text-emerald-200'
                      : arch === 'city'
                      ? 'border-sky-400/60 bg-sky-950/70 text-sky-200'
                      : 'border-amber-400/60 bg-amber-950/70 text-amber-200';
                  return (
                    <span className={`rounded border px-2 py-0.5 font-mono text-[10px] font-bold ${cls}`}>
                      {getArchetypeLabel(arch)}
                    </span>
                  );
                })()}
              </div>
              <span className="font-mono text-[11px] text-[#8fa9d1]">
                {selected.visited ? 'Visited' : selected.scanned ? 'Scanned' : 'Unscanned'}
              </span>
            </div>
            <p className="mb-3 text-xs leading-relaxed text-[#c9d7ee]">
              {selected.scanned
                ? aether.generatePlanetBriefing(selected)
                : 'Planet telemetry encrypted by interference. Run Scan to reveal biome, hazards, flora, and resources.'}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => props.onScanPlanet(selected.id)}
                className="cursor-pointer rounded border border-[#60a5fa] bg-[#163059] px-4 py-2 text-xs font-semibold text-[#eef4fc] hover:bg-[#1e4075]"
              >
                {selected.scanned ? 'Re-Scan' : 'Scan Planet'}
              </button>
              {!isCurrent && (
                <button
                  onClick={() => props.onWarpPlanet(selected.id)}
                  className="cursor-pointer rounded bg-[#f5a623] px-4 py-2 text-xs font-bold text-[#08101f] hover:bg-[#e59718]"
                >
                  Warp Jump (-{fuelCost} Fuel)
                </button>
              )}
              {isCurrent && snap.mode === 'SHIP' && snap.landedOnPlanet && (
                <>
                  <button
                    onClick={props.onExitToPlanet}
                    className="cursor-pointer rounded bg-[#dc2626] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#b91c1c]"
                  >
                    EXIT to Surface
                  </button>
                  <button
                    onClick={props.onStartTakeoff}
                    className="cursor-pointer rounded bg-[#f5a623] px-4 py-2 text-xs font-bold text-[#08101f] hover:bg-[#e59718]"
                  >
                    Take Off to Space
                  </button>
                </>
              )}
              {isCurrent && snap.mode === 'SHIP' && !snap.landedOnPlanet && (
                <>
                  <button
                    onClick={props.onLaunchSpace}
                    className="cursor-pointer rounded bg-[#60a5fa] px-4 py-2 text-xs font-bold text-[#08101f] hover:bg-[#3b82f6]"
                  >
                    Fly in Space
                  </button>
                  <button
                    onClick={props.onLandPlanet}
                    className="cursor-pointer rounded bg-[#34d399] px-4 py-2 text-xs font-bold text-[#08101f] hover:bg-[#2cc28b]"
                  >
                    Land on Surface
                  </button>
                </>
              )}
              {isCurrent && snap.mode === 'SPACE' && (
                <button
                  onClick={props.onLandPlanet}
                  className="cursor-pointer rounded bg-[#34d399] px-4 py-2 text-xs font-bold text-[#08101f] hover:bg-[#2cc28b]"
                >
                  Land on Surface
                </button>
              )}
              {snap.mode === 'PLANET' && (
                <button
                  onClick={() => {
                    props.onReturnShip();
                    onClose();
                  }}
                  className="cursor-pointer rounded border border-[#f5a623] bg-[#f5a623]/20 px-4 py-2 text-xs font-semibold text-[#fcd34d]"
                >
                  Return to Ship
                </button>
              )}
            </div>
          </div>
        </div>
      </ModalShell>
    );
  }

  // Room Map & Power Allocation
  if (snap.activeModal === 'ROOM_MAP') {
    return (
      <ModalShell
        title="Ark-7 Room Map & Power Grid"
        subtitle={`Draw: ${snap.powerUsed}/${snap.powerMax} · ${
          snap.powerOverdraw ? 'OVERDRAW — Hydroponics paused' : 'Nominal'
        }`}
        onClose={onClose}
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#254173] bg-[#0f1c36] p-3">
            <div className="text-xs text-[#c9d7ee]">
              Engine Power Allocation:{' '}
              <strong className="font-mono text-[#60a5fa]">
                {snap.powerMax} units
              </strong>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => props.onAdjustPower(-2)}
                className="cursor-pointer rounded border border-[#2f518f] bg-[#14264a] px-3 py-1 text-xs font-semibold text-[#eef4fc]"
              >
                -2
              </button>
              <button
                onClick={() => props.onAdjustPower(2)}
                className="cursor-pointer rounded border border-[#2f518f] bg-[#14264a] px-3 py-1 text-xs font-semibold text-[#eef4fc]"
              >
                +2
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {snap.rooms.map((r) => {
              const def = ROOM_DEFINITIONS[r.id];
              return (
                <div
                  key={r.id}
                  className={`rounded-md border p-3 ${
                    r.unlocked
                      ? 'border-[#3b5d99] bg-[#0f1c36]'
                      : 'border-dashed border-[#254173] bg-[#091224] opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-sm font-bold text-[#eef4fc]">
                      {def.name}
                    </span>
                    <span className="font-mono text-[10px] text-[#8fa9d1]">
                      {def.powerDraw} PWR
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#8fa9d1]">
                    {def.description}
                  </p>
                  <div className="mt-2.5 flex items-center justify-between text-xs">
                    {r.unlocked ? (
                      <>
                        <span className="font-mono text-[10px] text-[#c9d7ee]">
                          Hull {Math.round(r.hull)}%
                        </span>
                        <button
                          onClick={() => props.onToggleRoomPower(r.id)}
                          className={`cursor-pointer rounded px-2.5 py-1 text-[11px] font-semibold ${
                            r.powered
                              ? 'bg-[#34d399]/20 text-[#34d399] border border-[#34d399]/60'
                              : 'bg-[#ef4444]/15 text-[#fca5a5] border border-[#ef4444]/60'
                          }`}
                        >
                          {r.powered ? 'Powered On' : 'Powered Off'}
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => props.onOpenModal('WORKSHOP')}
                        className="cursor-pointer rounded border border-[#f5a623]/70 bg-[#f5a623]/15 px-2.5 py-1 text-[11px] font-semibold text-[#fcd34d]"
                      >
                        Build in Workshop
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </ModalShell>
    );
  }

  // Workshop Crafting + Forge & Outfits
  if (snap.activeModal === 'WORKSHOP') {
    return (
      <ModalShell
        title="Workshop & Fabricator"
        subtitle={`Ore ${snap.resources.ore} · Crystal ${snap.resources.crystal} · Shard ${snap.resources.shard} · Seed ${snap.resources.seeds}`}
        onClose={onClose}
      >
        <div className="mb-3 flex gap-2 border-b border-[#254173] pb-2.5">
          <button
            onClick={() => setWorkshopTab('craft')}
            className={`cursor-pointer rounded border px-3.5 py-1.5 text-xs font-bold transition-colors ${
              workshopTab === 'craft'
                ? 'border-[#60a5fa] bg-[#163059] text-[#eef4fc]'
                : 'border-[#254173] bg-[#0b1426] text-[#8fa9d1] hover:text-white'
            }`}
          >
            Craft &amp; Build
          </button>
          <button
            onClick={() => setWorkshopTab('forge')}
            className={`cursor-pointer rounded border px-3.5 py-1.5 text-xs font-bold transition-colors ${
              workshopTab === 'forge'
                ? 'border-amber-300 bg-amber-500/20 text-amber-200'
                : 'border-[#254173] bg-[#0b1426] text-[#8fa9d1] hover:text-white'
            }`}
          >
            Forge &amp; Outfits
          </button>
        </div>

        {workshopTab === 'forge' ? (
          <ForgeOutfitsContent
            crystals={snap.resources.crystal}
            onSpendCrystals={props.onSpendCrystals}
          />
        ) : (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {CRAFT_RECIPES.map((rec) => {
              const alreadyBuilt =
                rec.roomId &&
                snap.rooms.find((r) => r.id === rec.roomId)?.unlocked;
              const c = rec.cost;
              const canAfford =
                (!c.ore || snap.resources.ore >= c.ore) &&
                (!c.crystal || snap.resources.crystal >= c.crystal) &&
                (!c.shard || snap.resources.shard >= c.shard) &&
                (!c.seeds || snap.resources.seeds >= c.seeds);
              return (
                <div
                  key={rec.id}
                  className="flex flex-col justify-between rounded-md border border-[#254173] bg-[#0f1c36] p-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-sm font-bold text-[#eef4fc]">
                        {rec.name}
                      </h3>
                      <span className="font-mono text-[10px] text-[#8fa9d1]">
                        {rec.category}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#b5c7e3]">{rec.description}</p>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#254173] pt-2">
                    <span className="font-mono text-[10px] text-[#93c5fd]">
                      {[
                        c.ore ? `${c.ore} Ore` : null,
                        c.crystal ? `${c.crystal} Crystal` : null,
                        c.shard ? `${c.shard} Shard` : null,
                        c.seeds ? `${c.seeds} Seed` : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                    <button
                      disabled={Boolean(alreadyBuilt) || !canAfford}
                      onClick={() => props.onCraft(rec.id)}
                      className={`cursor-pointer rounded px-3 py-1.5 text-xs font-bold whitespace-nowrap ${
                        alreadyBuilt
                          ? 'cursor-default bg-[#1f365c] text-[#8fa9d1]'
                          : canAfford
                          ? 'bg-[#f5a623] text-[#08101f] hover:bg-[#e59718]'
                          : 'cursor-not-allowed bg-[#1b2b4a] text-[#64748b]'
                      }`}
                    >
                      {alreadyBuilt ? 'Built' : 'Craft'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </ModalShell>
    );
  }

  // Hydroponics
  if (snap.activeModal === 'HYDROPONICS') {
    return (
      <ModalShell
        title="Hydroponics Grow Beds"
        subtitle={`Seeds: ${snap.resources.seeds} · Max O2: ${snap.maxOxygen} ${
          snap.powerOverdraw ? '· PAUSED (Low Power)' : ''
        }`}
        onClose={onClose}
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {snap.plots.map((plot) => {
            const stageLabel =
              plot.stage === 0
                ? 'Empty Bed'
                : plot.stage === 1
                ? 'Seed'
                : plot.stage === 2
                ? 'Sprout'
                : 'Mature!';
            return (
              <div
                key={plot.id}
                className="rounded-md border border-[#254173] bg-[#0f1c36] p-3.5"
              >
                <div className="mb-1 flex items-center justify-between">
                  <span className="font-display text-sm font-bold text-[#eef4fc]">
                    Bed {plot.id + 1}
                  </span>
                  <span className="font-mono text-[11px] text-[#34d399]">
                    {stageLabel}
                  </span>
                </div>
                <p className="mb-3 text-xs text-[#8fa9d1]">
                  {plot.planted
                    ? `${plot.speciesName} · ${Math.round(plot.progress * 100)}% stage`
                    : 'Plant a harvested alien seed to boost max Oxygen by +5.'}
                </p>
                <div className="flex gap-2">
                  {!plot.planted && (
                    <button
                      onClick={() => props.onPlantSeed(plot.id)}
                      className="cursor-pointer rounded bg-[#34d399] px-3 py-1.5 text-xs font-bold text-[#08101f]"
                    >
                      Plant Seed (1)
                    </button>
                  )}
                  {plot.planted && plot.stage < 3 && (
                    <button
                      onClick={() => props.onWaterPlot(plot.id)}
                      className="cursor-pointer rounded border border-[#60a5fa] bg-[#163059] px-3 py-1.5 text-xs font-semibold text-[#eef4fc]"
                    >
                      Water (+Boost)
                    </button>
                  )}
                  {plot.planted && plot.stage >= 3 && (
                    <button
                      onClick={() => props.onHarvestPlot(plot.id)}
                      className="cursor-pointer rounded bg-[#f5a623] px-3 py-1.5 text-xs font-bold text-[#08101f]"
                    >
                      Harvest (+5 O2, +2 Seed)
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </ModalShell>
    );
  }

  // Medbay / Quarters / Save / Cat Rename
  if (snap.activeModal === 'MEDBAY') {
    return (
      <ModalShell
        title="Medbay & Crew Quarters"
        subtitle={
          snap.lastSavedText
            ? `Last saved at ${snap.lastSavedText}`
            : 'Auto-save enabled'
        }
        onClose={onClose}
      >
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setLastMemory(props.onRestMedbay())}
              className="cursor-pointer rounded bg-[#34d399] px-4 py-2 text-xs font-bold text-[#08101f]"
            >
              Rest &amp; Recall Memory Log
            </button>
            <button
              onClick={props.onSaveNow}
              className="cursor-pointer rounded border border-[#60a5fa] bg-[#163059] px-4 py-2 text-xs font-semibold text-[#eef4fc]"
            >
              Save Game
            </button>
            <button
              onClick={props.onTogglePurr}
              className="cursor-pointer rounded border border-[#2f518f] bg-[#0f1c36] px-4 py-2 text-xs font-semibold text-[#c9d7ee]"
            >
              Cat Purr SFX: {snap.catPurr ? 'On' : 'Off'}
            </button>
          </div>

          {/* Rename companion cat */}
          <div className="rounded-md border border-[#254173] bg-[#0f1c36] p-3">
            <label className="mb-1.5 block font-mono text-[11px] text-[#8fa9d1]">
              Companion Cat Name (Happiness: {snap.catHappiness}%)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={catInput}
                onChange={(e) => setCatInput(e.target.value)}
                maxLength={18}
                className="flex-1 rounded border border-[#2f518f] bg-[#07101f] px-3 py-1.5 text-xs text-[#eef4fc]"
              />
              <button
                onClick={() => props.onRenameCat(catInput)}
                className="cursor-pointer rounded bg-[#f5a623] px-3 py-1.5 text-xs font-bold text-[#08101f]"
              >
                Rename
              </button>
            </div>
          </div>

          {lastMemory && (
            <div className="rounded-md border border-[#60a5fa]/60 bg-[#132545] p-3.5">
              <div className="font-mono text-[10px] text-[#93c5fd]">
                Earth Memory Log
              </div>
              <h3 className="mt-0.5 font-display text-sm font-bold text-[#eef4fc]">
                {lastMemory.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#c9d7ee]">
                {lastMemory.text}
              </p>
            </div>
          )}

          <div>
            <h3 className="mb-2 font-display text-sm font-bold text-[#eef4fc]">
              Saved Logs ({snap.codex.logsUnlocked.length})
            </h3>
            <div className="space-y-1.5">
              {snap.codex.logsUnlocked.slice(0, 6).map((log, i) => (
                <div
                  key={i}
                  className="rounded border border-[#254173] bg-[#0d1930] px-3 py-2 text-xs text-[#b5c7e3]"
                >
                  {log}
                </div>
              ))}
            </div>
          </div>
        </div>
      </ModalShell>
    );
  }

  // Cargo & Codex / Journal milestones
  if (snap.activeModal === 'CARGO_CODEX') {
    const m = snap.milestones;
    return (
      <ModalShell
        title="Journal, Codex & Cargo"
        subtitle="Track milestones toward finding a new homeworld"
        onClose={onClose}
      >
        <div className="space-y-4">
          {/* Win progression milestones */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="rounded border border-[#254173] bg-[#0f1c36] p-2.5 text-center">
              <div className="font-mono text-base font-bold text-[#60a5fa] tabular-nums">
                {m.planetsVisited}/8
              </div>
              <div className="text-[10px] text-[#8fa9d1]">Planets Visited</div>
            </div>
            <div className="rounded border border-[#254173] bg-[#0f1c36] p-2.5 text-center">
              <div className="font-mono text-base font-bold text-[#34d399] tabular-nums">
                {m.speciesScanned}/5
              </div>
              <div className="text-[10px] text-[#8fa9d1]">Species Codex</div>
            </div>
            <div className="rounded border border-[#254173] bg-[#0f1c36] p-2.5 text-center">
              <div className="font-mono text-base font-bold text-[#f5a623] tabular-nums">
                {m.roomsBuilt}/7
              </div>
              <div className="text-[10px] text-[#8fa9d1]">Rooms Built</div>
            </div>
            <div className="rounded border border-[#254173] bg-[#0f1c36] p-2.5 text-center">
              <div className="font-mono text-base font-bold text-[#eef4fc] tabular-nums">
                {m.sectorReached}/3
              </div>
              <div className="text-[10px] text-[#8fa9d1]">Sector Reached</div>
            </div>
          </div>

          <div>
            <h3 className="mb-2 font-display text-sm font-bold text-[#eef4fc]">
              Species Codex ({snap.codex.speciesScanned.length}/{SPECIES_CATALOG.length})
            </h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {SPECIES_CATALOG.map((sp) => {
                const known = snap.codex.speciesScanned.includes(sp.id);
                return (
                  <div
                    key={sp.id}
                    className={`rounded border p-2.5 text-xs ${
                      known
                        ? 'border-[#34d399]/60 bg-[#0e2636]'
                        : 'border-[#254173] bg-[#0a1426] opacity-70'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#eef4fc]">
                        {known ? sp.name : 'Unscanned Species'}
                      </span>
                      <span className="font-mono text-[10px] text-[#8fa9d1]">
                        {sp.biome}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-[#b5c7e3]">
                      {known ? sp.summary : 'Scan on planet surface to unlock.'}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </ModalShell>
    );
  }

  // Engine Room Conduit Repair Mini-Game
  if (snap.activeModal === 'ENGINE_REPAIR') {
    const allAligned = repairNodes.every(Boolean);
    return (
      <ModalShell
        title="Engine Room — Conduit Repair"
        subtitle="Flip all 4 reactor breakers online to repair +35 Hull and recover +15 Fuel"
        onClose={onClose}
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {repairNodes.map((on, i) => (
              <button
                key={i}
                onClick={() => {
                  const next = [...repairNodes];
                  next[i] = !next[i];
                  setRepairNodes(next);
                }}
                className={`cursor-pointer rounded-md border-2 p-5 font-mono text-xs font-bold transition-colors ${
                  on
                    ? 'border-[#34d399] bg-[#34d399]/25 text-[#34d399]'
                    : 'border-[#f5a623] bg-[#172440] text-[#fcd34d]'
                }`}
              >
                COIL {i + 1}
                <div className="mt-1 text-[10px]">{on ? 'ONLINE' : 'FAULT'}</div>
              </button>
            ))}
          </div>
          <button
            disabled={!allAligned}
            onClick={() => {
              props.onCompleteRepairMiniGame();
              setRepairNodes([false, false, false, false]);
            }}
            className={`w-full cursor-pointer rounded py-3 text-sm font-bold ${
              allAligned
                ? 'bg-[#34d399] text-[#08101f]'
                : 'cursor-not-allowed bg-[#1b2b4a] text-[#64748b]'
            }`}
          >
            {allAligned ? 'Stabilize Reactor (+35 Hull, +15 Fuel)' : 'Align All 4 Coils'}
          </button>
        </div>
      </ModalShell>
    );
  }

  // Hull 0 Emergency Docked
  if (snap.activeModal === 'GAME_OVER_DOCKED') {
    return (
      <ModalShell
        title="Emergency Docked"
        subtitle="Hull reached 0% — Warp Drive locked until repaired"
        onClose={() => {}}
      >
        <p className="mb-4 text-xs text-[#c9d7ee]">
          Ark-7 drifted into safe emergency lock. Repair bulkheads in the
          Workshop or stabilize reactor coils before attempting another warp.
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => props.onOpenModal('ENGINE_REPAIR')}
            className="cursor-pointer rounded bg-[#34d399] px-4 py-2 text-xs font-bold text-[#08101f]"
          >
            Run Reactor Repair Mini-Game
          </button>
          <button
            onClick={() => props.onOpenModal('WORKSHOP')}
            className="cursor-pointer rounded border border-[#f5a623] bg-[#f5a623]/20 px-4 py-2 text-xs font-semibold text-[#fcd34d]"
          >
            Open Workshop
          </button>
        </div>
      </ModalShell>
    );
  }

  // Victory Modal
  if (snap.activeModal === 'VICTORY') {
    return (
      <ModalShell
        title="New Homeworld Horizon Reached"
        subtitle="All 4 Ark-7 progression milestones complete!"
        onClose={onClose}
      >
        <p className="mb-4 text-sm leading-relaxed text-[#c9d7ee]">
          With 8 worlds charted, 5 alien species archived, all 7 Ark-7 modules
          built, and Sector 3 reached, you and {snap.catName} have secured humanity’s
          new beginning among the stars.
        </p>
        <div className="flex gap-2">
          <button
            onClick={onClose}
            className="cursor-pointer rounded bg-[#34d399] px-5 py-2.5 text-xs font-bold text-[#08101f]"
          >
            Keep Exploring
          </button>
          <button
            onClick={props.onResetGame}
            className="cursor-pointer rounded border border-[#3b5d99] px-5 py-2.5 text-xs font-semibold text-[#eef4fc]"
          >
            Start Fresh Voyage
          </button>
        </div>
      </ModalShell>
    );
  }

  return null;
}
