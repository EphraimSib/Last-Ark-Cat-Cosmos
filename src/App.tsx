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

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<LastArkEngine | null>(null);
  const [snap, setSnap] = useState<GameSnapshot | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [, setViewTick] = useState(0);

  useEffect(() => {
    const back = () => {
      const e = engineRef.current;
      setDrawerOpen(false);
      e?.undock();
      e?.toTitle();
    };
    window.addEventListener('pointerdown', startMusic);
    window.addEventListener('hw-back', back);
    return () => {
      window.removeEventListener('pointerdown', startMusic);
      window.removeEventListener('hw-back', back);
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
    <div className="relative h-full w-full overflow-hidden bg-[#08101f]">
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
          {!snap.activeModal && <GearButtons key={snap.mode} engine={engine} mode={snap.mode} />}
          {snap.mode === 'SPACE' && !snap.activeModal && (
            <button
              style={{ right: 160, bottom: 64 }}
              className="absolute z-20 rounded border border-amber-300 bg-[#0b1426]/90 px-3 py-1.5 text-xs font-bold text-amber-200"
              onClick={() => { view.first = !view.first; setViewTick((n) => n + 1); }}
            >
              VIEW: {view.first ? '1ST' : '3RD'}
            </button>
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
            onMove={(x, y) => engine.setJoystick(x, y)}
            onInteractDown={() => engine.setInteractHeld(true)}
            onInteractUp={() => engine.setInteractHeld(false)}
            onDeployBeacon={() => engine.deployBeacon()}
            onFireDown={() => engine.setSpaceFireHeld(true)}
            onFireUp={() => engine.setSpaceFireHeld(false)}
            onPlasma={() => engine.firePlasmaCannon()}
            onBoostDown={() => engine.setSpaceBoostHeld(true)}
            onBoostUp={() => engine.setSpaceBoostHeld(false)}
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
          />
        </>
      )}
    </div>
  );
}
