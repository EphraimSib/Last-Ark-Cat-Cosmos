# Last Ark: Cat & Cosmos

You are the last human survivor escaping Earth seconds before core detonation aboard the modular starship **Ark-7** with your companion cat **Mochi**. Traverse three procedural sectors, scan alien worlds and fauna, expand your ship room by room, consult your offline onboard AI **AETHER**, and respond to deep-space anomalies, stranded NPC distress calls, and multi-stage exploratory missions.

![Last Ark Cockpit Preview](public/assets/aistudio/da6f353375b579e44a009b1b3845aa1b_606a5e51.gif)

---

## 1. Download the Android APK

Pushing to `main` (or manually running **Build Android Debug APK**) builds an APK artifact in GitHub Actions. To publish an APK on a GitHub Release, push a version tag such as `v1.0.1`; after the build succeeds, the workflow creates the release and attaches `app-debug.apk`.

To download a build artifact, open the repository's **Actions** tab, select the successful workflow run, and download **`last-ark-cat-cosmos-debug`**. Unzip it and install `app-debug.apk` on an Android device (API 24+), allowing installation from unknown apps when prompted.

---

## 2. Run Locally (Web Preview)

```bash
npm install
npm run dev
```

Open `http://localhost:3000` (or the port reported by Vite).

To type-check and build production assets:

```bash
npm run lint
npm run build
```

To generate and build the Capacitor Android project locally (requires Android SDK 36 & Java 21):

```bash
mv android android-template
npx cap add android
npm run cap:sync
npm run android:build
```

---

## 3. Customize AI Responses & Optional LLM Hook

- **Lore & personality lines**: Edit `src/data/lore.json` to add Earth memories, ship logs, greeting lines, fallback text, or cat remarks.
- **Briefing templates & keyword routing**: Edit `src/game/ai/aether.ts` (`generatePlanetBriefing`, `runQuickAction`, and `respondToText`).
- **Optional OpenAI-compatible provider**: The game works **100% offline** by default via `OfflineProvider` in `src/game/ai/providers.ts`. To enable an external LLM endpoint at build time, set:
  ```env
  VITE_LLM_ENDPOINT=https://your-endpoint.example/v1/chat/completions
  VITE_LLM_KEY=your_api_key
  ```
  If either variable is omitted, `OfflineProvider` is used automatically.

---

## 4. Enable Release Signing via GitHub Secrets

To have `.github/workflows/build-apk.yml` automatically build a signed release APK, add these four repository secrets under **Settings → Secrets and variables → Actions**:

| Secret Name | Description |
| :--- | :--- |
| `KEYSTORE_BASE64` | Base64-encoded `.jks`/`.keystore` file |
| `KEYSTORE_PASSWORD` | Password for the keystore |
| `KEY_ALIAS` | Alias name for the signing key |
| `KEY_PASSWORD` | Password for the signing key |

Generate a keystore locally:

```bash
keytool -genkey -v -keystore release.keystore -alias lastark -keyalg RSA -keysize 2048 -validity 10000
base64 -w 0 release.keystore
```

---

## 5. Controls Reference

| Action | Touch (Mobile) | Keyboard (Desktop) |
| :--- | :--- | :--- |
| Move ship / planet | Virtual Left Joystick | `W` `A` `S` `D` or Arrow Keys |
| Interact / Harvest / Pet / Hold Scan | Bottom-right Interact button | `E` or `Space` |
| Deploy Safe-Zone Beacon (Planet) | `Beacon (B)` button | `B` |
| Open Star Map | Top HUD `Map` button | `M` |
| Open Room Map & Power Grid | Top HUD `Ship` button | `Tab` |
| Open Events, Distress Calls & Quests | Top HUD `Quests` / `Signal!` button | `J` |
| Open AETHER AI Drawer | Right-edge `AETHER` tab | `Enter` |
| Close open panel | `X` button | `Esc` |

---

## 6. Architecture Overview

- `src/App.tsx`: Thin React shell mounting the isolated 60fps `<canvas>` simulation and thin HUD/drawer/modal layers.
- `src/game/engine.ts`: Fixed-clamped-delta (`dt <= 0.05`) loop, input handling, ship traversal, cat pathfinding AI, planet surface exploration, outpost beacons, and quest/event triggers.
- `src/game/render/renderer.ts`: Procedural 2D canvas renderer for Ark-7 cutaway rooms, consoles, grow-lights, animated pistons, Mochi animations, biome parallax skies, flora, aliens, and particles.
- `src/game/ship/layout.ts`: Grid layout, BFS room pathfinding, adjacent airlock logic, and power draw calculation.
- `src/game/planet/generator.ts`: Deterministic seeded galaxy (3 sectors × 5 planets) and surface generator across 6 biomes (`Oceanic`, `Fungal`, `Crystalline`, `Ash`, `Amber Jungle`, `Frozen`).
- `src/game/events/eventManager.ts`: Random space anomalies, stranded NPC distress calls with branching choices, and multi-stage exploratory missions with claimable rewards.
- `src/game/ai/`: Offline deterministic engine (`aether.ts`) and swappable `LLMProvider` interface (`providers.ts`).
- `src/game/audio/sound.ts`: Zero-asset procedural Web Audio API synth (engine hum, airlock hiss, scan chirp, UI click, harvest, warp, cat purr/meow, quest chime).
- `src/game/save/storage.ts`: IndexedDB persistence via `idb` with automatic `localStorage` fallback and corruption recovery (`saveVersion: 1`).
- `src/data/`: `lore.json`, `blueprints.ts`, and `species.ts`.

---

## 7. Troubleshooting

- **Gradle version mismatch**: Ensure Java 17 (Temurin) is active (`java -version`). Clear `~/.gradle/caches` if stale plugins fail.
- **Android SDK not found**: Set `ANDROID_HOME` or install `platforms;android-34` and `build-tools;34.0.0`.
- **`npx cap sync android` fails**: Make sure `npm run build` created `dist/` first, and `capacitor.config.ts` points `webDir` to `dist`.
- **"App not installed" on device**: Uninstall older builds signed with a different debug key before installing the new APK.

---

## 8. Known Limitations

- The checked-in `android/` directory contains only base configuration templates. The APK workflow regenerates it from Capacitor configuration before building; locally, generate a complete project with `npx cap add android` before syncing or building.
- The root workspace hosts the Vite app directly so it launches cleanly in browser previews without changing working directory.
