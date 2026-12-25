## 1.0.6

- Dusk megacity skyline with fog and glow.
- New mech enemy art, riot guards, Sunlance starfighter and Crimson sentinel outfit.
- Asset manifest and loader.
- Workflow renamed to android-build.yml.

# Changelog

## [1.0.0] - 2026-12-24

### Added
- **Ship Interior (`Ark-7`)**: Multi-room side-view cutaway with 3 starter rooms (Bridge, AI Core, Medbay/Quarters) and 4 buildable rooms (Hydroponics, Workshop, Cargo/Xenobiology, Engine Room), auto-opening hatches with hiss audio, vertical ladders, power draw/overdraw system, and damage sparks.
- **Companion Cat (`Mochi`)**: Renameable ship cat with autonomous BFS room pathfinding and state machine (`WANDER`, `SLEEP`, `FOLLOW`, `ALERT`, `UNRESPONSIVE`).
- **Offline AI (`AETHER`)**: Deterministic planet briefings, 5 required quick-actions, free-text keyword routing, Earth memory lore engine (`lore.json`), and optional OpenAI-compatible `LLMProvider` hook.
- **Planetary Exploration**: 3 sectors × 5 seeded planets across 6 biomes, harvestable mineral/crystal/shard/flora nodes, alien creature state machines (grazer/scout/territorial with windup telegraphs), hold-to-scan Codex updates, and Tier 1/2 deployable oxygen & defense beacons.
- **Event Manager & Quest System**: Random space anomalies, stranded NPC distress calls with branching choices/costs/rewards, and multi-stage exploratory missions tracked in the Comms & Quests panel.
- **Audio & Persistence**: Procedural Web Audio API synthesizer with persistent mute preference and IndexedDB (`idb`) + `localStorage` fallback save system (`saveVersion: 1`).
- **Android & CI**: Capacitor 6 config (`capacitor.config.ts`), base Android Gradle manifests, and GitHub Actions APK build workflow (`.github/workflows/build-apk.yml`).
