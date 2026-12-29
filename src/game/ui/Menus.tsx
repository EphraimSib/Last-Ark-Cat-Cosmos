import { VERSION } from '../../core/version';
import { useEffect, useRef, useState } from 'react';
import type { LastArkEngine } from '../engine';
import { loadAi, saveAi } from '../ai/online';
import { fleet, saveFleet, SHIPS } from '../fleet';
import { gear, OUTFITS, saveGear } from '../world';
import { chime, musicOn, setMusic } from '../music';
import { drawVerticalLander2D } from '../render/artwork2d';
import { drawShipTurntable3D } from '../render/ships3d';
import { drawPlayerTurntable3D } from '../render/player3d';
import { WEAPONS } from '../weapons';
import { toStagePoint } from '../viewport';
import {
  getShipUpgradeCost,
  loadShipUpgrades,
  saveShipUpgrades,
  SHIP_UPGRADE_DEFS,
} from '../shipUpgrades';

const card = 'game-scroll w-72 max-h-[85%] overflow-y-auto rounded-lg border border-[#2f518f] bg-[#0b1426] p-3 text-xs text-[#eef4fc]';
const shopCard = 'game-scroll w-[92%] max-w-xl max-h-[88%] overflow-y-auto rounded-lg border border-[#2f518f] bg-[#0b1426] p-3.5 text-xs text-[#eef4fc] shadow-2xl';
const btn = 'rounded border border-[#2f518f] px-3 py-1.5';

function ShipPreview3D({ shipId, active }: { shipId: string; active: boolean }) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  // Render ONCE statically (zero rAF loops, zero spinning, instant 15-ship market scroll!)
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    drawShipTurntable3D(ctx, shipId, w, h, 0, active, 0);

    // Compact matching vertical lander inset on bottom-left
    ctx.save();
    ctx.translate(28, h - 10);
    ctx.scale(0.22, 0.22);
    drawVerticalLander2D(ctx, shipId, 0, 0, 0, active ? 0.55 : 0.28, 1, 0, 0);
    ctx.restore();
  }, [shipId, active]);

  return (
    <canvas
      ref={ref}
      width={220}
      height={108}
      className="h-[92px] w-[188px] shrink-0 rounded border border-[#2f518f] bg-[#040812]"
    />
  );
}

export function TitleMenu({ engine, muted }: { engine: LastArkEngine; muted: boolean }) {
  const [page, setPage] = useState<'' | 'sound' | 'about' | 'credits'>('');
  const [, redraw] = useState(0);
  const native = (window as unknown as { NativeVoice?: { exit(): void } }).NativeVoice;
  return (
    <div className="fixed right-3 top-3 z-40 flex flex-col items-end gap-2">
      <div className="flex gap-2 text-xs text-white">
        {(['sound', 'about', 'credits'] as const).map((p) => (
          <button key={p} className={`${btn} bg-[#0b1426] capitalize`} onClick={() => setPage(page === p ? '' : p)}>{p}</button>
        ))}
        {native && <button className={`${btn} bg-[#0b1426]`} onClick={() => native.exit()}>Exit</button>}
      </div>
      {page && (
        <div className={card}>
          {page === 'sound' && (
            <div className="flex flex-col gap-2">
              <button className={btn} onClick={() => engine.toggleMute()}>Game sound: {muted ? 'off' : 'on'}</button>
              <button className={btn} onClick={() => { setMusic(!musicOn()); redraw((n) => n + 1); }}>Music: {musicOn() ? 'on' : 'off'}</button>
              <button className={btn} onClick={() => { const a = loadAi(); saveAi({ ...a, voice: !a.voice }); redraw((n) => n + 1); }}>AETHER voice: {loadAi().voice ? 'on' : 'off'}</button>
            </div>
          )}
          {page === 'about' && <p>Last Ark: Cat &amp; Cosmos, version {VERSION}. Explore planets, trade ships and protect Ark-7 with your cat Mochi.</p>}
          {page === 'credits' && <p>Created and developed by Ephraim Sibale.</p>}
        </div>
      )}
    </div>
  );
}

