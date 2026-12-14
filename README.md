# NOT ENOUGH MEN! — Spawn Menu & No 1000-Man Limit

**A native-styled in-battle Spawn Menu (`F10`) + 10,000-man battle size limit unlocker for *SEND MORE MEN*.**

![2090 English vs 1550 Sparta with Spawn Menu](assets/hero.jpg)

## Features
* **No 1,000-Man Limit:** Lifts the army size cap from `1,000` to **`10,000` men per side** across Custom Battles, sliders, and the Army Editor.
* **In-Battle Spawn Menu (`F10` / `Alt+S`):** Native *SEND MORE MEN* UI style (`Silkscreen`, sharp brass-olive panels), completely hidden when closed.
* **Spawn Directly Under Cursor:** Enable `PLACE: ON` (default) and left-click anywhere on the battlefield to spawn squads right where you point.
* **All Armies & Units:** Pick any side (auto-switches to that side's army first), filter any unit in the game, choose count (`1 / 5 / 10 / 25 / 50 / 100`), formation (`LINE / COL / SQ / SCT`), or hit `RALLY & HEAL SIDE`.
* **Fallback Spawn at Camera (`B`):** Spawn right at the center of the camera anytime.
* **Simplified Chinese:** The Spawn Menu UI, unit names and unit tags are localized to Simplified Chinese, and the game starts in Chinese by default.
* **Performance Pack (`F9` / `Alt+P`):** Optional one-click performance presets (light / extreme), preset details from the game's own graphics settings, an optional "stop replay recording" switch, and Windows "High performance" GPU preference for the game executable. Unit sprites, unit stats and battle rules are untouched.

---

## How to Install (Windows / Steam)

> **Important:** Close **SEND MORE MEN** before installing or uninstalling.

### Option 1 — Easiest (1-Click Auto-Installer)
1. Download **`SMM-NotEnoughMen-AutoInstall.bat`** from the [GitHub](https://github.com/gerasimbodka-stack/send-more-men-not-enough-men/releases/latest/download/SMM-NotEnoughMen-AutoInstall.bat).
2. Save it anywhere (for example, your **Desktop** or **Downloads** folder) and **double-click it**.
3. It automatically downloads the latest release, finds your Steam `SEND MORE MEN` folder, backs up `app.asar.bak`, and installs the mod.
4. Launch **SEND MORE MEN** from Steam!

### Option 2 — Manual Install (ZIP)
1. Download **`Source code (zip)`** from the [**Latest Release**](https://github.com/gerasimbodka-stack/send-more-men-not-enough-men/releases/latest).
2. **Extract the ZIP anywhere outside the game folder** (e.g., Desktop or Downloads — *you do NOT need to unpack it into the Steam folder*).
3. Open the extracted folder and double-click **`install_mod.bat`**.
   * It automatically detects your Steam `SEND MORE MEN` installation, backs up the original `resources\app.asar.bak`, patches `app.asar`, copies the `mods\` folder into the game directory, and sets the Windows "High performance" GPU preference for the game executable.
4. Launch **SEND MORE MEN** from Steam!

---

## Controls
* **`F10`** or **`Alt+S`** — Open / close the Spawn Menu in battle
* **`F9`** or **`Alt+P`** — Open / close the Performance Pack panel
* **`LMB` on ground** (when `PLACE: ON`) — Spawn selected squad under cursor
* **`B`** — Spawn selected squad at camera center

## Performance Pack (`F9`)

The Performance Pack is a normal mod in `mods\perf\`; it changes nothing until you pick a preset and press **Apply & Reload**.
* **Light (温和优化):** turns off cosmetic options through the game's own settings: shadows, weather, depth blur, and sets gore to low (blood colour stays normal). Units, unit sprites and battle rules are unchanged.
* **Extreme (极致性能):** also locks quality to LOWEST, render scale to 75%, frame cap to unlimited, and stops replay recording. The panel warns that the game may run slower to simulate a huge battle and replays may not be saved while this is active.
* **Reset to defaults (恢复游戏默认):** removes the mod's saved graphics overrides.
* The panel shows the live FPS, simulation ms, draw ms, unit count and visible count for reference.

Under huge battles (several thousand units) CPU simulation is the bottleneck; the pack also includes behavior-preserving CPU optimizations (faster morale-neighbour query, inlined unit checks, optional replay-recording skip).

## Updating & Uninstalling
* **Updating:** Close the game and rerun the auto-installer to download and install the latest published release.
* **Uninstall / Restore Vanilla:** Run **`uninstall_mod.bat`** (or in Steam: *Properties → Installed Files → Verify integrity of game files*).
* **Compatibility error after a game update:** Rerun the auto-installer. If the error persists, report it with the game build and installer output.
