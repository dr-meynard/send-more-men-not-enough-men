# NOT ENOUGH MEN! — Spawn Menu, Performance Pack & Map Cleanup (F10)

**A native-styled in-battle menu (`F10`) with Spawn, Performance and Cleanup tabs + 10,000-man battle size support for *SEND MORE MEN*.**

Based on the mod by gerasimbodka-stack. This version adds:

* **Sprite-atlas fix (high unit counts):** The unit sprite atlas is widened (2048→4096 px, 21→42 cells per row; 7,140 cells on 16K-texture GPUs) and atlas cells are only allocated for units inside the camera frustum and freed when they leave it. Units past the old 3,570-cell cap used to become invisible while still fighting; with the fix 6,000+ rendered units were tested with zero missing sprites.
* **Two in-battle menus:** `F10` (`Alt+S`) opens the **spawn menu**; `F9` (`Alt+P`) opens the **perf + cleanup menu** (tabs 性能 / 清理). Both use the game's UI style (Silkscreen, sharp brass-olive panels); opening one closes the other.
* **Spawn menu (F10):** pick side and army, filter units, choose count (`1 / 5 / 10 / 25 / 50 / 100`) and formation (`LINE / COL / SQ / SCT`), left-click the ground to spawn (`PLACE: ON`), `B` spawns at the camera, `RALLY & HEAL SIDE` heals your side.
* **Perf tab (F9 → 性能):** shows GPU string and live FPS / sim ms / draw ms / unit count / visible count. Presets *Light* (温和优化) and *Extreme* (极致性能) write the game's own settings (`lv-quality`, `lv-rscale`, `smm-shadows`, `smm-weather`, `smm-tilt`, `smm-gore`, `smm-blood`, `smm-vision`, `smm-fpscap`), a replay-recording switch (`smm-perf-noreplay`, applied immediately) and *Reset to defaults*. **Apply & Reload** reloads the page (returns to the title screen; an ongoing battle ends).
* **Cleanup tab (F9 → 清理):** per-kind auto-remove timers (seconds, `0` = off, applied immediately) and one-click Clear buttons for **corpses**, **vehicle wrecks**, **dropped weapons**, **limbs/scraps**, and **ground blood** (one-click ground reset works on standard, single-buffer and big maps). A corpse that can revive (zombie / infected / vampire / necromancer target) is always left for the game; each kind has a live count. Config is stored in `smm-clean-cfg`.
* **CPU optimizations (behaviour-preserving):** morale update reuses one spatial query instead of two, hover/glide predicates are inlined, and replay keyframe recording can be skipped from the Perf tab. Combined with a Windows "High performance" GPU preference set for `SendMoreMen.exe` by the installer.
* **Simplified Chinese:** menu UI, unit names and unit tags are Chinese; the game starts in Simplified Chinese (`pick:"zh-CN"`).

Unit sprites, unit stats and battle rules are not changed by the Perf/Cleanup tabs.

---

## Install / Uninstall (Windows / Steam)

> Close **SEND MORE MEN** before installing or uninstalling.

* **Install:** extract this repository anywhere outside the game folder and run **`install_mod.bat`**. It detects the Steam `SEND MORE MEN` folder, backs up the original `resources\app.asar` to `app.asar.bak`, patches `app.asar`, copies `mods\` into the game folder, and sets the Windows "High performance" GPU preference for `SendMoreMen.exe`.
* **Manual:** run `powershell -NoProfile -ExecutionPolicy Bypass -File installer\patch_asar.ps1 -GameDir "E:\SteamLibrary\steamapps\common\SEND MORE MEN"`.
* **Uninstall:** run **`uninstall_mod.bat`** (restores `app.asar.bak`, removes `mods\` and the GPU preference). Or in Steam: *Properties → Installed Files → Verify integrity of game files*.
* The upstream one-click release installer downloads the upstream release, which does not include these changes; use the source archive from this branch instead.
* **After a game update:** rerun `install_mod.bat`.

## Controls

* **`F10`** or **`Alt+S`** — open / close the spawn menu
* **`F9`** or **`Alt+P`** — open / close the perf + cleanup menu (性能 / 清理 tabs)
* **`Esc`** — close the menu
* **`LMB` on ground** (spawn menu, `PLACE: ON`) — spawn the selected squad under the cursor
* **`B`** (spawn menu open) — spawn the selected squad at the camera center

The game installs window-level `keydown` capture listeners that swallow keys such as F10 before a late mod listener runs; the patched `index.html` installs a tiny early capture listener that forwards keys to the menu mod, so `F10`/`Alt+S`/`Esc`/`B` always work.

## Files

* `mods/loader.js` — lightweight mod loader (reads `mods/manifest.json`, calls each mod's `init`, runs `stepHooks` from `window.__smmOnStep`).
* `mods/spawn-menu/index.js` — F10 spawn menu (Chinese labels); exposes `window.__smmMenu`.
* `mods/toolbox/index.js` — F9 menu with Perf + Cleanup tabs; exposes `window.__smmToolboxAPI`.
* `mods/perf/index.js` — Performance Pack settings API; exposes `window.__smmPerfAPI` and `window.__smmPerf`.
* `mods/cleanup/index.js` — timed / one-click map cleanup; exposes `window.__smmCleanupAPI`.
* `installer/patch_asar.ps1` — installer/patcher (atlas fix, menu bridge, cleanup helpers, key hook, Chinese default).
