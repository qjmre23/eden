# Eden Novel — Deep Validation & Production Readiness Report

**Date:** 2026-05-11  
**Scope:** Flutter project `eden_novel/` (Android-first). Static review only — **no Flutter/Dart/Android SDK/Gradle** was available in this environment to compile or run tests.

---

## 1. Executive summary

The codebase is a **real Flutter + Dart Android app** (not Expo/React Native). **All LLM inference is local** via `llamadart` + on-disk GGUF paths; **Dio** is used only for **downloading** the model, not for inference. **SQLite + bundled `.preset` files** drive orchestration; presets remain **placeholder text** by design and are loaded **dynamically** from the asset manifest.

This pass **fixed** several issues that would have caused **compile failures**, **wrong routing**, **preset collisions**, **invalid portrait rendering**, **weak Ask Eden context**, and **incorrect world-state validation**. Remaining gaps are mainly **gameplay depth** (timeline clone, skill persistence, rich markup) and **build tooling** you will generate locally with Flutter.

---

## 2. Fixes applied (this audit)

| Area | Issue | Resolution |
|------|--------|--------------|
| **Orchestration** | `ParsedScene` type used without a resolving import | Rely on `narrative_parser.dart` re-export of `tag_parser.dart`; removed duplicate import. |
| **Orchestration** | Preset stack used basename-only filenames | `OrchestrationPresets.sceneStack()` now uses **folder-qualified** paths (e.g. `orchestration/orchestration_core.preset`). |
| **PresetManager** | Same basename in different folders overwrote entries | Store by **full asset key**; `resolve()` accepts qualified paths and disambiguates basenames with logging. |
| **SQLite** | `ON DELETE CASCADE` ineffective if foreign keys off | `database_helper.dart`: `onConfigure` → `PRAGMA foreign_keys = ON`. |
| **World state** | Missing row defaulted genre to `zombie` | `WorldStateService.load()` reads **`novels.genre`** when no `world_state` row. |
| **World state** | Expandable metadata | Added top-level `character_metadata_registry` map in defaults; validation uses it. |
| **Validation** | `forbidden_fields` checked top-level world keys (wrong) | Now validates against **`character_metadata_registry`** keys only. |
| **Orchestration** | Invalid registry cleared but not persisted | On validation failure, **saves** cleaned world state via `WorldStateService.save`. |
| **ModelService** | Raw `generate()` without token cap | Uses `GenerationParams(maxTokens: …)` per llamadart API. |
| **Routes / first launch** | Guard only read prefs, ignored app-local model | `resolveStoredModelPath()` checks prefs, then **`getApplicationDocumentsDirectory()/models/`**, then external default filename; auto-persists prefs when a fallback file exists. |
| **Model setup** | Only external scan | Added **“Scan app models folder”** for `…/app_flutter/models/*.gguf`. |
| **Settings** | Clear path did not return to setup | Clears prefs and **`context.go('/model-setup')`**. |
| **Portraits / UI** | `Image.asset` / `AssetImage` for filesystem GGUF paths | `EdenPortrait` + `edenPortraitImageProvider()` support **`assets/`** vs **`File`**. |
| **Story UI** | Drawer routes left drawer open; no portrait map | Drawer uses **`Navigator.pop` + `context.push`**; loads **`characters` → uid → portrait_path`** map for bubbles. |
| **Story** | `idx.clamp` type ambiguity | Uses **`dart:math` min/max** for pilot choice index. |
| **Story** | Model path bootstrap | Uses **`resolveStoredModelPath()`** and surfaces load errors. |
| **Story** | `pilot_pause` ignored | Shows a **SnackBar** when `ParsedScene.pilotPause` is set. |
| **Pilot** | Empty choice list | **`pickChoiceIndex`** returns `0` if `choices.isEmpty`. |
| **Ask Eden** | Thin context; model not loaded | Injects **chapters + character_relationships** from SQLite; returns a clear message if **model not loaded**. |
| **Level-up** | `ref.read` in `initState` | **`addPostFrameCallback`** before `_load()`. |
| **Tag parser** | Dead `bufferStart`; choices only same-line | Removed unused var; **multiline choice** regex + **deduped** choices. |
| **Memory → LLM** | Summaries newest-first in prompt | Orchestration joins **`mem.reversed`** for chronological order. |
| **Android manifest** | MANAGE_ALL_FILES intent | Added **`<queries>`** intent for `MANAGE_APP_ALL_FILES_ACCESS_PERMISSION`. |
| **New characters** | `/**new_character:**/` not tied to DB | Orchestration applies **`new_character`** events → **`PortraitService.assignPortrait`** (inserts row + portrait). |

---

## 3. Static architecture audit (pass / notes)

- **Flutter / Dart:** Single app module under `eden_novel/lib` (46 Dart files). **Riverpod** + **GoRouter** wiring is consistent; `presetManagerProvider` is **bootstrapped in `main.dart`** via `overrideWithValue` after `PresetManager.load(rootBundle)`.
- **Local inference:** `ModelService` → `LlamaEngine.generate(..., GenerationParams(maxTokens: …))`. No HTTP in inference path.
- **Presets:** **266** `.preset` files under `eden_novel/presets/` (verified by workspace glob). Loader supports **large future prompts** (plain UTF-8 strings). Expand stacks by editing **`OrchestrationPresets.sceneStack`** (not by hardcoding prompt prose in services).
- **Parsers:** `TagParser` covers the tag set from the product spec; unknown tags **log + skip**. Rich inline markup (`/**bold**/`) records events but **does not yet style** segments (acceptable extension point).
- **SQLite:** 12 tables in `migrations.dart`; foreign keys now **enforced** on open.
- **Genres / assets:** `assets/genres/` tree + READMEs; `pubspec` includes `presets/`, `assets/ui/`, `assets/genres/`.
- **Multi-speaker:** Orchestration prompt explicitly asks for **multiple speakers + narrator**; UI renders **per-segment** bubbles + narrator strip. Further behavior is **preset/model driven**, not hardcoded single-bot.
- **Pilot:** Uses **local model JSON index** only (no `Random`).

---

## 4. Remaining missing systems / partial implementations

These are **expected** for a first vertical slice; plan work after first successful APK:

1. **Timeline branching / override:** UI dialog stub only; **no SQLite clone** of `world_state` / `timelines` fork yet.
2. **Character updates / relationship_update / skill_unlock tags:** Parsed to events; **no full DB writers** yet (beyond `new_character` + portrait).
3. **Skill registry & skill tree DB:** Tables exist; **no seeding** from model JSON into `skill_registry` / `skill_tree_nodes` in UI flow.
4. **Level-up from model JSON:** Overlay is generic stat allocation; **no parser hook** yet for `/**level_up:true**/` → structured JSON from model → overlay fields.
5. **Inventory / world live editors:** Read-mostly panels; **no in-app mutation** from UI.
6. **Streaming bubbles:** `ModelService.completeStream` exists; **StoryScreen** still uses **atomic** `complete()` for scenes.
7. **Environment naming automation:** World JSON supports `established_locations`; **no dedicated service** yet to enforce uniqueness beyond prompts.
8. **`presets_registry` table:** Unused; could store hashes / versions when you add preset hot-reload.
9. **Gradle wrapper binaries:** Repo has `gradle-wrapper.properties` but **not** a checked-in `gradlew` / `gradle-wrapper.jar` — **Flutter tooling normally generates/refreshes** these when you run `flutter build apk` from a machine with Flutter installed.
10. **ProGuard / R8 / shrinker:** Not tuned for `llamadart` JNI; start with **default Flutter release** config, then tighten if needed.

---

## 5. Likely runtime risks (Android)

| Risk | Mitigation |
|------|------------|
| **OOM during GGUF load** | `largeHeap="true"` is set; still, **8B Q8** is huge — test on **8–12 GB RAM** devices first; consider a **smaller quant** for mobile. |
| **MANAGE_EXTERNAL_STORAGE** | May be **denied** or **special-review** on Play; side-load / internal testing OK. Prefer **app documents** + SAF for production if you ship store-wide. |
| **First-run download** | Multi-GB download can **fail** on flaky networks; `.part` file is deleted before retry — good; user can use **Check Folder** or **Scan app models**. |
| **`resolveStoredModelPath` auto-persist** | If a default file exists, prefs are **written automatically** — convenient but **surprising**; document for testers. |
| **Qwen3-VL GGUF** | Vision-capable model loaded as **text-only** today; ensure **llamadart + model arch** match on your NDK ABI (arm64-v8a). |
| **GoRouter redirect caching** | After changing prefs outside `context.go`, you may need an app restart or a **refreshListenable** if you add dynamic guards later. |

---

## 6. Likely Flutter / dependency / build issues

1. **Flutter SDK version:** Use a **current stable** (see table below). `llamadart` + `permission_handler` expect **recent embedding / Gradle** support.
2. **`llamadart` native binaries:** First `flutter pub get` / build may **download native artifacts**; corporate proxies can break this.
3. **NDK / CMake:** If build complains about missing NDK, install **NDK side-by-side** version matching Flutter’s doctor recommendation.
4. **Kotlin / AGP:** `android/settings.gradle` pins **AGP 8.7.0** and **Kotlin 1.9.24** — Flutter may want slightly different pins; run **`flutter doctor -v`** and align with Flutter’s template if Gradle sync fails.
5. **`AssetManifest.loadFromAssetBundle`:** Requires a **Flutter version** that exposes this API (used for presets + portrait pools). Fallback to `AssetManifest.json` is still present.

---

## 7. Recommended toolchain (starting point)

Adjust after `flutter doctor` on your PC:

| Component | Recommendation |
|-----------|----------------|
| **Flutter** | Latest **stable** channel (e.g. **3.27.x–3.29.x** range at time you build — always prefer `flutter upgrade` stable). |
| **Dart** | Bundled with Flutter (**3.6+** for SDK `>=3.5.0`). |
| **Android SDK** | **API 34** compile/target (matches project). **Platform-Tools** + **Build-Tools 34.x**. |
| **NDK** | Install the version **`flutter doctor`** suggests for your Flutter release (often **r26c+**); required for many native plugins. |
| **Gradle** | Let Flutter manage via wrapper; **Gradle 8.9** is referenced in `gradle-wrapper.properties`. |
| **JDK** | **17** (matches `compileOptions` / `kotlinOptions`). |

---

## 8. Local PC build steps (when Flutter is installed)

From the repo root:

```powershell
cd eden_novel
flutter doctor -v
flutter pub get
flutter analyze
flutter build apk --release
```

Optional: `flutter run` on a USB device with **USB debugging** enabled.

**Model:** After install, complete **Model Setup** (download or pick GGUF), then create a novel and open **Story** so `ModelService.loadModel` runs before heavy use. **Ask Eden** also expects the model loaded (or it returns an explanatory string).

---

## 9. Preset spot-check

- **Naming:** Files follow `category/name.preset` under `presets/<category>/`.
- **Loader:** `PresetManager` logs total count after load; ambiguous basename resolution logs which asset path wins.
- **Registry table:** `presets_registry` exists in SQLite for **future** versioning — not populated yet.

---

## 10. Conclusion

The project is **structurally sound** as a **local-only Flutter Android narrative shell**: routing, persistence, preset loading, parsers, orchestration, portraits, pilot, and Ask Eden are **wired and improved** for real-device iteration. The largest remaining work is **deep gameplay systems** (timeline fork, tag→DB writers, streaming UI, skill persistence) and **device-class performance** tuning for multi‑GB GGUF models.

When you move this folder to a PC with Flutter installed, start with **`flutter pub get` → `flutter analyze` → `flutter build apk`** and treat the first successful **on-device model load** as the primary integration milestone.