export function StationShop({ engine }: { engine: LastArkEngine }) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'ships' | 'upgrades'>('ships');
  const [f, setF] = useState(fleet);
  const [up, setUp] = useState(loadShipUpgrades);
  const [, redraw] = useState(0);

  useEffect(() => {
    const dock = () => {
      engine.dock();
      chime();
      setF(fleet());
      setUp(loadShipUpgrades());
      setOpen(true);
    };
    window.addEventListener('ark-dock', dock);
    return () => window.removeEventListener('ark-dock', dock);
  }, [engine]);

  if (!open) return null;
  const crystals = engine.crystals();

  return (
    <div className="ui-modal fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-3">
      <div className="flex max-h-[88%] w-[94%] max-w-2xl flex-col overflow-hidden rounded-lg border border-[#2f518f] bg-[#0b1426] p-3 text-xs text-[#eef4fc] shadow-2xl">
        {/* Sticky header */}
        <div className="shrink-0 border-b border-[#254173] pb-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-bold text-[#eef4fc]">Starship Dock &amp; Market</p>
              <p className="text-[11px] text-[#34d399]">Fuel, oxygen, energy &amp; hull restored</p>
            </div>
            <span className="rounded border border-[#60a5fa]/60 bg-[#102447] px-2.5 py-1 font-mono text-xs text-[#93c5fd]">
              Crystals: {crystals}
            </span>
          </div>

          <div className="mt-2 flex gap-2">
            <button
              onClick={() => setTab('ships')}
              className={`cursor-pointer rounded border px-3 py-1.5 text-[11px] font-bold transition-colors ${
                tab === 'ships'
                  ? 'border-[#34d399] bg-[#34d399]/20 text-[#34d399]'
                  : 'border-[#254173] bg-[#0f1c36] text-[#94a3b8] hover:text-white'
              }`}
            >
              SHIPS ({SHIPS.length})
            </button>
            <button
              onClick={() => setTab('upgrades')}
              className={`cursor-pointer rounded border px-3 py-1.5 text-[11px] font-bold transition-colors ${
                tab === 'upgrades'
                  ? 'border-[#f5a623] bg-[#f5a623]/20 text-[#fcd34d]'
                  : 'border-[#254173] bg-[#0f1c36] text-[#94a3b8] hover:text-white'
              }`}
            >
              WEAPONS &amp; UPGRADES
            </button>
          </div>
        </div>

        {/* Smooth scrollable body */}
        <div className="game-scroll mt-2.5 min-h-0 flex-1 overflow-y-auto pr-1">
          {tab === 'ships' ? (
            <div className="space-y-2">
              {SHIPS.map((s) => {
                const owned = f.owned.includes(s.id);
                const active = f.current === s.id;
                const canBuy = owned || crystals >= s.cost;
                return (
                  <div
                    key={s.id}
                    className={`flex flex-col gap-2 rounded-lg border p-2 sm:flex-row sm:items-center ${
                      active
                        ? 'border-[#34d399] bg-[#0f2433]'
                        : 'border-[#254173] bg-[#0f1c36]'
                    }`}
                  >
                    <ShipPreview3D shipId={s.id} active={active} />
                    <div className="flex min-w-0 flex-1 flex-col justify-between gap-1.5">
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-1">
                          <span className="font-display text-sm font-bold text-[#eef4fc]">{s.name}</span>
                          <span className="font-mono text-[10px] text-[#8fa9d1]">
                            {active ? 'EQUIPPED' : owned ? 'OWNED' : `${s.cost} Cry`}
                          </span>
                        </div>
                        <p className="text-[10px] font-semibold text-[#60a5fa]">{s.role}</p>
                        <div className="mt-1 flex flex-wrap gap-x-2.5 gap-y-0.5 font-mono text-[10px] text-[#b5c7e3]">
                          <span>Shd +{s.shield}</span>
                          <span>Spd +{Math.round(s.speed * 100)}%</span>
                          <span>Wpn +{Math.round(s.fireBonus * 100)}%</span>
                          <span>Span {s.wing}m</span>
                        </div>
                      </div>
                      <button
                        disabled={!active && !canBuy}
                        className={`cursor-pointer w-full rounded border px-3 py-1.5 text-xs font-bold transition-colors ${
                          active
                            ? 'border-[#34d399] bg-[#34d399]/20 text-[#34d399]'
                            : owned
                            ? 'border-[#60a5fa] bg-[#163059] text-[#eef4fc] hover:bg-[#1e4075]'
                            : canBuy
                            ? 'border-[#f5a623] bg-[#f5a623] text-[#08101f] hover:bg-[#e59718]'
                            : 'cursor-not-allowed border-[#254173] bg-[#131f38] text-[#64748b]'
                        }`}
                        onClick={() => {
                          if (active) return;
                          if (!owned && !engine.spendCrystals(s.cost)) return;
                          const next = { owned: owned ? f.owned : [...f.owned, s.id], current: s.id };
                          saveFleet(next);
                          setF(next);
                          chime();
                          redraw((n) => n + 1);
                        }}
                      >
                        {active ? 'Flying' : owned ? 'Select Ship' : `Buy · ${s.cost} Crystals`}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {SHIP_UPGRADE_DEFS.map((def) => {
                const lvl = up[def.id];
                const maxed = lvl >= def.maxLevel;
                const cost = getShipUpgradeCost(def, lvl);
                const canAfford = !maxed && crystals >= cost;
                return (
                  <div
                    key={def.id}
                    className="flex flex-col justify-between gap-2 rounded-lg border border-[#254173] bg-[#0f1c36] p-2.5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#eef4fc]">{def.name}</span>
                        <span className="font-mono text-[10px] text-[#fcd34d]">
                          LV {lvl}/{def.maxLevel}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[10px] text-[#94a3b8]">{def.desc}</p>
                      <p className="mt-1 font-mono text-[10px] text-[#34d399]">
                        {def.statLabel(lvl)}
                      </p>
                      <div className="mt-1.5 flex gap-1">
                        {Array.from({ length: def.maxLevel }).map((_, i) => (
                          <div
                            key={i}
                            className={`h-1.5 flex-1 rounded-sm ${
                              i < lvl ? 'bg-[#f5a623]' : 'bg-[#1e293b]'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    <button
                      disabled={!canAfford}
                      onClick={() => {
                        if (!canAfford || !engine.spendCrystals(cost)) return;
                        const next = { ...up, [def.id]: lvl + 1 };
                        saveShipUpgrades(next);
                        setUp(next);
                        chime();
                        redraw((n) => n + 1);
                      }}
                      className={`cursor-pointer w-full rounded border px-2.5 py-1.5 text-[11px] font-bold transition-colors ${
                        maxed
                          ? 'cursor-default border-[#34d399]/60 bg-[#34d399]/15 text-[#34d399]'
                          : canAfford
                          ? 'border-[#f5a623] bg-[#f5a623] text-[#08101f] hover:bg-[#e59718]'
                          : 'cursor-not-allowed border-[#254173] bg-[#131f38] text-[#64748b]'
                      }`}
                    >
                      {maxed ? 'MAXED' : `Upgrade · ${cost} Crystals`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Sticky footer */}
        <button
          className={`${btn} mt-2.5 shrink-0 w-full cursor-pointer bg-[#163059] font-bold text-[#eef4fc] hover:bg-[#1e4075]`}
          onClick={() => {
            engine.undock();
            setOpen(false);
          }}
        >
          Leave station
        </button>
      </div>
    </div>
  );
}

function PlayerPreview3D({ outfitIndex, weaponId }: { outfitIndex: number; weaponId: string }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const yawRef = useRef(0);
  const dragRef = useRef<{ active: boolean; lastX: number }>({ active: false, lastX: 0 });

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    const start = performance.now();
    const render = (now: number) => {
      drawPlayerTurntable3D(
        ctx,
        outfitIndex,
        weaponId as Parameters<typeof drawPlayerTurntable3D>[2],
        canvas.width,
        canvas.height,
        (now - start) * 0.001,
        yawRef.current
      );
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [outfitIndex, weaponId]);

  return (
    <canvas
      ref={ref}
      width={180}
      height={160}
      onPointerDown={(e) => {
        dragRef.current = { active: true, lastX: toStagePoint(e.clientX, e.clientY).x };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!dragRef.current.active) return;
        const sx = toStagePoint(e.clientX, e.clientY).x;
        yawRef.current += (sx - dragRef.current.lastX) * 0.025;
        dragRef.current.lastX = sx;
      }}
      onPointerUp={() => { dragRef.current.active = false; }}
      onPointerCancel={() => { dragRef.current.active = false; }}
      className="h-[150px] w-[168px] shrink-0 cursor-grab touch-none rounded-lg border border-[#2f518f] bg-[#040914] active:cursor-grabbing"
    />
  );
}

export function ForgeOutfitsContent({
  crystals,
  onSpendCrystals,
}: {
  crystals: number;
  onSpendCrystals: (n: number) => boolean;
}) {
  const [g, setG] = useState(gear);
  const update = (next: typeof g) => { saveGear(next); setG(next); };
  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 rounded-lg border border-[#254173] bg-[#0f1c36] p-3 sm:flex-row sm:items-center">
        <PlayerPreview3D outfitIndex={g.outfit} weaponId={g.weapon} />
        <div className="flex-1 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-[#eef4fc]">3D Armory &amp; Suit Forge</span>
            <span className="rounded border border-[#60a5fa]/50 bg-[#0b1426] px-2 py-0.5 font-mono text-[11px] text-[#93c5fd]">
              {crystals} Cry
            </span>
          </div>
          <p className="text-[11px] text-[#8fa9d1]">
            Drag the 3D pilot to inspect your armor &amp; weapon. Upgrades boost every weapon!
          </p>
          <button
            className={`${btn} w-full cursor-pointer font-bold ${
              g.power >= 4
                ? 'bg-[#1f365c] text-[#8fa9d1] cursor-default'
                : crystals >= g.power * 40
                ? 'border-[#f5a623] bg-[#f5a623] text-[#08101f] hover:bg-[#e59718]'
                : 'border-[#254173] bg-[#131f38] text-[#64748b] cursor-not-allowed'
            }`}
            disabled={g.power >= 4}
            onClick={() => {
              if (onSpendCrystals(g.power * 40)) {
                update({ ...g, power: g.power + 1 });
                chime();
              }
            }}
          >
            {g.power >= 4
              ? 'Weapon Core Maxed (Level 4)'
              : `Upgrade Weapon Core → Lv ${g.power + 1} (${g.power * 40} Cry)`}
          </button>
        </div>
      </div>

      {/* Weapons Armory */}
      <div>
        <p className="mb-1.5 font-mono text-[10px] font-bold tracking-wider text-[#93c5fd] uppercase">
          Weapons Armory (5 Types)
        </p>
        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          {WEAPONS.map((w) => {
            const owned = g.ownedWeapons.includes(w.id);
            const equipped = g.weapon === w.id;
            return (
              <button
                key={w.id}
                className={`${btn} cursor-pointer flex items-center justify-between gap-2 text-left text-xs ${
                  equipped
                    ? 'border-[#34d399] bg-[#34d399]/15 text-[#34d399]'
                    : 'border-[#254173] bg-[#0f1c36] text-[#eef4fc] hover:bg-[#192f57]'
                }`}
                onClick={() => {
                  if (!owned && !onSpendCrystals(w.cost)) return;
                  update({
                    ...g,
                    weapon: w.id,
                    ownedWeapons: owned ? g.ownedWeapons : [...g.ownedWeapons, w.id],
                  });
                  chime();
                }}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 font-bold">
                    <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: w.color }} />
                    <span className="truncate">{w.name}</span>
                  </div>
                  <p className="truncate text-[10px] text-[#8fa9d1]">{w.description}</p>
                </div>
                <span className="shrink-0 font-mono text-[10px]">
                  {equipped ? 'EQUIPPED' : owned ? 'Equip' : `${w.cost} Cry`}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 5 Armor Suits */}
      <div>
        <p className="mb-1.5 font-mono text-[10px] font-bold tracking-wider text-[#93c5fd] uppercase">
          3D Armor Suits (5 Designs)
        </p>
        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          {OUTFITS.map((o, i) => {
            const owned = g.owned.includes(i);
            const wearing = g.outfit === i;
            return (
              <button
                key={o.name}
                className={`${btn} cursor-pointer flex items-center justify-between gap-2 text-left text-xs ${
                  wearing
                    ? 'border-[#34d399] bg-[#34d399]/15 text-[#34d399]'
                    : 'border-[#254173] bg-[#0f1c36] text-[#eef4fc] hover:bg-[#192f57]'
                }`}
                onClick={() => {
                  if (!owned && !onSpendCrystals(o.cost)) return;
                  update({ ...g, outfit: i, owned: owned ? g.owned : [...g.owned, i] });
                  chime();
                }}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    className="inline-block h-4 w-4 shrink-0 rounded-full border border-white/50 shadow"
                    style={{
                      background: `linear-gradient(135deg, ${o.color} 55%, ${o.accent} 55%)`,
                    }}
                  />
                  <span className="min-w-0">
                    <span className="block truncate font-bold">{o.name}</span>
                    <span className="block truncate text-[10px] text-[#8fa9d1]">{o.tagline}</span>
                  </span>
                </span>
                <span className="shrink-0 font-mono text-[10px]">
                  {wearing ? 'Wearing' : owned ? 'Wear' : `${o.cost} Cry`}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function GearButtons({
  engine,
  mode,
  roomId,
}: {
  engine: LastArkEngine;
  mode: string;
  roomId: string;
}) {
  const [open, setOpen] = useState(false);
  const [g, setG] = useState(gear);
  const update = (next: typeof g) => { saveGear(next); setG(next); };
  if (mode === 'PLANET')
    return (
      <button
        className={`${btn} absolute left-3 top-28 z-20 bg-[#0b1426]/90 text-xs text-white`}
        onClick={() => { update({ ...g, locked: !g.locked }); chime(); }}
      >
        {g.locked ? 'UNLOCK SHIP' : 'LOCK SHIP'}
      </button>
    );
  if (mode !== 'SHIP' || roomId !== 'workshop') return null;
  return (
    <>
      <button
        className={`${btn} absolute left-1/2 top-14 z-20 -translate-x-1/2 cursor-pointer border-amber-300/80 bg-[#0b1426]/95 px-4 py-2 text-xs font-bold text-amber-200 shadow-lg hover:bg-[#162747]`}
        onClick={() => setOpen(true)}
      >
        FORGE &amp; OUTFITS
      </button>
      {open && (
        <div className="ui-modal fixed inset-0 z-40 flex items-center justify-center bg-black/55 p-3">
          <div className={shopCard}>
            <ForgeOutfitsContent
              crystals={engine.crystals()}
              onSpendCrystals={(n) => engine.spendCrystals(n)}
            />
            <button className={`${btn} mt-3 w-full cursor-pointer bg-[#163059] font-semibold`} onClick={() => setOpen(false)}>
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
}
