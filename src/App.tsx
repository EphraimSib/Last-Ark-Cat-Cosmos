import { useEffect, useRef, useState } from 'react';
import { LastArkEngine } from './game/engine';
import { GameSnapshot } from './game/types';
import { AetherDrawer } from './game/ui/AetherDrawer';
import { EventsQuestsModal } from './game/ui/EventsQuestsModal';
import { GameHUD } from './game/ui/GameHUD';
import { Overlays } from './game/ui/Overlays';
import { TitleScreen } from './game/ui/TitleScreen';
import { TouchControls } from './game/ui/TouchControls';
import { GearButtons, StationShop, TitleMenu } from './game/ui/Menus';
import { view } from './game/fleet';
import { startMusic } from './game/music';
import { getWarStateSnapshot, subscribeWarState, type WarStateSnapshot } from './game/warCalls';
import { isForcedLandscape, toStageDelta } from './game/viewport';

function tryLockLandscape(): void {
  const orientation = window.screen?.orientation as
    | (ScreenOrientation & { lock?: (mode: string) => Promise<void> })
    | undefined;
  orientation?.lock?.('landscape')?.catch(() => {
    /* Browser may require fullscreen or disallow orientation lock */
  });
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<LastArkEngine | null>(null);
  const [snap, setSnap] = useState<GameSnapshot | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [forcedLandscape, setForcedLandscape] = useState(() => isForcedLandscape());
  const [war, setWar] = useState<WarStateSnapshot>(() => getWarStateSnapshot());

  const [, setViewTick] = useState(0);

  useEffect(() => {
    const unsub = subscribeWarState(() => setWar(getWarStateSnapshot()));
    return () => { unsub(); };
  }, []);

  useEffect(() => {
    const updateOrientation = () => {
      setForcedLandscape(isForcedLandscape());
    };
    const onFirstTouch = () => {
      if (window.matchMedia('(pointer: coarse)').matches) {
        tryLockLandscape();
      }
    };
    const back = () => {
      const e = engineRef.current;
      setDrawerOpen(false);
      e?.undock();
      e?.toTitle();
    };
    // Ensure smooth finger scrolling inside .game-scroll panels when stage is CSS-rotated 90deg CW
    let scrollEl: HTMLElement | null = null;
    let lastClientX = 0;
    let lastClientY = 0;
    const onTouchStart = (e: TouchEvent) => {
      if (!isForcedLandscape() || e.touches.length !== 1) return;
      const target = e.target as HTMLElement | null;
      scrollEl = target?.closest('.game-scroll') as HTMLElement | null;
      if (!scrollEl) return;
      lastClientX = e.touches[0].clientX;
      lastClientY = e.touches[0].clientY;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!scrollEl || !isForcedLandscape() || e.touches.length !== 1) return;
      const cx = e.touches[0].clientX;
      const cy = e.touches[0].clientY;
      const { dy } = toStageDelta(cx - lastClientX, cy - lastClientY);
      lastClientX = cx;
      lastClientY = cy;
      if (Math.abs(dy) > 0.5 && scrollEl.scrollHeight > scrollEl.clientHeight) {
        scrollEl.scrollTop -= dy * 1.15;
        e.preventDefault();
      }
    };
    const onTouchEnd = () => { scrollEl = null; };

    window.addEventListener('resize', updateOrientation);
    window.addEventListener('orientationchange', updateOrientation);
    window.addEventListener('pointerdown', onFirstTouch, { once: true });
    window.addEventListener('pointerdown', startMusic);
    window.addEventListener('hw-back', back);
    document.addEventListener('touchstart', onTouchStart, { passive: true });
    document.addEventListener('touchmove', onTouchMove, { passive: false });
    document.addEventListener('touchend', onTouchEnd, { passive: true });
    document.addEventListener('touchcancel', onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener('resize', updateOrientation);
      window.removeEventListener('orientationchange', updateOrientation);
      window.removeEventListener('pointerdown', onFirstTouch);
      window.removeEventListener('pointerdown', startMusic);
      window.removeEventListener('hw-back', back);
      document.removeEventListener('touchstart', onTouchStart);
      document.removeEventListener('touchmove', onTouchMove);
      document.removeEventListener('touchend', onTouchEnd);
      document.removeEventListener('touchcancel', onTouchEnd);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new LastArkEngine(
      canvas,
      (nextSnap) => setSnap(nextSnap),
      () => setDrawerOpen((prev) => !prev)
    );
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const engine = engineRef.current;

  return (
    <div className={`landscape-stage${forcedLandscape ? ' landscape-forced' : ''}`}>
      {/* Isolated 60fps Canvas */}
      <canvas ref={canvasRef} className="block h-full w-full" />

      {snap?.mode === 'TITLE' && engine && (
        <TitleScreen
          saveExists={snap.saveExists}
          onStartNew={() => engine.startNewGame()}
          onContinue={() => void engine.continueGame()}
        />
      )}

      {snap?.mode === 'TITLE' && engine && <TitleMenu engine={engine} muted={snap.muted} />}

      {snap && snap.mode !== 'TITLE' && engine && (
        <>
          <StationShop engine={engine} />
          {!snap.activeModal && (
            <GearButtons
              key={snap.mode}
              engine={engine}
              mode={snap.mode}
              roomId={snap.currentRoomId}
            />
          )}
          {snap.mode === 'SPACE' && !snap.activeModal && war.incomingCall && (
            <div className="absolute left-1/2 top-[94px] z-30 flex -translate-x-1/2 flex-wrap items-center gap-2 rounded-lg border-2 border-rose-400 bg-[#1a0a14]/95 px-3.5 py-2 text-xs text-white shadow-2xl">
              <div className="min-w-0">
                <p className="font-mono text-[10px] font-bold text-rose-300">
                  INCOMING ALLY CALL · {war.incomingCall.caller}
                </p>
                <p className="text-[11px] font-semibold text-white">
                  {war.incomingCall.title} (+{war.incomingCall.rewardCrystal} Cry)
                </p>
              </div>
              <button
                className="cursor-pointer rounded bg-emerald-500 px-3 py-1 text-[11px] font-extrabold text-[#04120c] hover:bg-emerald-400"
                onClick={() => engine.answerWarCall()}
              >
                ANSWER
              </button>
              <button
                className="cursor-pointer rounded border border-slate-500 px-2 py-1 text-[11px] text-slate-300 hover:bg-slate-800"
                onClick={() => engine.declineWarCall()}
              >
                Skip
              </button>
            </div>
          )}
          {snap.mode === 'SPACE' && !snap.activeModal && war.activeWar && (
            <div className="pointer-events-none absolute left-1/2 top-[94px] z-20 -translate-x-1/2 rounded-md border border-rose-400/80 bg-[#1a0a14]/90 px-3 py-1 font-mono text-[11px] font-bold text-rose-200 shadow-lg">
              WAR W{war.activeWar.wave}/{war.activeWar.maxWaves} · ALLIES {war.alliesAlive} · ENEMIES {war.enemiesRemaining}
            </div>
          )}
          <GameHUD
            snap={snap}
            onOpenModal={(m) => engine.setModal(m)}
            onToggleMute={() => engine.toggleMute()}
            onToggleFps={() => engine.toggleFps()}
            onToggleDrawer={() => setDrawerOpen((prev) => !prev)}
            onToggleSpace={() => {
              if (snap.mode === 'SPACE') engine.returnToShip();
              else engine.launchSpaceFlight();
            }}
            onExitToPlanet={() => engine.exitToPlanetSurface()}
            onStartTakeoff={() => engine.startTakeoff()}
          />

          {(snap.mode === 'SHIP' || snap.mode === 'PLANET') && !snap.activeModal && (
            <button
              className="absolute bottom-28 right-5 z-20 h-16 w-16 touch-none select-none rounded-full border-2 border-rose-300 bg-rose-600/80 text-sm font-bold text-white"
              onPointerDown={() => engine.fireLaser()}
            >
              FIRE
            </button>
          )}
          {(snap.mode === 'SHIP' || snap.mode === 'PLANET') && !snap.activeModal && (
            <button
              className="absolute bottom-28 right-24 z-20 h-12 w-12 touch-none select-none rounded-full border-2 border-sky-300 bg-sky-700/80 text-[10px] font-bold text-white"
              onPointerDown={() => engine.jump()}
            >
              JUMP
            </button>
          )}
          <TouchControls
            mode={snap.mode}
            prompt={snap.interactPrompt}
            hideSpaceActions={Boolean(snap.activeModal)}
            viewFirst={view.first}
            showWarCall={!war.activeWar && !war.incomingCall}
            onMove={(x, y) => engine.setJoystick(x, y)}
            onInteractDown={() => engine.setInteractHeld(true)}
            onInteractUp={() => engine.setInteractHeld(false)}
            onDeployBeacon={() => engine.deployBeacon()}
            onFireDown={() => engine.setSpaceFireHeld(true)}
            onFireUp={() => engine.setSpaceFireHeld(false)}
            onPlasma={() => engine.firePlasmaCannon()}
            onBoostDown={() => engine.setSpaceBoostHeld(true)}
            onBoostUp={() => engine.setSpaceBoostHeld(false)}
            onToggleView={() => {
              view.first = !view.first;
              setViewTick((n) => n + 1);
            }}
            onRequestWarCall={() => engine.requestWarCall()}
          />

          <AetherDrawer
            open={drawerOpen}
            messages={snap.chatMessages}
            onClose={() => setDrawerOpen(false)}
            onQuickAction={(qa) => engine.triggerQuickAction(qa)}
            onSendMessage={(msg) => void engine.sendChatMessage(msg)}
          />

          {snap.activeModal === 'EVENTS_QUESTS' && (
            <EventsQuestsModal
              snap={snap}
              onClose={() => engine.setModal(null)}
              onResolveChoice={(choiceId) =>
                engine.resolveActiveEventChoice(choiceId)
              }
              onClaimQuest={(questId) => engine.claimQuestReward(questId)}
              onScanAnomaly={() => engine.triggerTestAnomaly()}
            />
          )}

          <Overlays
            snap={snap}
            onClose={() => engine.setModal(null)}
            onScanPlanet={(id) => engine.scanPlanet(id)}
            onWarpPlanet={(id) => engine.warpToPlanet(id)}
            onLandPlanet={() => engine.landOnCurrentPlanet()}
            onReturnShip={() => engine.returnToShip()}
            onLaunchSpace={() => engine.launchSpaceFlight()}
            onExitToPlanet={() => engine.exitToPlanetSurface()}
            onStartTakeoff={() => engine.startTakeoff()}
            onCraft={(id) => engine.craftRecipe(id)}
            onToggleRoomPower={(id) => engine.toggleRoomPower(id)}
            onAdjustPower={(d) => engine.adjustPowerAllocation(d)}
            onPlantSeed={(id) => engine.plantSeed(id)}
            onWaterPlot={(id) => engine.waterPlot(id)}
            onHarvestPlot={(id) => engine.harvestPlot(id)}
            onRestMedbay={() => engine.restInMedbay()}
            onSaveNow={() => engine.saveNow()}
            onRenameCat={(name) => engine.renameCat(name)}
            onTogglePurr={() => engine.toggleCatPurr()}
            onCompleteRepairMiniGame={() => engine.completeEngineRepairMiniGame()}
            onResetGame={() => void engine.resetSave()}
            onOpenModal={(m) => engine.setModal(m)}
            onSpendCrystals={(n) => engine.spendCrystals(n)}
          />
        </>
      )}
    </div>
  );
}
