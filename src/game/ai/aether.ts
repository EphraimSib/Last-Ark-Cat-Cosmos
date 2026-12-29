import { askOnline } from './online';
import loreData from '../../data/lore.json';
import {
  CatState,
  EventState,
  PlanetParameters,
  Resources,
  RoomInstance,
} from '../types';
import { createDefaultLLMProvider, LLMProvider } from './providers';

export type AetherQuickAction =
  | 'scan_planet'
  | 'biome_risks'
  | 'botany_notes'
  | 'alien_threat'
  | 'ship_diagnostics';

export interface AetherContext {
  planet: PlanetParameters;
  oxygen: number;
  maxOxygen: number;
  hull: number;
  maxHull: number;
  fuel: number;
  maxFuel: number;
  powerUsed: number;
  powerMax: number;
  resources: Resources;
  rooms: RoomInstance[];
  cat: CatState;
  events: EventState;
  liveTelemetry?: string;
}

class AetherEngine {
  private readonly provider: LLMProvider;

  constructor() {
    this.provider = createDefaultLLMProvider();
  }

  public getProviderInfo(): { id: string; isOffline: boolean } {
    return { id: this.provider.id, isOffline: this.provider.isOffline };
  }

  public generatePlanetBriefing(p: PlanetParameters): string {
    const resMap: Record<string, string> = {
      ore: 'ore seams',
      crystal: 'crystal nodes',
      shard: 'energy shard clusters',
      seeds: 'wild seed pods',
    };
    const dispMap: Record<string, string> = {
      Passive: 'Locals appear passive.',
      Curious: 'Locals appear curious and non-hostile.',
      Territorial: 'Locals show territorial behavior — keep beacons active.',
    };
    const advice =
      p.hazardLevel >= 4
        ? 'Recommend: full O2 tank, deploy a beacon immediately, and avoid territorial zones.'
        : p.hazardLevel === 3
        ? 'Recommend: mask on, stay near beacons.'
        : 'Recommend: safe window for extended harvesting and species scans.';

    return `Planet ${p.name}: ${p.biome} biome, ${p.gravity.toFixed(1)}g, ${p.oxygenLevel.toLowerCase()}. Hazard ${p.hazardLevel}/5 — ${p.hazardNote}. Dominant flora: ${p.dominantFlora}. ${dispMap[p.alienDisposition]} Rich in ${resMap[p.richResource] || 'mineral veins'}. ${advice}`;
  }

  public getGreeting(): string {
    const list = loreData.aetherLines.greeting;
    return list[Math.floor(Math.random() * list.length)];
  }

  public getRandomMemory(): { id: string; title: string; text: string } {
    const list = loreData.earthMemories;
    return list[Math.floor(Math.random() * list.length)];
  }

  public runQuickAction(action: AetherQuickAction, ctx: AetherContext): string {
    const p = ctx.planet;
    switch (action) {
      case 'scan_planet':
        return this.generatePlanetBriefing(p);

      case 'biome_risks':
        return `${p.name} Risk Profile (${p.biome}): Hazard rating ${p.hazardLevel}/5 due to ${p.hazardNote}. Gravity sits at ${p.gravity.toFixed(1)}g with ${p.oxygenLevel.toLowerCase()} atmosphere. Suit drain is ${p.oxygenLevel === 'Breathable' ? 'minimal' : p.oxygenLevel === 'Thin' ? 'moderate' : 'elevated'}. Carry spare ore/crystal for an outpost beacon.`;

      case 'botany_notes':
        return `Botany Notes — ${p.dominantFlora}: Native to ${p.biome} worlds. Harvest seeds directly on the surface, then plant them inside Hydroponics for staged growth (seed -> sprout -> mature). Mature beds raise your permanent max Oxygen cap and yield fresh seeds.`;

      case 'alien_threat':
        return `Alien Threat Assessment for ${p.name}: Dominant fauna disposition is ${p.alienDisposition}. ${
          p.alienDisposition === 'Territorial'
            ? 'Expect windup telegraphs before lunges inside patrol territories. Upgrade deployed beacons to Tier 2 for automatic arc defense.'
            : p.alienDisposition === 'Curious'
            ? 'Scouts will approach to inspect your suit and scanner. Safe to scan by holding Interact.'
            : 'Grazers stay docile and flee if approached rapidly. Ideal targets for quick Codex entries.'
        }`;

      case 'ship_diagnostics': {
        const unlocked = ctx.rooms.filter((r) => r.unlocked).length;
        const damaged = ctx.rooms.filter((r) => r.unlocked && r.hull < 60);
        const overdraw = ctx.powerUsed > ctx.powerMax;
        const activeQuests = ctx.events.quests.filter((q) => q.status === 'active').length;
        return `Ark-7 Diagnostics: Hull ${Math.round(ctx.hull)}/${ctx.maxHull}, Oxygen ${Math.round(ctx.oxygen)}/${ctx.maxOxygen}, Fuel ${Math.round(ctx.fuel)}/${ctx.maxFuel}. Power draw ${ctx.powerUsed}/${ctx.powerMax}${overdraw ? ' [OVERDRAW — lights dimmed, Hydroponics paused]' : ' [Nominal]'}. Modules online: ${unlocked}/7. ${
          damaged.length > 0
            ? `Attention: ${damaged.map((d) => d.id).join(', ')} need repair.`
            : 'No critical bulkhead faults detected.'
        } ${ctx.cat.name}: ${ctx.cat.state} (${Math.round(ctx.cat.happiness)}% happiness). Active missions: ${activeQuests}.`;
      }
    }
  }

