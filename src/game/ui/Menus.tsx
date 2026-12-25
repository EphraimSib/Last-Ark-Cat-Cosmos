import { VERSION } from '../../core/version';
import { useEffect, useState } from 'react';
import type { LastArkEngine } from '../engine';
import { loadAi, saveAi } from '../ai/online';
import { fleet, saveFleet, SHIPS } from '../fleet';
import { gear, OUTFITS, saveGear } from '../world';
import { chime, musicOn, setMusic } from '../music';

const card = 'w-72 max-h-[85vh] overflow-y-auto rounded-lg border border-[#2f518f] bg-[#0b1426] p-3 text-xs text-[#eef4fc]';
const btn = 'rounded border border-[#2f518f] px-3 py-1.5';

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
  const [f, setF] = useState(fleet);
  useEffect(() => {
    const dock = () => {
      engine.dock();
      chime();
      setF(fleet());
      setOpen(true);
    };
    window.addEventListener('ark-dock', dock);
    return () => window.removeEventListener('ark-dock', dock);
  }, [engine]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50">
      <div className={card}>
        <p className="mb-2 font-bold">Docked: fuel, oxygen, energy and hull restored</p>
        <p className="mb-2">Crystals: {engine.crystals()}</p>
        {SHIPS.map((s) => {
          const owned = f.owned.includes(s.id);
          return (
            <button
              key={s.id}
              className={`${btn} mb-1 flex w-full justify-between`}
              onClick={() => {
                if (!owned && !engine.spendCrystals(s.cost)) return;
                const next = { owned: owned ? f.owned : [...f.owned, s.id], current: s.id };
                saveFleet(next);
                setF(next);
                chime();
              }}
            >
              <span>{s.name}</span>
              <span>{f.current === s.id ? 'Flying' : owned ? 'Use' : `${s.cost} crystals`}</span>
            </button>
          );
        })}
        <button className={`${btn} mt-1 w-full`} onClick={() => { engine.undock(); setOpen(false); }}>Leave station</button>
      </div>
    </div>
  );
}

export function GearButtons({ engine, mode }: { engine: LastArkEngine; mode: string }) {
  const [open, setOpen] = useState(false);
  const [g, setG] = useState(gear);
  const update = (next: typeof g) => { saveGear(next); setG(next); };
  if (mode === 'PLANET')
    return (
      <button className={`${btn} absolute left-3 top-28 z-20 bg-[#0b1426]/90 text-xs text-white`} onClick={() => { update({ ...g, locked: !g.locked }); chime(); }}>
        {g.locked ? 'UNLOCK SHIP' : 'LOCK SHIP'}
      </button>
    );
  if (mode !== 'SHIP') return null;
  return (
    <>
      <button className={`${btn} absolute left-3 top-28 z-20 bg-[#0b1426]/90 text-xs text-amber-200`} onClick={() => setOpen(true)}>FORGE &amp; OUTFITS</button>
      {open && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50">
          <div className={card}>
            <p className="mb-2">Crystals: {engine.crystals()}</p>
            <button className={`${btn} mb-2 w-full`} disabled={g.power >= 4} onClick={() => { if (engine.spendCrystals(g.power * 40)) { update({ ...g, power: g.power + 1 }); chime(); } }}>
              {g.power >= 4 ? 'Laser at full power' : `Forge laser level ${g.power + 1}: ${g.power * 40} crystals`}
            </button>
            {OUTFITS.map((o, i) => (
              <button key={o.name} className={`${btn} mb-1 flex w-full justify-between`} onClick={() => {
                const owned = g.owned.includes(i);
                if (!owned && !engine.spendCrystals(o.cost)) return;
                update({ ...g, outfit: i, owned: owned ? g.owned : [...g.owned, i] });
                chime();
              }}>
                <span>{o.name}</span>
                <span>{g.outfit === i ? 'Wearing' : g.owned.includes(i) ? 'Wear' : `${o.cost} crystals`}</span>
              </button>
            ))}
            <button className={`${btn} mt-1 w-full`} onClick={() => setOpen(false)}>Close</button>
          </div>
        </div>
      )}
    </>
  );
}