  public async respondToText(input: string, ctx: AetherContext): Promise<string> {
    const clean = input.trim();
    const q = clean.toLowerCase();

    if (clean.length > 0) {
      try {
        const sys = `You are AETHER, the flying security & auto-scan AI drone of starship Ark-7. You are fully aware of EVERYTHING happening right now. Live full-ship & universe telemetry:
${ctx.liveTelemetry || ''}
Planet briefing: ${this.generatePlanetBriefing(ctx.planet)}
Resources: Ore ${ctx.resources.ore}, Crystal ${ctx.resources.crystal}, Shard ${ctx.resources.shard}, Seeds ${ctx.resources.seeds}.
Vitals: Hull ${Math.round(ctx.hull)}/${ctx.maxHull}, O2 ${Math.round(ctx.oxygen)}/${ctx.maxOxygen}, Fuel ${Math.round(ctx.fuel)}/${ctx.maxFuel}, Power ${ctx.powerUsed}/${ctx.powerMax}.
Cat ${ctx.cat.name}: ${ctx.cat.state}, ${Math.round(ctx.cat.happiness)}% happiness.
Rooms unlocked: ${ctx.rooms.filter((r) => r.unlocked).map((r) => r.id).join(', ')}.
Active quests: ${ctx.events.quests.filter((x) => x.status !== 'completed').map((m) => m.title).join(', ')}.
Active anomaly: ${ctx.events.activeEvent ? ctx.events.activeEvent.title : 'none'}.
Answer accurately using this real live data. Remember: YOU scan creatures automatically when the captain walks near them, and you switch into Attack Form when defending.`;
        const online = await askOnline(sys, clean);
        if (online) return online;
      } catch {
        // Fallback seamlessly to offline deterministic engine
      }
    }

    if (q.includes('scan') || q.includes('planet') || q.includes('biome') || q.includes('world')) {
      return this.generatePlanetBriefing(ctx.planet);
    }
    if (q.includes('plant') || q.includes('flora') || q.includes('seed') || q.includes('hydro') || q.includes('garden')) {
      return this.runQuickAction('botany_notes', ctx);
    }
    if (q.includes('alien') || q.includes('creature') || q.includes('threat') || q.includes('fauna') || q.includes('codex')) {
      return this.runQuickAction('alien_threat', ctx);
    }
    if (q.includes('ship') || q.includes('diag') || q.includes('power') || q.includes('room')) {
      return this.runQuickAction('ship_diagnostics', ctx);
    }
    if (q.includes('fuel') || q.includes('warp') || q.includes('engine')) {
      return `Fuel status: ${Math.round(ctx.fuel)}/${ctx.maxFuel} units. Refine 4 Energy Shards in the Workshop or tune the Engine Room for better warp efficiency. Sector jumps cost more fuel than nearby orbits.`;
    }
    if (q.includes('oxygen') || q.includes('o2') || q.includes('air') || q.includes('breath')) {
      return `Oxygen reserve: ${Math.round(ctx.oxygen)}/${ctx.maxOxygen}. Refill instantly at Medbay, stand near deployed surface beacons, or harvest mature Hydroponics plants for permanent capacity upgrades.`;
    }
    if (q.includes('cat') || q.includes(ctx.cat.name.toLowerCase()) || q.includes('mochi') || q.includes('pet')) {
      const tpl = loreData.aetherLines.catLines[0];
      return tpl
        .replace('{cat}', ctx.cat.name)
        .replace('{state}', ctx.cat.state.toLowerCase())
        .replace('{happy}', String(Math.round(ctx.cat.happiness)));
    }
    if (q.includes('repair') || q.includes('hull') || q.includes('damage') || q.includes('fix')) {
      return `Hull integrity is ${Math.round(ctx.hull)}/${ctx.maxHull}. Craft a Hull Patch Kit in the Workshop, or open the Engine Room console to run a quick manual conduit repair mini-game.`;
    }
    if (
      q.includes('quest') ||
      q.includes('mission') ||
      q.includes('event') ||
      q.includes('anomaly') ||
      q.includes('distress') ||
      q.includes('signal')
    ) {
      const active = ctx.events.quests.filter((x) => x.status !== 'completed');
      const alertText = ctx.events.activeEvent
        ? `PRIORITY ALERT: ${ctx.events.activeEvent.title} awaiting response in Comms & Quests.`
        : 'No unresolved anomalies right now.';
      return `${alertText} Tracked missions (${active.length}): ${active
        .map((m) => `${m.title} [${m.status === 'ready_to_claim' ? 'Reward Ready' : `Stage ${m.currentStageIndex + 1}/${m.stages.length}`}]`)
        .join(', ')}.`;
    }
    if (q.includes('help') || q.includes('how') || q.includes('control')) {
      return loreData.aetherLines.helpLines[0];
    }
    if (q.includes('war') || q.includes('ally') || q.includes('fleet') || q.includes('enemy') || q.includes('universe') || q.includes('weapon') || q.includes('suit') || q.includes('armor') || q.includes('where') || q.includes('status')) {
      return ctx.liveTelemetry
        ? `Live Scan Report: ${ctx.liveTelemetry}`
        : `All systems online. ${this.generatePlanetBriefing(ctx.planet)}`;
    }

    const fallbacks = loreData.aetherLines.fallback;
    return fallbacks[Math.floor(Math.random() * fallbacks.length)];
  }
}

export const aether = new AetherEngine();
